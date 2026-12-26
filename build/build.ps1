# Genera todas las páginas de Kairos Technology a partir de data\productos.json.
# Uso (en PowerShell, desde la carpeta Kairo):  powershell -ExecutionPolicy Bypass -File build\build.ps1
#
# El stock y los colores NO se escriben aquí: la página los lee en vivo desde Google Sheets
# (ver js\config.js y GUIA-INVENTARIO.md). Este script solo genera el HTML de cada página
# y el archivo js\catalogo.js que usa el carrito.

$ErrorActionPreference = 'Stop'
$Site = Split-Path -Parent $PSScriptRoot

# ---- Configuración: cambia estos valores ----
$SiteUrl = 'https://duvanfelipe25.github.io/Kairos'   # enlace final de la página, sin barra al final
$Email   = 'kairos.tecnology.tienda@gmail.com'            # correo de contacto real
$Legal   = '[NOMBRE LEGAL DE LA EMPRESA]'      # razón social, NIT y dirección cuando estén listos
# Productos que salen destacados en la página de inicio (por su id), en este orden
$Featured = @('smartwatch-iw10-ultra', 'diadema-g61', 'parlante-karaoke', 'mini-proyector-hd', 'cargador-3en1-plegable', 'audifonos-f340', 'proyector-galaxias-12', 'power-bank-solar-20000')
# Las 3 fotos grandes del inicio (por id de producto)
$HeroIds = @('diadema-k22', 'parlante-karaoke', 'smartwatch-9-mini')
# ----------------------------------------------

$products = Get-Content -Raw -Encoding UTF8 (Join-Path $Site 'data\productos.json') | ConvertFrom-Json

function E([string]$t) { [System.Net.WebUtility]::HtmlEncode($t) }
function Money([double]$v) { ([string]::Format([Globalization.CultureInfo]::InvariantCulture, '{0:N0}', $v)).Replace(',', '.') }
function Write-Page([string]$relPath, [string]$html) {
  $full = Join-Path $Site $relPath
  $dir = Split-Path -Parent $full
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
  [System.IO.File]::WriteAllText($full, $html, (New-Object System.Text.UTF8Encoding($false)))
}

# Iconos en línea (SVG) para no depender de librerías externas
$Icons = @{
  cart   = '<path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/>'
  truck  = '<path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/>'
  shield = '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'
  chat   = '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>'
  card   = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>'
  menu   = '<path d="M4 7h16M4 12h16M4 17h16"/>'
  search = '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'
  arrow  = '<path d="M5 12h14M13 6l6 6-6 6"/>'
  box    = '<path d="M3 7l9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>'
}
function Icon([string]$name, [int]$size = 22) {
  "<svg class=""ico"" width=""$size"" height=""$size"" viewBox=""0 0 24 24"" fill=""none"" stroke=""currentColor"" stroke-width=""1.8"" stroke-linecap=""round"" stroke-linejoin=""round"" aria-hidden=""true"">$($Icons[$name])</svg>"
}

$catNames = [ordered]@{ audio = 'Audio'; relojes = 'Relojes'; carga = 'Carga'; accesorios = 'Accesorios'; iluminacion = 'Iluminación'; hogar = 'Hogar' }
$catBlurb = @{ audio = 'Audífonos, diademas y parlantes'; relojes = 'Smartwatch y combos'; carga = 'Cargadores y power banks'; accesorios = 'Soportes, teclados y más'; iluminacion = 'Aros de luz, LED y proyectores'; hogar = 'Cámaras y proyectores' }
function Cat-Name([string]$k) { if ($catNames.Contains($k)) { $catNames[$k] } else { $k } }

