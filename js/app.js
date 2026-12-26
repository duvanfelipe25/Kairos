// Kairos Technology: comportamiento de la tienda.
// - Inventario en vivo (stock y colores) leído desde Google Sheets o data/inventario.csv.
// - Carrito con cantidades, colores y opción de quitar productos (guardado en el navegador).
// - Catálogo con búsqueda, filtros y orden; página de producto con colores y cantidad.
// - Pedido: resumen que se envía por WhatsApp o correo (la pasarela de pago llega después).
(function () {
  "use strict";

  var CONFIG = window.KAIROS_CONFIG || {};
  var PRODUCTS = window.KAIROS_PRODUCTS || {};
  var CART_KEY = "kairos-cart-v2";
  var OLD_CART_KEY = "kairos-cart";
  var INV_CACHE_KEY = "kairos-inventory";
  var MAX_UNTRACKED = 20; // tope por producto cuando no se lleva stock en la hoja
  var LOW = Number(CONFIG.lowStock) || 3;

  // Carpeta raíz del sitio, calculada a partir de la ruta de este script (sirve en / y en /productos/).
  var ROOT = (function () {
    var s = document.currentScript || document.querySelector('script[src*="js/app.js"]');
    return s ? s.src.replace(/js\/app\.js(\?.*)?$/, "") : "";
  })();

  // ---------------------------------------------------------------- utilidades
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") n.className = attrs[k];
      else if (k === "hidden") n.hidden = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    if (text != null) n.textContent = text;
    return n;
  }
  var moneyFmt = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });
  function money(v) { return "$" + moneyFmt.format(v || 0); }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim(); }

  var toastTimer;
  function toast(msg, withLink) {
    var t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    if (withLink) {
      var a = el("a", { href: ROOT + "carrito.html" }, "Ver carrito");
      t.appendChild(a);
    }
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 3200);
  }

  // ---------------------------------------------------------------- colores
  var COLOR_HEX = {
    negro: "#1d1d1f", blanco: "#ffffff", gris: "#8e8e93", "gris oscuro": "#4a4a4f", plateado: "#c7c9cc", plata: "#c7c9cc",
    dorado: "#d4af37", oro: "#d4af37", "oro rosa": "#e0a899", rosado: "#f4a6c0", rosa: "#f4a6c0", fucsia: "#e0218a",
    rojo: "#e02424", vinotinto: "#7b1e2b", naranja: "#f97316", amarillo: "#facc15", verde: "#22a35a", "verde menta": "#98e2c6",
    menta: "#98e2c6", azul: "#1f4fd6", "azul oscuro": "#1e2a5a", "azul claro": "#7cc0f5", celeste: "#7cc0f5", "azul marino": "#1e2a5a",
    morado: "#6d3fe0", lila: "#c4a7f5", violeta: "#8b5cf6", cafe: "#7a4b2a", marron: "#7a4b2a", beige: "#e8d9bf", crema: "#f3ead6",
    transparente: "transparent", rgb: "rgb", multicolor: "rgb"
  };
  function colorSwatchStyle(name, hex) {
    if (hex && /^#[0-9a-f]{3,8}$/i.test(hex)) return hex;
    var key = norm(name);
    return COLOR_HEX[key] || COLOR_HEX[key.split(" ")[0]] || "#cbd5e1";
  }
  function paintSwatch(node, name, hex) {
    var c = colorSwatchStyle(name, hex);
    if (c === "rgb") node.style.background = "conic-gradient(#f43f5e,#facc15,#22c55e,#3b82f6,#a855f7,#f43f5e)";
    else node.style.background = c;
    if (c === "#ffffff" || c === "transparent") node.classList.add("light");
  }

  // ---------------------------------------------------------------- inventario
  // Formato de la hoja: id | producto | color | codigo_color | stock   (una fila por producto y color)
  function parseCSV(text) {
    var rows = [], row = [], field = "", q = false;
    text = String(text).replace(/^﻿/, "");
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
        else field += c;
      } else if (c === '"') q = true;
      else if (c === "," || c === ";" || c === "\t") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ""; }); });
  }

  function buildInventory(text) {
    var rows = parseCSV(text);
    var inv = {};
    if (!rows.length) return inv;
    var head = rows[0].map(norm);
    function col(names) { for (var i = 0; i < names.length; i++) { var k = head.indexOf(names[i]); if (k >= 0) return k; } return -1; }
    var cId = col(["id", "codigo", "referencia"]);
    var cColor = col(["color", "colores"]);
    var cHex = col(["codigo_color", "codigo color", "hex", "color_hex"]);
    var cStock = col(["stock", "cantidad", "unidades", "existencias"]);
    if (cId < 0) return inv;
    rows.slice(1).forEach(function (r) {
      var id = (r[cId] || "").trim();
      if (!id || norm(id) === head[cId]) return; // vacío o encabezado repetido de otra pestaña
      var colorName = cColor >= 0 ? (r[cColor] || "").trim() : "";
      var rawStock = cStock >= 0 ? (r[cStock] || "").trim() : "";
      var stock = rawStock === "" ? null : Math.max(0, parseInt(rawStock.replace(/[^\d-]/g, ""), 10) || 0);
      var entry = inv[id] || (inv[id] = { colors: [], plain: null, tracked: false });
      if (stock !== null) entry.tracked = true;
      if (colorName) entry.colors.push({ name: colorName, hex: cHex >= 0 ? (r[cHex] || "").trim() : "", stock: stock });
      else entry.plain = { stock: stock };
    });
    return inv;
  }

  function fetchText(url) {
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    }).then(function (t) {
      if (/^\s*<(!doctype|html)/i.test(t)) throw new Error("La hoja no está publicada como CSV");
      return t;
    });
  }

  var inventoryPromise;
  function loadInventory() {
    if (inventoryPromise) return inventoryPromise;
    var maxAge = (Number(CONFIG.cacheMinutes) || 3) * 60000;
    try {
      var cached = JSON.parse(sessionStorage.getItem(INV_CACHE_KEY) || "null");
      if (cached && Date.now() - cached.t < maxAge) {
        inventoryPromise = Promise.resolve(buildInventory(cached.text));
        return inventoryPromise;
      }
    } catch (e) { /* sin caché */ }
    var local = ROOT + "data/inventario.csv";
    // inventoryUrl puede ser un enlace o una lista de enlaces (una pestaña de la hoja por categoría)
    var urls = [].concat(CONFIG.inventoryUrl || []).filter(Boolean);
    var first = urls.length ? Promise.all(urls.map(function (u) {
      return fetchText(u).catch(function (err) {
        if (window.console) console.warn("Kairos: no se pudo leer una pestaña de Google Sheets.", u, err);
        return null;
      });
    })).then(function (texts) {
      var ok = texts.filter(function (t) { return t != null; });
      if (!ok.length) throw new Error("Sin datos de Google Sheets");
      return ok.join("\n");
    }).catch(function (err) {
      if (window.console) console.warn("Kairos: uso data/inventario.csv.", err);
      return fetchText(local);
    }) : fetchText(local);
    inventoryPromise = first.then(function (text) {
      try { sessionStorage.setItem(INV_CACHE_KEY, JSON.stringify({ t: Date.now(), text: text })); } catch (e) { /* ok */ }
      return buildInventory(text);
    }).catch(function () { return {}; });
    return inventoryPromise;
  }

  // Disponibilidad de un producto (y color). null = no se lleva stock (se vende sin límite fijo).
  function stockOf(inv, id, color) {
    var e = inv[id];
    if (!e || !e.tracked) return null;
    if (color) {
      var c = e.colors.filter(function (x) { return x.name === color; })[0];
      return c ? c.stock : 0;
    }
    if (e.colors.length) return e.colors.reduce(function (s, x) { return s + (x.stock == null ? 0 : x.stock); }, 0);
    return e.plain ? e.plain.stock : null;
  }
  function colorsOf(inv, id) { return inv[id] ? inv[id].colors : []; }
  function firstAvailableColor(inv, id) {
    var cs = colorsOf(inv, id);
    for (var i = 0; i < cs.length; i++) if (cs[i].stock == null || cs[i].stock > 0) return cs[i].name;
    return cs.length ? cs[0].name : "";
  }
  function maxQty(inv, id, color) {
    var s = stockOf(inv, id, color);
    return s == null ? MAX_UNTRACKED : s;
  }

  // ---------------------------------------------------------------- carrito
  function readCart() {
    try {
      var items = JSON.parse(localStorage.getItem(CART_KEY) || "null");
      if (Array.isArray(items)) return items.filter(function (x) { return x && PRODUCTS[x.id] && x.qty > 0; });
      // Pasa el carrito del formato anterior (lista de ids) al nuevo
      var old = JSON.parse(localStorage.getItem(OLD_CART_KEY) || "[]");
      var migrated = [];
      old.forEach(function (id) { addTo(migrated, id, "", 1); });
      localStorage.removeItem(OLD_CART_KEY);
      writeCart(migrated);
      return migrated.filter(function (x) { return PRODUCTS[x.id]; });
    } catch (e) { return []; }
  }
  function writeCart(items) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch (e) { /* almacenamiento no disponible */ }
    updateCartCount(items);
  }
  function addTo(items, id, color, qty) {
    var found = items.filter(function (x) { return x.id === id && (x.color || "") === (color || ""); })[0];
    if (found) found.qty += qty; else items.push({ id: id, color: color || "", qty: qty });
    return items;
  }
  function qtyInCart(id, color) {
    return readCart().filter(function (x) { return x.id === id && x.color === (color || ""); })
      .reduce(function (s, x) { return s + x.qty; }, 0);
  }
  function updateCartCount(items) {
    var n = (items || readCart()).reduce(function (s, x) { return s + x.qty; }, 0);
    $all("#cart-count").forEach(function (c) {
      c.textContent = n;
      c.setAttribute("data-count", n);
      c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump");
    });
  }

  // Agrega respetando el stock disponible. Devuelve cuántas unidades se agregaron.
  function addToCart(id, color, qty) {
    return loadInventory().then(function (inv) {
      var name = PRODUCTS[id] ? PRODUCTS[id].name : "Producto";
      var limit = maxQty(inv, id, color);
      var already = qtyInCart(id, color);
      var canAdd = Math.max(0, Math.min(qty, limit - already));
      if (canAdd <= 0) {
        toast(limit === 0 ? name + " está agotado" + (color ? " en " + color : "") : "Ya tienes en el carrito todas las unidades disponibles de " + name);
        return 0;
      }
      writeCart(addTo(readCart(), id, color, canAdd));
      var label = name + (color ? " (" + color + ")" : "");
      toast((canAdd > 1 ? canAdd + " × " : "") + label + " agregado. ", true);
      return canAdd;
    });
  }

  // ---------------------------------------------------------------- menú móvil
  var menuBtn = $("#menu-btn");
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu-open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // ---------------------------------------------------------------- tarjetas de producto
  function decorateCards(inv) {
    $all(".product[data-id]").forEach(function (card) {
      var id = card.getAttribute("data-id");
      var stock = stockOf(inv, id);
      var badge = $("[data-stock-badge]", card);
      var btn = $("[data-add]", card);
      card.classList.toggle("is-out", stock === 0);
      card.setAttribute("data-available", stock === 0 ? "0" : "1");
      if (badge) {
        badge.className = "stock-badge";
        if (stock === 0) { badge.textContent = "Agotado"; badge.classList.add("out"); }
        else if (stock != null && stock <= LOW) { badge.textContent = "¡Últimas " + stock + "!"; badge.classList.add("low"); }
        else badge.textContent = "";
      }
      if (btn) {
        btn.disabled = stock === 0;
        var label = $("span", btn);
        if (label) label.textContent = stock === 0 ? "Agotado" : "Agregar";
      }
      var wrap = $("[data-swatches]", card);
      if (!wrap) return;
      wrap.textContent = "";
      var colors = colorsOf(inv, id);
      if (!colors.length) return;
      var selected = firstAvailableColor(inv, id);
      card.setAttribute("data-color", selected);
      colors.slice(0, 7).forEach(function (c) {
        var out = c.stock === 0;
        var b = el("button", {
          type: "button", class: "swatch" + (out ? " out" : "") + (c.name === selected ? " on" : ""),
          title: c.name + (out ? " (agotado)" : ""), "aria-label": "Color " + c.name + (out ? ", agotado" : ""),
          "aria-pressed": String(c.name === selected), "data-color": c.name
        });
        if (out) b.disabled = true;
        paintSwatch(b, c.name, c.hex);
        wrap.appendChild(b);
      });
      if (colors.length > 7) wrap.appendChild(el("span", { class: "more" }, "+" + (colors.length - 7)));
      wrap.appendChild(el("span", { class: "swatch-label" }, selected));
    });
  }

  var cardsReady = $(".product[data-id]") ? loadInventory().then(decorateCards) : Promise.resolve();

  document.addEventListener("click", function (e) {
    var sw = e.target.closest(".product .swatch");
    if (sw) {
      var card = sw.closest(".product");
      card.setAttribute("data-color", sw.getAttribute("data-color"));
      $all(".swatch", card).forEach(function (b) {
        var on = b === sw; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
      });
      var lbl = $(".swatch-label", card);
      if (lbl) lbl.textContent = sw.getAttribute("data-color");
      return;
    }
    var add = e.target.closest("[data-add]");
    if (add) {
      var c = add.closest(".product");
      var id = add.getAttribute("data-add");
      loadInventory().then(function (inv) {
        var color = (c && c.getAttribute("data-color")) || firstAvailableColor(inv, id);
        addToCart(id, color, 1);
      });
    }
  });

  // ---------------------------------------------------------------- catálogo: búsqueda, filtros y orden
  var grid = $("#grid");
  var filters = $("#filters");
  if (grid && filters) {
    var cards = $all(".product", grid);
    cards.forEach(function (c, i) { c.setAttribute("data-order", i); });
    var state = { cat: "todos", q: "", sort: "relevancia", onlyStock: false };
    var count = $("#count"), empty = $("#empty");

    var apply = function () {
      var q = norm(state.q);
      var shown = 0;
      cards.forEach(function (c) {
        var ok = (state.cat === "todos" || c.getAttribute("data-cat") === state.cat) &&
          (!q || norm(c.getAttribute("data-name") + " " + c.textContent).indexOf(q) >= 0) &&
          (!state.onlyStock || c.getAttribute("data-available") !== "0");
        c.hidden = !ok;
        if (ok) shown++;
      });
      var sorted = cards.slice().sort(function (a, b) {
        var pa = +a.getAttribute("data-price"), pb = +b.getAttribute("data-price");
        if (state.sort === "precio-asc") return pa - pb;
        if (state.sort === "precio-desc") return pb - pa;
        if (state.sort === "nombre") return a.getAttribute("data-name").localeCompare(b.getAttribute("data-name"), "es");
        return a.getAttribute("data-order") - b.getAttribute("data-order");
      });
      sorted.forEach(function (c) { grid.appendChild(c); });
      if (count) count.textContent = "Mostrando " + shown + " de " + cards.length + " productos";
      if (empty) empty.hidden = shown > 0;
    };
    var setCat = function (cat) {
      if (!$('button[data-filter="' + cat + '"]', filters)) cat = "todos";
      state.cat = cat;
      $all("button[data-filter]", filters).forEach(function (b) {
        var on = b.getAttribute("data-filter") === cat;
        b.classList.toggle("active", on); b.setAttribute("aria-pressed", String(on));
      });
      apply();
    };
    filters.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      var cat = btn.getAttribute("data-filter");
      history.replaceState(null, "", cat === "todos" ? location.pathname : "#" + cat);
      setCat(cat);
    });
    var search = $("#search"), sort = $("#sort"), only = $("#only-stock");
    if (search) search.addEventListener("input", function () { state.q = search.value; apply(); });
    if (sort) sort.addEventListener("change", function () { state.sort = sort.value; apply(); });
    if (only) only.addEventListener("change", function () { state.onlyStock = only.checked; apply(); });
    window.addEventListener("hashchange", function () { setCat(location.hash.slice(1) || "todos"); });
    setCat(location.hash.slice(1) || "todos");
    cardsReady.then(apply);
  }

  // ---------------------------------------------------------------- página de producto
  var thumbs = $("#thumbs");
  if (thumbs) {
    thumbs.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-index]");
      if (!btn) return;
      var main = $("#main-img"), img = $("img", btn);
      if (main && img) main.src = img.getAttribute("src");
      $all("button", thumbs).forEach(function (b) { b.setAttribute("aria-current", String(b === btn)); });
    });
  }

  // Selector de cantidad (+ / −) reutilizable
  function bindQty(box, getMax, onChange) {
    var input = $("input", box);
    var clamp = function (v) {
      var max = Math.max(1, getMax());
      v = Math.min(max, Math.max(1, parseInt(v, 10) || 1));
      input.value = v;
      $('[data-step="-1"]', box).disabled = v <= 1;
      $('[data-step="1"]', box).disabled = v >= max;
      if (onChange) onChange(v);
      return v;
    };
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-step]");
      if (b) clamp((parseInt(input.value, 10) || 1) + parseInt(b.getAttribute("data-step"), 10));
    });
    input.addEventListener("change", function () { clamp(input.value); });
    return clamp;
  }

  var detail = $("#detail");
  if (detail) {
    var pid = detail.getAttribute("data-id");
    var selColor = "";
    var addBtn = $("#add-detail"), buyBtn = $("#buy-now"), qtyInput = $("#qty");
    var stockLine = $("#stock-line"), stockText = $("#stock-text");
    var inventory = {};
    var clampQty = bindQty($("[data-qty]", detail), function () {
      return Math.max(0, maxQty(inventory, pid, selColor) - qtyInCart(pid, selColor));
    });

    var renderStock = function () {
      var s = stockOf(inventory, pid, selColor || null);
      var left = maxQty(inventory, pid, selColor) - qtyInCart(pid, selColor);
      stockLine.className = "stock-line";
      if (s === 0) { stockLine.classList.add("out"); stockText.textContent = "Agotado" + (selColor ? " en " + selColor : ""); }
      else if (s == null) { stockLine.classList.add("ok"); stockText.textContent = "Disponible"; }
      else if (s <= LOW) { stockLine.classList.add("low"); stockText.textContent = "¡Últimas " + s + " unidades" + (selColor ? " en " + selColor : "") + "!"; }
      else { stockLine.classList.add("ok"); stockText.textContent = "En stock: " + s + " unidades" + (selColor ? " en " + selColor : ""); }
      var blocked = s === 0 || left <= 0;
      addBtn.disabled = blocked; buyBtn.disabled = blocked;
      $("span", addBtn).textContent = s === 0 ? "Agotado" : left <= 0 ? "Ya está todo en tu carrito" : "Agregar al carrito";
      clampQty(qtyInput.value);
    };

    var renderColors = function () {
      var colors = colorsOf(inventory, pid);
      var block = $("#color-block"), picker = $("#color-picker"), name = $("#color-name");
      if (!colors.length) { block.hidden = true; return; }
      block.hidden = false;
      picker.textContent = "";
      selColor = selColor || firstAvailableColor(inventory, pid);
      colors.forEach(function (c) {
        var out = c.stock === 0;
        var b = el("button", {
          type: "button", role: "radio", class: "color-opt" + (out ? " out" : ""),
          "aria-checked": String(c.name === selColor), "data-color": c.name,
          "aria-label": c.name + (out ? " (agotado)" : "")
        });
        var dot = el("span", { class: "swatch big" });
        paintSwatch(dot, c.name, c.hex);
        b.appendChild(dot);
        b.appendChild(el("span", null, c.name));
        if (c.stock != null) b.appendChild(el("small", null, out ? "Agotado" : c.stock + " disp."));
        picker.appendChild(b);
      });
      name.textContent = selColor;
    };

    $("#color-picker").addEventListener("click", function (e) {
      var b = e.target.closest(".color-opt");
      if (!b) return;
      selColor = b.getAttribute("data-color");
      $all(".color-opt", this).forEach(function (o) { o.setAttribute("aria-checked", String(o === b)); });
      $("#color-name").textContent = selColor;
      qtyInput.value = 1;
      renderStock();
    });

    addBtn.addEventListener("click", function () {
      addToCart(pid, selColor, parseInt(qtyInput.value, 10) || 1).then(function () { qtyInput.value = 1; renderStock(); });
    });
    buyBtn.addEventListener("click", function () {
      addToCart(pid, selColor, parseInt(qtyInput.value, 10) || 1).then(function () { location.href = ROOT + "carrito.html"; });
    });

    loadInventory().then(function (inv) { inventory = inv; renderColors(); renderStock(); });
  }

  // ---------------------------------------------------------------- carrito
  var cartList = $("#cart-list");
  if (cartList) {
    var inv = {};
    var layout = $("#cart-layout"), emptyBox = $("#cart-empty"), checkout = $("#checkout");

    var renderCart = function () {
      var items = readCart();
      emptyBox.hidden = items.length > 0;
      layout.hidden = items.length === 0;
      if (!items.length) checkout.hidden = true;
      cartList.textContent = "";
      var units = 0, subtotal = 0, problems = [];
      items.forEach(function (item, idx) {
        var p = PRODUCTS[item.id];
        var limit = maxQty(inv, item.id, item.color);
        if (item.qty > limit) problems.push(p.name + (item.color ? " (" + item.color + ")" : "") + (limit === 0 ? ": agotado" : ": solo quedan " + limit));
        units += item.qty; subtotal += p.price * item.qty;

        var li = el("li", { class: "cart-item" + (item.qty > limit ? " has-issue" : "") });
        var a = el("a", { class: "ci-img", href: ROOT + "productos/" + item.id + ".html", tabindex: "-1", "aria-hidden": "true" });
        a.appendChild(el("img", { src: ROOT + "img/" + p.image, alt: "", width: "96", height: "96", loading: "lazy" }));
        li.appendChild(a);

        var info = el("div", { class: "ci-info" });
        info.appendChild(el("a", { class: "ci-name", href: ROOT + "productos/" + item.id + ".html" }, p.name));
        if (item.color) {
          var cl = el("span", { class: "ci-color" });
          var dot = el("span", { class: "swatch" });
          var cObj = colorsOf(inv, item.id).filter(function (x) { return x.name === item.color; })[0];
          paintSwatch(dot, item.color, cObj ? cObj.hex : "");
          cl.appendChild(dot); cl.appendChild(document.createTextNode("Color: " + item.color));
          info.appendChild(cl);
        }
        info.appendChild(el("span", { class: "ci-unit" }, money(p.price) + " c/u"));
        if (item.qty > limit) info.appendChild(el("span", { class: "ci-warn" }, limit === 0 ? "Este producto se agotó" : "Solo quedan " + limit + " unidades"));
        li.appendChild(info);

        var qty = el("div", { class: "qty small", "data-index": idx });
        qty.appendChild(el("button", { type: "button", "data-step": "-1", "aria-label": "Quitar una unidad de " + p.name }, "−"));
        qty.appendChild(el("input", { type: "number", value: item.qty, min: "1", inputmode: "numeric", "aria-label": "Cantidad de " + p.name }));
        qty.appendChild(el("button", { type: "button", "data-step": "1", "aria-label": "Agregar una unidad de " + p.name }, "+"));
        $('[data-step="-1"]', qty).disabled = item.qty <= 1;
        $('[data-step="1"]', qty).disabled = item.qty >= limit;
        li.appendChild(qty);

        li.appendChild(el("strong", { class: "ci-total" }, money(p.price * item.qty)));
        var rm = el("button", { type: "button", class: "ci-remove", "data-remove": idx, "aria-label": "Quitar " + p.name + " del carrito" }, "Quitar");
        li.appendChild(rm);
        cartList.appendChild(li);
      });
      $("#sum-units").textContent = units;
      $("#sum-subtotal").textContent = money(subtotal);
      $("#sum-total").textContent = money(subtotal);
      var warn = $("#stock-warn");
      warn.hidden = !problems.length;
      warn.textContent = problems.length ? "Revisa tu carrito: " + problems.join("; ") + "." : "";
      $("#checkout-btn").disabled = problems.length > 0;
    };

    var setQty = function (idx, q) {
      var items = readCart();
      var it = items[idx];
      if (!it) return;
      it.qty = Math.max(1, Math.min(q, Math.max(1, maxQty(inv, it.id, it.color))));
      writeCart(items);
      renderCart();
    };

    cartList.addEventListener("click", function (e) {
      var step = e.target.closest("[data-step]");
      if (step) {
        var box = step.closest(".qty");
        var idx = +box.getAttribute("data-index");
        setQty(idx, readCart()[idx].qty + parseInt(step.getAttribute("data-step"), 10));
        return;
      }
      var rm = e.target.closest("[data-remove]");
      if (rm) {
        var items = readCart();
        var gone = items.splice(+rm.getAttribute("data-remove"), 1)[0];
        writeCart(items);
        renderCart();
        if (gone) toast(PRODUCTS[gone.id].name + " se quitó del carrito");
      }
    });
    cartList.addEventListener("change", function (e) {
      var box = e.target.closest(".qty");
      if (box) setQty(+box.getAttribute("data-index"), parseInt(e.target.value, 10) || 1);
    });
    // Vaciar pide un segundo toque para confirmar (sin ventanas emergentes del navegador)
    var clearBtn = $("#cart-clear"), clearTimer;
    clearBtn.addEventListener("click", function () {
      if (!clearBtn.classList.contains("confirm")) {
        clearBtn.classList.add("confirm");
        clearBtn.textContent = "¿Seguro? Toca otra vez para vaciar";
        clearTimeout(clearTimer);
        clearTimer = setTimeout(function () { clearBtn.classList.remove("confirm"); clearBtn.textContent = "Vaciar carrito"; }, 4000);
        return;
      }
      clearTimeout(clearTimer);
      clearBtn.classList.remove("confirm");
      clearBtn.textContent = "Vaciar carrito";
      writeCart([]);
      renderCart();
    });
    $("#checkout-btn").addEventListener("click", function () {
      checkout.hidden = false;
      checkout.scrollIntoView({ behavior: "smooth", block: "start" });
      var first = $("input", checkout);
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 400);
    });

    // Envío del pedido (por ahora WhatsApp o correo; aquí se conectará la pasarela de pago)
    var wa = String(CONFIG.whatsapp || "").replace(/\D/g, "");
    if (wa) $("#send-whatsapp").hidden = false;
    var lastChannel = "email";
    $all("#checkout-form [data-channel]").forEach(function (b) {
      b.addEventListener("click", function () { lastChannel = b.getAttribute("data-channel"); });
    });
    $("#checkout-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, err = $("#form-error");
      var data = {};
      ["nombre", "celular", "ciudad", "direccion", "notas"].forEach(function (k) { data[k] = (f.elements[k].value || "").trim(); });
      data.pago = (f.querySelector('input[name="pago"]:checked') || {}).value || "";
      var missing = ["nombre", "celular", "ciudad", "direccion"].filter(function (k) { return !data[k]; });
      if (missing.length) {
        var labels = { nombre: "nombre", celular: "celular", ciudad: "ciudad", direccion: "dirección" };
        err.hidden = false; err.textContent = "Completa: " + missing.map(function (k) { return labels[k]; }).join(", ") + ".";
        f.elements[missing[0]].focus();
        return;
      }
      if (data.pago.indexOf("Contra entrega") === 0 && norm(data.ciudad).indexOf("bogota") < 0) {
        err.hidden = false; err.textContent = "El pago contra entrega solo está disponible en Bogotá. Elige transferencia.";
        return;
      }
      err.hidden = true;
      var items = readCart(), total = 0;
      var lines = items.map(function (it) {
        var p = PRODUCTS[it.id]; total += p.price * it.qty;
        return "• " + it.qty + " × " + p.name + (it.color ? " (" + it.color + ")" : "") + " = " + money(p.price * it.qty);
      });
      var msg = "¡Hola Kairos! Quiero hacer este pedido:\n\n" + lines.join("\n") +
        "\n\nTotal productos: " + money(total) + " (sin envío)" +
        "\n\nNombre: " + data.nombre + "\nCelular: " + data.celular + "\nCiudad: " + data.ciudad +
        "\nDirección: " + data.direccion + "\nPago: " + data.pago + (data.notas ? "\nNotas: " + data.notas : "");
      if (lastChannel === "whatsapp" && wa) {
        window.open("https://wa.me/" + wa + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
      } else {
        location.href = "mailto:" + (CONFIG.email || "") + "?subject=" + encodeURIComponent("Pedido Kairos - " + data.nombre) + "&body=" + encodeURIComponent(msg);
      }
      toast("¡Listo! Te confirmaremos el pedido muy pronto.");
    });

    loadInventory().then(function (i) { inv = i; renderCart(); });
    renderCart();
  }

  // ---------------------------------------------------------------- contacto
  var waCard = $("#whatsapp-card");
  if (waCard && CONFIG.whatsapp) {
    waCard.hidden = false;
    $("#whatsapp-link").href = "https://wa.me/" + String(CONFIG.whatsapp).replace(/\D/g, "");
  }

  updateCartCount();
})();
