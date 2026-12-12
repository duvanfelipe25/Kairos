// Configuración de la tienda Kairos. Este archivo SÍ se edita a mano
// (build\build.ps1 no lo toca). Guía completa en GUIA-INVENTARIO.md.
window.KAIROS_CONFIG = {
  // Enlace CSV de tu hoja de inventario en Google Sheets.
  // En Google Sheets: Archivo > Compartir > Publicar en la web > (hoja "Inventario") > Valores separados por comas (.csv) > Publicar.
  // Pega aquí el enlace que te da Google (termina en output=csv).
  // Si lo dejas vacío, la página usa el archivo data/inventario.csv del repositorio.
  inventoryUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vR13wc5WUMlVA3omuOZ0CMPEfp6gbb1bbiJpp2FEJsIoLF-ZDNxb9eG2bcZJJ2mvmafXx1aT3m1tjzl/pub?output=csv",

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