function Get-Head([string]$title, [string]$desc, [string]$rel, [string]$canon, [string]$extra = '', [string]$image = '') {
  $ogImg = if ($image) { "`n  <meta property=""og:image"" content=""$SiteUrl/img/$image"">" } else { '' }
@"
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>$(E $title)</title>
  <meta name="description" content="$(E $desc)">
  <meta name="robots" content="index,follow">
  <meta name="theme-color" content="#6D3FE0">
  <link rel="canonical" href="$SiteUrl/$canon">
  <meta property="og:title" content="$(E $title)">
  <meta property="og:description" content="$(E $desc)">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="es_CO">$ogImg
  <link rel="icon" href="$($rel)logo.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="$($rel)css/styles.css">
$extra
</head>
<body>
  <a class="skip" href="#contenido">Ir al contenido</a>
"@
}

function Get-Header([string]$rel, [string]$active) {
  $nav = @(
    @{ key = 'inicio';    href = 'index.html';     label = 'Inicio' },
    @{ key = 'productos'; href = 'productos.html'; label = 'Productos' },
    @{ key = 'nosotros';  href = 'nosotros.html';  label = 'Nosotros' },
    @{ key = 'contacto';  href = 'contacto.html';  label = 'Contacto' }
  ) | ForEach-Object {
    $cur = if ($_.key -eq $active) { ' aria-current="page"' } else { '' }
    "          <a class=""nav-link"" href=""$rel$($_.href)""$cur>$($_.label)</a>"
  }
  $cartCur = if ($active -eq 'carrito') { ' aria-current="page"' } else { '' }
@"
  <div class="topbar">Envíos a todo Colombia · Pago contra entrega en Bogotá</div>
  <header class="site-header">
    <div class="nav">
      <a class="brand" href="$($rel)index.html">
        <img src="$($rel)logo.svg" alt="" width="40" height="40">
        <span>KAIROS <em>TECHNOLOGY</em></span>
      </a>
      <nav class="nav-links" id="nav-links" aria-label="Principal">
$($nav -join "`n")
      </nav>
      <div class="nav-actions">
        <a class="cart-btn" href="$($rel)carrito.html"$cartCur aria-label="Ver carrito">$(Icon 'cart')<span class="cart-count" id="cart-count" data-count="0">0</span></a>
        <button class="menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="nav-links" aria-label="Abrir menú">$(Icon 'menu')</button>
      </div>
    </div>
  </header>

"@
}

function Get-Footer([string]$rel, [string]$extraScripts = '') {
  $cats = foreach ($k in $catNames.Keys) { "<a href=""$($rel)productos.html#$k"">$($catNames[$k])</a>" }
@"
  <footer class="site-footer">
    <div class="foot-grid">
      <div class="foot-brand">
        <a class="brand" href="$($rel)index.html"><img src="$($rel)logo.svg" alt="" width="36" height="36"><span>KAIROS <em>TECHNOLOGY</em></span></a>
        <p>Accesorios de tecnología con envío a todo Colombia. Bogotá, Colombia.</p>
      </div>
      <div><h2>Tienda</h2>$($cats -join '')</div>
      <div><h2>Ayuda</h2><a href="$($rel)contacto.html">Contacto</a><a href="$($rel)carrito.html">Mi carrito</a><a href="$($rel)terminos.html">Términos y condiciones</a><a href="$($rel)privacidad.html">Política de privacidad</a></div>
      <div><h2>Escríbenos</h2><a href="mailto:$(E $Email)">$(E $Email)</a><span>Instagram · TikTok · Facebook</span></div>
    </div>
    <p class="foot-legal">© 2026 Kairos Technology. Todos los derechos reservados.</p>
  </footer>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <script src="$($rel)js/config.js"></script>
  <script src="$($rel)js/catalogo.js"></script>
  <script src="$($rel)js/app.js"></script>
$extraScripts
</body>
</html>
"@
}

