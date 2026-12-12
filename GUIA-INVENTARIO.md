# Inventario en Google Sheets (stock y colores)

La página lee el stock y los colores de cada producto desde una hoja de Google Sheets.
Cuando cambias un número en la hoja, la tienda lo muestra en unos minutos, sin volver a subir nada.

## 1. Crear la hoja

La hoja **Inventario Kairos** ya está creada en tu Google Drive, con **una pestaña por categoría**:
Parlantes, Audífonos, Relojes, Carga, Accesorios, Iluminación y Hogar. Todas tienen las mismas columnas.
(La plantilla `data/inventario.csv` del repositorio solo se usa si Google no responde.)

Las columnas son:

| Columna        | Qué va                                                                 | Ejemplo            |
|----------------|------------------------------------------------------------------------|--------------------|
| `id`           | El id del producto (igual que en `data/productos.json`). No lo cambies. | `diadema-g61`      |
| `producto`     | Nombre, solo para que tú te ubiques. La página no lo usa.              | Diadema Gamer G61  |
| `color`        | Nombre del color. Déjalo vacío si el producto no tiene colores.       | `Negro`            |
| `codigo_color` | Opcional. Color exacto en formato `#RRGGBB`.                           | `#1d1d1f`          |
| `stock`        | Unidades disponibles. `0` = agotado. Vacío = no llevas la cuenta.      | `4`                |

**Un producto con varios colores lleva una fila por color**, repitiendo el `id`:

```
id,producto,color,codigo_color,stock
smartwatch-9-mini,Smartwatch 9 Mini,Rosa,#f4a6c0,0
smartwatch-9-mini,Smartwatch 9 Mini,Gris,,2
smartwatch-9-mini,Smartwatch 9 Mini,Negro,,5
diadema-k22,Diadema Movisun K22,,,10
```

Con eso la página muestra:
- Los puntos de color en cada tarjeta y el selector de color en la página del producto.
- "En stock: N unidades", "¡Últimas N!" (3 o menos) o "Agotado".
- El carrito no deja agregar más unidades de las que hay.

Los colores comunes (negro, blanco, gris, rosa, azul, rojo, verde, dorado, plateado, morado, RGB...)
se pintan solos; usa `codigo_color` solo si quieres un tono exacto.

## 2. Publicar la hoja y conectarla

1. En la hoja: **Archivo > Compartir > Publicar en la web**.
2. Elige la pestaña **Inventario** y el formato **Valores separados por comas (.csv)**. Toca **Publicar**.
3. Copia el enlace (termina en `output=csv`).
4. `js/config.js` tiene en `inventoryUrl` una línea por pestaña. Cada línea es el enlace publicado
   con el número `gid` de la pestaña (lo ves en la barra de direcciones al abrirla: `...#gid=NUMERO`).

```js
inventoryUrl: [
  "https://docs.google.com/spreadsheets/d/e/XXXX/pub?gid=1324439838&single=true&output=csv", // Parlantes
  ...
],
```

5. **Si creas una pestaña nueva**, agrega su línea con su `gid` y sube el cambio a GitHub.
   Mover productos entre pestañas existentes no requiere cambiar nada.

Google tarda hasta 5 minutos en actualizar el CSV publicado, y cada navegador guarda el
inventario 3 minutos (`cacheMinutes` en `js/config.js`).

Si el enlace está vacío o Google no responde, la página usa `data/inventario.csv` del repositorio.

## 3. Pedidos por WhatsApp

En `js/config.js`, pon tu número en `whatsapp` (con 57 y sin espacios, por ejemplo `"573001234567"`).
Así el botón **Comprar** del carrito permite enviar el pedido por WhatsApp además de por correo.

## 4. Productos nuevos

1. Agrega el producto en `data/productos.json` y sus fotos en `img/`.
2. Ejecuta `powershell -ExecutionPolicy Bypass -File build\build.ps1`.
3. Agrega la fila (o filas por color) en la hoja de Google con el mismo `id`.

## Más adelante: pasarela de pago

El formulario del carrito está listo para conectar una pasarela (Wompi, Mercado Pago, ePayco).
La opción "Pago en línea" ya aparece como "Próximamente" y se activa cuando se integre.
