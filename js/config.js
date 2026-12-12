// Configuración de la tienda Kairos. Este archivo SÍ se edita a mano
// (build\build.ps1 no lo toca). Guía completa en GUIA-INVENTARIO.md.
window.KAIROS_CONFIG = {
  // Enlaces CSV de tu hoja de inventario en Google Sheets: uno por pestaña (categoría).
  // La hoja está publicada en: Archivo > Compartir > Publicar en la web > Todo el documento > CSV.
  // Para una pestaña nueva, copia una línea y cambia el número gid por el de la pestaña
  // (sale en la barra de direcciones al abrirla: ...#gid=NUMERO).
  // Si la lista queda vacía, la página usa el archivo data/inventario.csv del repositorio.
  inventoryUrl: [
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vR13wc5WUMlVA3omuOZ0CMPEfp6gbb1bbiJpp2FEJsIoLF-ZDNxb9eG2bcZJJ2mvmafXx1aT3m1tjzl/pub?gid=1324439838&single=true&output=csv", // Parlantes
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vR13wc5WUMlVA3omuOZ0CMPEfp6gbb1bbiJpp2FEJsIoLF-ZDNxb9eG2bcZJJ2mvmafXx1aT3m1tjzl/pub?gid=498688931&single=true&output=csv", // Audífonos
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vR13wc5WUMlVA3omuOZ0CMPEfp6gbb1bbiJpp2FEJsIoLF-ZDNxb9eG2bcZJJ2mvmafXx1aT3m1tjzl/pub?gid=1774389502&single=true&output=csv", // Relojes
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vR13wc5WUMlVA3omuOZ0CMPEfp6gbb1bbiJpp2FEJsIoLF-ZDNxb9eG2bcZJJ2mvmafXx1aT3m1tjzl/pub?gid=1344508734&single=true&output=csv", // Carga
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vR13wc5WUMlVA3omuOZ0CMPEfp6gbb1bbiJpp2FEJsIoLF-ZDNxb9eG2bcZJJ2mvmafXx1aT3m1tjzl/pub?gid=1672547267&single=true&output=csv", // Accesorios
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vR13wc5WUMlVA3omuOZ0CMPEfp6gbb1bbiJpp2FEJsIoLF-ZDNxb9eG2bcZJJ2mvmafXx1aT3m1tjzl/pub?gid=2019680420&single=true&output=csv", // Iluminación
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vR13wc5WUMlVA3omuOZ0CMPEfp6gbb1bbiJpp2FEJsIoLF-ZDNxb9eG2bcZJJ2mvmafXx1aT3m1tjzl/pub?gid=1358803583&single=true&output=csv", // Hogar
  ],

  // Número de WhatsApp para recibir pedidos, con indicativo y sin espacios ni "+". Ejemplo: "573001234567".
  // Si lo dejas vacío, el pedido se envía solo por correo.
  whatsapp: "",

  // Correo que recibe los pedidos.
  email: "kairos.tecnology.tienda@gmail.com",

  // Con cuántas unidades o menos se muestra el aviso "¡Últimas unidades!".
  lowStock: 3,

  // Minutos que el navegador guarda el inventario antes de volver a consultarlo.
  cacheMinutes: 3
};