# Tarjeta de producto (catálogo, destacados y relacionados)
function Get-Card($p, [string]$rel) {
  $img2 = if ($p.images.Count -gt 1) { "<img class=""alt"" src=""$($rel)img/$($p.images[1])"" alt="""" loading=""lazy"" width=""600"" height=""600"">" } else { '' }
@"
      <article class="product" data-id="$($p.id)" data-cat="$($p.category)" data-price="$($p.price)" data-name="$(E $p.name.ToLower())">
        <a class="thumb" href="$($rel)productos/$($p.id).html" tabindex="-1" aria-hidden="true"><img src="$($rel)img/$($p.images[0])" alt="" loading="lazy" width="600" height="600">$img2<span class="stock-badge" data-stock-badge></span></a>
        <div class="product-body">
          <div class="tag">$(E $p.categoryLabel)</div>
          <h3 class="card-title"><a href="$($rel)productos/$($p.id).html">$(E $p.name)</a></h3>
          <p>$(E $p.shortDesc)</p>
          <div class="swatches" data-swatches aria-label="Colores disponibles"></div>
          <div class="card-foot">
            <div class="price">`$$(Money $p.price)<small>COP</small></div>
            <button class="btn-add" data-add="$($p.id)" data-name="$(E $p.name)" type="button" aria-label="Agregar $(E $p.name) al carrito">$(Icon 'cart' 18)<span>Agregar</span></button>
          </div>
        </div>
      </article>
"@
}

# ---------- Datos para el carrito (js/catalogo.js) ----------
$catalogData = [ordered]@{}
foreach ($p in $products) {
  $catalogData[$p.id] = [ordered]@{ name = $p.name; price = $p.price; image = $p.images[0]; category = $p.category }
}
$catalogJson = $catalogData | ConvertTo-Json -Depth 4 -Compress
Write-Page 'js/catalogo.js' "// Generado por build\build.ps1 a partir de data\productos.json. No lo edites a mano.`nwindow.KAIROS_PRODUCTS = $catalogJson;`n"

# ---------- Página de inicio ----------
$featuredProducts = foreach ($id in $Featured) { $products | Where-Object { $_.id -eq $id } }
if (-not $featuredProducts) { $featuredProducts = $products | Select-Object -First 8 }
$featuredCards = foreach ($p in $featuredProducts) { Get-Card $p '' }
$heroPics = @(foreach ($id in $HeroIds) { $products | Where-Object { $_.id -eq $id } })
if ($heroPics.Count -lt 3) { $heroPics = @($featuredProducts | Select-Object -First 3) }
$catTiles = foreach ($k in $catNames.Keys) {
  $inCat = @($products | Where-Object { $_.category -eq $k })
  if ($inCat.Count -gt 0) {
    "      <a class=""cat-tile"" href=""productos.html#$k""><img src=""img/$($inCat[0].images[0])"" alt="""" loading=""lazy"" width=""300"" height=""300""><span><strong>$($catNames[$k])</strong><small>$($catBlurb[$k]) · $($inCat.Count)</small></span></a>"
  }
}
$pageHome = (Get-Head 'Kairos Technology | Accesorios de tecnología en Colombia' 'Audífonos, parlantes, smartwatch, cargadores y accesorios para tu celular y tu computador. Envíos a todo Colombia.' '' 'index.html' '' $heroPics[0].images[0]) +
  (Get-Header '' 'inicio') + @"
  <main id="contenido">
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow">Tienda de tecnología · Colombia</span>
        <h1>Tu tecnología, <span>con confianza</span></h1>
        <p>Audífonos, parlantes, smartwatch, cargadores y más accesorios para tus dispositivos. Mira colores y stock en tiempo real y arma tu pedido en minutos.</p>
        <div class="hero-ctas">
          <a class="cta" href="productos.html">Ver productos $(Icon 'arrow' 18)</a>
          <a class="cta ghost" href="#destacados">Más vendidos</a>
        </div>
        <ul class="hero-stats">
          <li><strong>$($products.Count)+</strong><span>productos</span></li>
          <li><strong>$(@($products | ForEach-Object { $_.category } | Select-Object -Unique).Count)</strong><span>categorías</span></li>
          <li><strong>32</strong><span>departamentos con envío</span></li>
        </ul>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="blob"></div>
        <img class="pic pic-1" src="img/$($heroPics[0].images[0])" alt="" width="420" height="420">
        <img class="pic pic-2" src="img/$($heroPics[1].images[0])" alt="" width="260" height="260">
        <img class="pic pic-3" src="img/$($heroPics[2].images[0])" alt="" width="220" height="220">
      </div>
    </section>

    <section class="perks" aria-label="Por qué comprar en Kairos">
      <div class="perk">$(Icon 'truck' 28)<div><strong>Envíos a todo el país</strong><span>Llegamos a donde estés.</span></div></div>
      <div class="perk">$(Icon 'shield' 28)<div><strong>Calidad verificada</strong><span>Solo vendemos lo que usaríamos nosotros.</span></div></div>
      <div class="perk">$(Icon 'card' 28)<div><strong>Paga como prefieras</strong><span>Transferencia o contra entrega en Bogotá.</span></div></div>
      <div class="perk">$(Icon 'chat' 28)<div><strong>Atención cercana</strong><span>Te respondemos rápido y hablamos claro.</span></div></div>
    </section>

    <section class="section">
      <div class="section-head"><h2>Compra por categoría</h2><a href="productos.html">Ver todo $(Icon 'arrow' 16)</a></div>
      <div class="cats">
$($catTiles -join "`n")
      </div>
    </section>

    <section class="section" id="destacados">
      <div class="section-head"><h2>Destacados</h2><a href="productos.html">Ver catálogo $(Icon 'arrow' 16)</a></div>
      <div class="grid">
$($featuredCards -join "`n")
      </div>
    </section>

    <section class="section steps-wrap">
      <h2>Comprar es fácil</h2>
      <ol class="steps">
        <li><strong>Elige</strong><span>Escoge el producto, el color y la cantidad. Ves el stock disponible al instante.</span></li>
        <li><strong>Revisa tu carrito</strong><span>Suma o quita unidades y elimina lo que ya no quieras.</span></li>
        <li><strong>Confirma tu pedido</strong><span>Toca Comprar, deja tus datos de envío y te confirmamos el pago y la entrega.</span></li>
      </ol>
    </section>

    <section class="slogan"><p>Conéctate <span>con confianza</span></p><a class="cta light" href="productos.html">Empezar a comprar</a></section>
  </main>

"@ + (Get-Footer '')
Write-Page 'index.html' $pageHome

# ---------- Catálogo ----------
$cards = foreach ($p in $products) { Get-Card $p '' }
$usedCats = $products | ForEach-Object { $_.category } | Select-Object -Unique
$filterButtons = foreach ($k in $catNames.Keys) {
  if ($usedCats -contains $k) { "        <button class=""chip"" data-filter=""$k"" type=""button"" aria-pressed=""false"">$($catNames[$k])</button>" }
}
foreach ($k in $usedCats) {
  if (-not $catNames.Contains($k)) { $filterButtons += "        <button class=""chip"" data-filter=""$k"" type=""button"" aria-pressed=""false"">$(E $k)</button>" }
}
$catalog = (Get-Head 'Productos de tecnología | Kairos Technology' 'Catálogo de Kairos Technology: audífonos, parlantes, smartwatch, cargadores, iluminación LED y cámaras con envío a todo Colombia.' '' 'productos.html') +
  (Get-Header '' 'productos') + @"
  <main id="contenido" class="view">
    <div class="page-head">
      <h1 class="view-title">Nuestros productos</h1>
      <p class="lead">Audio, relojes, carga, iluminación y accesorios para tu celular, tu computador y tu hogar. Elige el color directamente en cada producto.</p>
    </div>
    <div class="toolbar">
      <label class="search">$(Icon 'search' 18)<span class="sr">Buscar productos</span><input type="search" id="search" placeholder="Buscar audífonos, cargador, LED..." autocomplete="off"></label>
      <label class="select"><span class="sr">Ordenar</span>
        <select id="sort">
          <option value="relevancia">Más relevantes</option>
          <option value="precio-asc">Precio: menor a mayor</option>
          <option value="precio-desc">Precio: mayor a menor</option>
          <option value="nombre">Nombre (A-Z)</option>
        </select>
      </label>
      <label class="toggle"><input type="checkbox" id="only-stock"> Solo disponibles</label>
    </div>
    <div class="filters" id="filters" role="group" aria-label="Filtrar por categoría">
        <button class="chip active" data-filter="todos" type="button" aria-pressed="true">Todos</button>
$($filterButtons -join "`n")
    </div>
    <span class="count" id="count" aria-live="polite">Mostrando $($products.Count) de $($products.Count) productos</span>
    <div class="grid" id="grid">
$($cards -join "`n")
    </div>
    <p class="empty" id="empty" hidden>No encontramos productos con ese filtro. Prueba con otra búsqueda.</p>
  </main>

"@ + (Get-Footer '')
Write-Page 'productos.html' $catalog

# ---------- Página de cada producto ----------
foreach ($p in $products) {
  $thumbs = for ($i = 0; $i -lt $p.images.Count; $i++) {
    $cur = if ($i -eq 0) { 'true' } else { 'false' }
    "          <button type=""button"" data-index=""$i"" aria-current=""$cur"" aria-label=""Ver foto $($i + 1)""><img src=""../img/$($p.images[$i])"" alt="""" width=""100"" height=""100""></button>"
  }
  $specs = foreach ($s in $p.specs) { "          <div><dt>$(E $s[0])</dt><dd>$(E $s[1])</dd></div>" }
  $related = @($products | Where-Object { $_.category -eq $p.category -and $_.id -ne $p.id } | Select-Object -First 4)
  if ($related.Count -lt 4) { $related += @($products | Where-Object { $_.category -ne $p.category } | Select-Object -First (4 - $related.Count)) }
  $relatedCards = foreach ($r in $related) { Get-Card $r '../' }
  $desc = "$($p.name): $($p.shortDesc) Envío a todo Colombia."
  $ld = @"
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "$(E $p.name)",
    "image": "$SiteUrl/img/$($p.images[0])",
    "description": "$(E $p.longDesc)",
    "brand": { "@type": "Brand", "name": "Kairos Technology" },
    "offers": { "@type": "Offer", "priceCurrency": "COP", "price": "$($p.price)", "availability": "https://schema.org/InStock", "url": "$SiteUrl/productos/$($p.id).html" }
  }
  </script>
"@
  $page = (Get-Head "$($p.name) | Kairos Technology" $desc '../' "productos/$($p.id).html" $ld $p.images[0]) +
    (Get-Header '../' 'productos') + @"
  <main id="contenido" class="view">
    <nav class="crumbs" aria-label="Ruta"><a href="../index.html">Inicio</a> / <a href="../productos.html">Productos</a> / <a href="../productos.html#$($p.category)">$(Cat-Name $p.category)</a> / <span>$(E $p.name)</span></nav>
    <div class="detail" id="detail" data-id="$($p.id)">
      <div class="gallery">
        <div class="main-photo"><img id="main-img" src="../img/$($p.images[0])" alt="$(E $p.imageAlt)" width="800" height="800"></div>
        <div class="thumbs" id="thumbs">
$($thumbs -join "`n")
        </div>
      </div>
      <div class="info-panel">
        <div class="tag">$(E $p.categoryLabel)</div>
        <h1>$(E $p.name)</h1>
        <div class="stock-line" id="stock-line"><span class="dot"></span><span id="stock-text">Consultando disponibilidad…</span></div>
        <div class="price">`$$(Money $p.price)<small>COP</small></div>
        <p class="desc">$(E $p.shortDesc)</p>
        <div class="option-block" id="color-block" hidden>
          <div class="option-label">Color: <strong id="color-name"></strong></div>
          <div class="color-picker" id="color-picker" role="radiogroup" aria-label="Elige un color"></div>
        </div>
        <div class="option-block">
          <div class="option-label">Cantidad</div>
          <div class="buy-row">
            <div class="qty" data-qty>
              <button type="button" data-step="-1" aria-label="Quitar una unidad">−</button>
              <input type="number" id="qty" value="1" min="1" inputmode="numeric" aria-label="Cantidad">
              <button type="button" data-step="1" aria-label="Agregar una unidad">+</button>
            </div>
            <button class="btn-add big" id="add-detail" data-name="$(E $p.name)" type="button">$(Icon 'cart' 20)<span>Agregar al carrito</span></button>
          </div>
          <button class="btn-buy" id="buy-now" type="button">Comprar ahora</button>
        </div>
        <ul class="assurance">
          <li>$(Icon 'truck' 20) Envío a todo Colombia</li>
          <li>$(Icon 'card' 20) Transferencia o contra entrega en Bogotá</li>
          <li>$(Icon 'shield' 20) Producto revisado antes de enviarlo</li>
        </ul>
      </div>
    </div>
    <section class="detail-more">
      <div class="info-card">
        <h2>Descripción</h2>
        <p>$(E $p.longDesc)</p>
      </div>
      <div class="info-card">
        <h2>Características</h2>
        <dl class="specs">
$($specs -join "`n")
        </dl>
      </div>
    </section>
    <section class="section">
      <div class="section-head"><h2>También te puede gustar</h2><a href="../productos.html">Ver catálogo $(Icon 'arrow' 16)</a></div>
      <div class="grid">
$($relatedCards -join "`n")
      </div>
    </section>
  </main>

"@ + (Get-Footer '../')
  Write-Page "productos/$($p.id).html" $page
}

# ---------- Nosotros ----------
$nosotros = (Get-Head 'Quiénes somos | Kairos Technology' 'Conoce la misión, la visión y los valores de Kairos Technology, tienda de accesorios de tecnología en Colombia.' '' 'nosotros.html') +
  (Get-Header '' 'nosotros') + @"
  <main id="contenido" class="view">
    <div class="page-head">
      <h1 class="view-title">Quiénes somos</h1>
      <p class="lead">Kairos Technology nace para que comprar accesorios tecnológicos sea fácil, seguro y cercano.</p>
    </div>
    <div class="about">
      <section class="info-card"><h2>Misión</h2><p>Ofrecer accesorios de tecnología de buena calidad a precios justos, con envíos a todo Colombia y una atención cercana que haga de cada compra una decisión confiable.</p></section>
      <section class="info-card"><h2>Visión</h2><p>Ser la tienda de accesorios tecnológicos más confiable de Colombia en 2031, reconocida por su calidad, su servicio y su presencia digital en español e inglés.</p></section>
    </div>
    <h2 class="section-title">Valores</h2>
    <div class="values">
      <div class="info-card">$(Icon 'shield' 28)<h3>Confianza</h3><p>Lo que prometemos, lo cumplimos.</p></div>
      <div class="info-card">$(Icon 'box' 28)<h3>Calidad</h3><p>Solo vendemos lo que usaríamos nosotros.</p></div>
      <div class="info-card">$(Icon 'chat' 28)<h3>Cercanía</h3><p>Respondemos rápido y hablamos claro.</p></div>
    </div>
  </main>

"@ + (Get-Footer '')
Write-Page 'nosotros.html' $nosotros

# ---------- Contacto ----------
$contacto = (Get-Head 'Contacto | Kairos Technology' 'Escríbenos a Kairos Technology. Envíos a todo Colombia desde Bogotá.' '' 'contacto.html') +
  (Get-Header '' 'contacto') + @"
  <main id="contenido" class="view">
    <div class="page-head">
      <h1 class="view-title">Contacto</h1>
      <p class="lead">Escríbenos y te respondemos lo antes posible.</p>
    </div>
    <div class="about">
      <section class="info-card"><h2>Ciudad</h2><p>Bogotá, Colombia. Envíos a todo el país.</p></section>
      <section class="info-card"><h2>Correo</h2><p><a href="mailto:$(E $Email)">$(E $Email)</a></p></section>
      <section class="info-card" id="whatsapp-card" hidden><h2>WhatsApp</h2><p><a id="whatsapp-link" href="#" rel="noopener" target="_blank">Escríbenos por WhatsApp</a></p></section>
      <section class="info-card"><h2>Redes</h2><p>Instagram · TikTok · Facebook</p></section>
    </div>
  </main>

"@ + (Get-Footer '')
Write-Page 'contacto.html' $contacto

# ---------- Carrito ----------
$carrito = (Get-Head 'Carrito | Kairos Technology' 'Tu carrito de compras en Kairos Technology.' '' 'carrito.html') +
  (Get-Header '' 'carrito') + @"
  <main id="contenido" class="view">
    <div class="page-head">
      <h1 class="view-title">Tu carrito</h1>
    </div>
    <div class="cart-empty info-card" id="cart-empty" hidden>
      $(Icon 'cart' 40)
      <h2>Tu carrito está vacío</h2>
      <p>Agrega productos desde el catálogo y aquí verás el resumen de tu pedido.</p>
      <a class="cta" href="productos.html">Ver productos</a>
    </div>
    <div class="cart-layout" id="cart-layout" hidden>
      <section class="cart-items" aria-label="Productos en tu carrito">
        <ul class="cart-list" id="cart-list"></ul>
        <div class="cart-tools">
          <a class="link" href="productos.html">← Seguir comprando</a>
          <button class="link danger" id="cart-clear" type="button">Vaciar carrito</button>
        </div>
      </section>
      <aside class="cart-summary info-card" aria-label="Resumen del pedido">
        <h2>Resumen</h2>
        <dl>
          <div><dt>Productos (<span id="sum-units">0</span>)</dt><dd id="sum-subtotal">`$0</dd></div>
          <div><dt>Envío</dt><dd>Se calcula al confirmar</dd></div>
          <div class="total"><dt>Total</dt><dd id="sum-total">`$0</dd></div>
        </dl>
        <p class="warn" id="stock-warn" hidden></p>
        <button class="btn-buy" id="checkout-btn" type="button">Comprar</button>
        <p class="fine">Pagos: transferencia o contra entrega en Bogotá. Pronto podrás pagar en línea con tarjeta, PSE y Nequi.</p>
      </aside>
    </div>

    <section class="checkout info-card" id="checkout" hidden aria-labelledby="checkout-title">
      <h2 id="checkout-title">Datos para tu pedido</h2>
      <p class="lead">Déjanos tus datos y te confirmamos el pago y el envío. No cobramos nada todavía.</p>
      <form id="checkout-form" novalidate>
        <div class="form-grid">
          <label>Nombre completo<input name="nombre" required autocomplete="name"></label>
          <label>Celular<input name="celular" required inputmode="tel" autocomplete="tel"></label>
          <label>Ciudad<input name="ciudad" required autocomplete="address-level2"></label>
          <label>Dirección<input name="direccion" required autocomplete="street-address"></label>
        </div>
        <fieldset class="pay-options">
          <legend>¿Cómo quieres pagar?</legend>
          <label><input type="radio" name="pago" value="Transferencia" checked> Transferencia bancaria</label>
          <label><input type="radio" name="pago" value="Contra entrega (Bogotá)"> Contra entrega (solo Bogotá)</label>
          <label class="soon"><input type="radio" name="pago" value="En línea" disabled> Pago en línea <small>Próximamente</small></label>
        </fieldset>
        <label>Notas (opcional)<textarea name="notas" rows="2"></textarea></label>
        <p class="form-error" id="form-error" role="alert" hidden></p>
        <div class="checkout-actions">
          <button class="btn-buy" type="submit" data-channel="whatsapp" id="send-whatsapp" hidden>Enviar pedido por WhatsApp</button>
          <button class="btn-add big" type="submit" data-channel="email">Enviar pedido por correo</button>
        </div>
      </form>
    </section>
  </main>

"@ + (Get-Footer '')
Write-Page 'carrito.html' $carrito

# ---------- Términos y privacidad (borradores) ----------
$terminos = (Get-Head 'Términos y condiciones | Kairos Technology' 'Términos y condiciones de compra en Kairos Technology.' '' 'terminos.html') +
  (Get-Header '' '') + @"
  <main id="contenido" class="view prose">
    <h1 class="view-title">Términos y condiciones</h1>
    <p><em>Borrador. Debe revisarlo un abogado antes de publicarse.</em></p>
    <h2>1. Responsable</h2><p>$(E $Legal) es el responsable de esta tienda en línea. Contacto: $(E $Email).</p>
    <h2>2. Productos y precios</h2><p>Los precios se muestran en pesos colombianos e incluyen los impuestos que apliquen. Las características de los productos corresponden a la ficha técnica del fabricante.</p>
    <h2>3. Pedidos y pagos</h2><p>Los pedidos se confirman por WhatsApp o correo electrónico. Aceptamos pago por transferencia, pasarela de pago en línea (cuando esté activa) y pago contra entrega, este último solo para entregas en Bogotá.</p>
    <h2>4. Envíos</h2><p>Hacemos envíos a todo Colombia. [Indicar tiempos y costos de envío.]</p>
    <h2>5. Devoluciones y garantía</h2><p>[Indicar el plazo para devolución y la garantía legal aplicable.]</p>
    <h2>6. Ley aplicable</h2><p>Estos términos se rigen por la legislación colombiana.</p>
  </main>

"@ + (Get-Footer '')
Write-Page 'terminos.html' $terminos

$privacidad = (Get-Head 'Política de privacidad | Kairos Technology' 'Cómo Kairos Technology trata tus datos personales.' '' 'privacidad.html') +
  (Get-Header '' '') + @"
  <main id="contenido" class="view prose">
    <h1 class="view-title">Política de privacidad</h1>
    <p><em>Borrador. Debe revisarlo un abogado antes de publicarse.</em></p>
    <h2>1. Responsable del tratamiento</h2><p>$(E $Legal). Correo: $(E $Email).</p>
    <h2>2. Datos que recogemos</h2><p>[Listar los datos que se piden en la tienda: nombre, correo, dirección, teléfono.]</p>
    <h2>3. Finalidad</h2><p>Usamos tus datos para procesar pedidos, enviar tu compra y responder tus solicitudes.</p>
    <h2>4. Tus derechos</h2><p>Puedes conocer, actualizar, rectificar o suprimir tus datos escribiendo a $(E $Email), según la Ley 1581 de 2012.</p>
    <h2>5. Base de datos</h2><p>[Indicar si la base de datos está inscrita en el Registro Nacional de Bases de Datos de la SIC.]</p>
  </main>

"@ + (Get-Footer '')
Write-Page 'privacidad.html' $privacidad

# ---------- SEO: robots.txt y sitemap.xml ----------
$pages = @('index.html','productos.html','nosotros.html','contacto.html','terminos.html','privacidad.html') + ($products | ForEach-Object { "productos/$($_.id).html" })
$urls = $pages | ForEach-Object { "  <url><loc>$SiteUrl/$_</loc></url>" }
$sitemap = "<?xml version=""1.0"" encoding=""UTF-8""?>`n<urlset xmlns=""http://www.sitemaps.org/schemas/sitemap/0.9"">`n$($urls -join "`n")`n</urlset>`n"
Write-Page 'sitemap.xml' $sitemap
Write-Page 'robots.txt' "User-agent: *`nAllow: /`n`nSitemap: $SiteUrl/sitemap.xml`n"

Write-Output "Listo: $($pages.Count) páginas generadas en $Site"
