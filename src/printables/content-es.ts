import type { PrintablesContent } from "./content";
import { SITE_HOST, SITE_NAME } from "../site";

// The Spanish printables (SW-62), drafted by Claude like the rest of the Spanish
// site and covered by the native-speaker review (SW-29). Same sheet ids and refs
// as content.ts.

/** Debajo de cada hoja de conteo (SW-92): los votos en papel se suman a los del celular en la app. */
const TALLY_NOTE =
  "¿También dejas votar por celular en la app? Cuenta aquí y suma el total en la app, en Votos en papel. Cada persona vota de una sola forma: escanea el código o toma una boleta en papel.";

export const es: PrintablesContent = {
  lang: "es",
  langName: "Español",
  path: "/es/imprimibles/",
  title: "Imprimibles gratis para tu concurso",
  description:
    "Boletas, hojas del jurado y hojas de conteo gratis para imprimir, para tu próximo concurso de cocina. PDF tamaño carta.",
  intro: "Boletas, hojas de puntos y hojas de conteo para tu próximo concurso. Gratis para imprimir y compartir, sin registrarte.",
  appHref: "/?lang=es",
  downloadPdf: "Descargar el PDF",
  orPrint: "O imprime esta página directamente desde tu navegador.",
  tipsTitle: "Consejos para el día",
  guideLink: "Lee la guía",
  allPrintables: "Todos los imprimibles",
  skipThePaper: "Olvídate del papel: los invitados votan en su teléfono y la app cuenta.",
  runItFree: `Organiza tu propio concurso, gratis, en ${SITE_HOST}`,
  backToApp: `Ir a ${SITE_NAME}`,
  partOf: "Parte de",
  sheets: [
    {
      id: "pie",
      path: "/es/imprimibles/boleta-concurso-de-pays/",
      ref: "pie",
      guidePath: "/es/guias/concurso-de-pays-de-accion-de-gracias/",
      title: "Boleta para concurso de pays",
      description:
        "Boleta gratis para imprimir para un concurso de pays de Acción de Gracias, seis por hoja, con hoja de conteo de votos. PDF tamaño carta.",
      intro: "Seis boletas por hoja, más una hoja de conteo. Numera cada pay, reparte las boletas y cuenta al final.",
      tips: [
        "Pon una tarjeta con un número junto a cada pay en lugar del nombre de quien lo hizo, para que voten por el pay y no por su tía favorita.",
        "Una boleta por invitado. Imprime algunas de más para quien llegue tarde.",
        "Puede haber empates. Llámalos cocampeones, o que se vuelvan a probar los pays empatados.",
      ],
      parts: [
        { kind: "slips", heading: "Boleta del concurso de pays", lines: ["Mejor pay", "Mejor masa", "Más original"] },
        { kind: "tally", heading: "Conteo del concurso de pays", columns: ["Pay #", "Pay", "Repostero", "Votos", "Total"], note: TALLY_NOTE },
      ],
    },
    {
      id: "cookie",
      path: "/es/imprimibles/hoja-de-puntos-concurso-de-galletas/",
      ref: "cookie",
      guidePath: "/es/guias/concurso-de-galletas-de-navidad/",
      title: "Hoja de puntos para concurso de galletas",
      description:
        "Hoja de puntos gratis para imprimir para un concurso de galletas navideñas: el jurado califica sabor, textura, presentación y espíritu navideño. Incluye boletas. PDF tamaño carta.",
      intro: "Una hoja de puntos para cada juez, más boletas del voto del público para todos los demás.",
      sections: [
        {
          heading: "¿Necesitas reglas para mandar?",
          text: "Copia nuestra plantilla y llena los espacios. Sirve en cualquier época del año.",
          to: "/es/guias/reglas-concurso-de-galletas/",
          linkText: "Reglas y categorías para un concurso de galletas",
        },
      ],
      tips: [
        "Dale a cada juez su propia hoja, y que califiquen antes de comentarlo entre ellos.",
        "Un plato de cada galleta por juez lo mantiene justo: a nadie le toca la rota.",
        "Suma cada fila: gana el total más alto. Deja aparte el voto del público, para que los invitados también tengan un premio por el que votar.",
      ],
      parts: [
        {
          kind: "scores",
          heading: "Hoja de puntos del concurso de galletas",
          scale: "Califica cada una del 1 (no me gustó) al 5 (excelente).",
          judge: "Juez",
          entry: "Galleta #",
          criteria: ["Sabor", "Textura", "Presentación", "Espíritu navideño"],
          total: "Total",
        },
        { kind: "slips", heading: "Voto del público: galletas", lines: ["Mi galleta favorita"] },
      ],
    },
    {
      id: "chili",
      path: "/es/imprimibles/boleta-concurso-de-chili/",
      ref: "chili",
      guidePath: "/es/guias/como-juzgar-un-concurso-de-chili/",
      title: "Boleta y hoja del jurado para concurso de chili",
      description:
        "Boleta gratis para imprimir para un concurso de chili, una hoja del jurado para aroma, color, consistencia, sabor y regusto, y una hoja de conteo. PDF tamaño carta.",
      intro: "Boletas para invitados, una hoja del jurado con las cinco cosas que se califican en un chili, y una hoja de conteo.",
      sections: [
        {
          heading: "¿Necesitas reglas para mandar?",
          text: "Copia nuestra plantilla, llena los espacios y mándala con la invitación. Incluye frijoles, hora de entrega, seguridad y empates.",
          to: "/es/guias/reglas-y-categorias-concurso-de-chili/",
          linkText: "Reglas y categorías para un concurso de chili",
        },
      ],
      tips: [
        "Sirve cada chili en vasos iguales y numerados, para que nadie sepa de quién es cada uno.",
        "Ten agua, galletas saladas o pan entre probadas.",
        "El jurado califica cada chili antes de pasar al siguiente, sin ir y venir.",
      ],
      parts: [
        { kind: "slips", heading: "Boleta del concurso de chili", lines: ["Mejor chili", "Mejor picante"] },
        {
          kind: "scores",
          heading: "Hoja del jurado: chili",
          scale: "Califica cada uno del 1 (malo) al 10 (excelente).",
          judge: "Juez",
          entry: "Chili #",
          criteria: ["Aroma", "Color", "Consistencia", "Sabor", "Regusto"],
          total: "Total",
        },
        { kind: "tally", heading: "Conteo del concurso de chili", columns: ["Chili #", "Chili", "Cocinero", "Votos", "Total"], note: TALLY_NOTE },
      ],
    },
    {
      id: "superbowl",
      path: "/es/imprimibles/boleta-chili-super-bowl/",
      ref: "superbowl",
      guidePath: "/es/guias/concurso-de-chili-super-bowl/",
      title: "Boleta y hoja de conteo gratis para el Super Bowl (PDF)",
      h1: "Boleta gratis para el concurso de chili del Super Bowl",
      description:
        "Organiza un concurso de chili en tu fiesta del Super Bowl. Boleta imprimible gratis, votación por código QR desde el celular y una regla de desempate.",
      intro:
        "Un PDF gratis para un concurso de chili en el Super Bowl: una boleta para cada invitado y una hoja para contar los votos.",
      sections: [
        {
          heading: "Boleta del concurso de chili del Super Bowl",
          text: "Seis boletas por hoja para recortar. Cada invitado elige su chili favorito y el mejor adorno. Está en el PDF.",
          to: "pdf",
          linkText: "Descargar el PDF",
        },
        {
          heading: `¿Prefieres votar con el celular? Hazlo gratis en ${SITE_NAME}`,
          text: "Crea un evento gratis, agrega cada chili e imprime el cartel con el código QR. Los invitados lo escanean y votan una vez. Nadie sabe quién cocinó cada uno.",
          to: "app",
          linkText: "Organiza tu propio concurso, gratis",
        },
      ],
      tips: [
        "Define las reglas antes de cocinar: solo ollas de cocción lenta o cualquier olla, y una porción máxima por invitado.",
        "Numera las ollas, no a los cocineros. La votación a ciegas cuida la amistad.",
        "Prueba porciones pequeñas. Con unos 60 ml de cada chili basta; galletas saladas o arroz blanco ayudan entre una prueba y otra.",
        "Desempate: si dos chilis empatan, se vota de nuevo solo entre los empatados.",
      ],
      parts: [
        { kind: "slips", heading: "Boleta del concurso de chili del Super Bowl", lines: ["Favorito de la fiesta (número de chili)", "Mejor adorno (número de chili)"] },
        { kind: "tally", heading: "Conteo del chili del Super Bowl", columns: ["N.º de chili", "Chili", "Cocinero", "Votos", "Total"], note: TALLY_NOTE },
      ],
    },
    {
      id: "bbq",
      path: "/es/imprimibles/hoja-del-jurado-concurso-de-barbacoa/",
      ref: "bbq",
      guidePath: "/es/guias/concurso-de-barbacoa-en-casa/",
      title: "Hoja del jurado y boleta para concurso de barbacoa",
      description:
        "Hoja del jurado gratis para imprimir para un concurso de barbacoa (sabor, suavidad, presentación), boleta del voto del público y hoja de conteo, todo en un PDF. Tamaño carta.",
      intro:
        "Un PDF gratis para un concurso de barbacoa en casa: una hoja para el jurado, boletas del voto del público para los invitados y una hoja de conteo.",
      sections: [
        {
          heading: "Hoja del jurado para barbacoa",
          text: "Una fila por participante, calificada del 1 al 10 en sabor, suavidad y presentación. El sabor vale doble y la suavidad una vez y media, los mismos pesos que la plantilla de barbacoa de la app. Es un formato amistoso para el patio, no una hoja oficial de KCBS.",
          to: "pdf",
          linkText: "Descargar el PDF",
        },
        {
          heading: "Boleta del voto del público y conteo",
          text: "Seis boletas por hoja para recortar, y una hoja de conteo. Están en el mismo PDF que la hoja del jurado.",
          to: "pdf",
          linkText: "Descargar el PDF",
        },
        {
          heading: `¿Prefieres votar por celular? Hazlo gratis en ${SITE_NAME}`,
          text: "Olvídate del papel: los invitados votan en su teléfono y la app cuenta.",
          to: "app",
          linkText: `Ir a ${SITE_NAME}`,
        },
      ],
      tips: [
        "Numera cada participante y guarda la lista de cocineros fuera de la vista, para que el jurado y los invitados califiquen la barbacoa y no a quien la hizo.",
        "Juzga una carne a la vez (costillas, brisket, pollo, cerdo) para no comparar cortes distintos.",
        "Multiplica cada calificación por su peso y suma la fila. Gana el total más alto. Deja aparte el voto del público, para que los invitados también tengan un premio por el que votar.",
      ],
      parts: [
        {
          kind: "scores",
          heading: "Hoja del jurado: barbacoa",
          scale: "Califica cada una del 1 (malo) al 10 (excelente). El sabor vale ×2, la suavidad ×1.5 y la presentación ×1.",
          judge: "Juez",
          entry: "Núm.",
          criteria: ["Sabor (×2)", "Suavidad (×1.5)", "Presentación (×1)"],
          total: "Total con pesos",
        },
        { kind: "slips", heading: "Voto del público: barbacoa", lines: ["Mi barbacoa favorita"] },
        { kind: "tally", heading: "Conteo del concurso de barbacoa", columns: ["Núm.", "Platillo", "Cocinero", "Votos", "Total"], note: TALLY_NOTE },
      ],
    },
    {
      id: "soup",
      path: "/es/imprimibles/boleta-concurso-de-sopas/",
      ref: "soup",
      guidePath: "/es/guias/concurso-de-sopas/",
      title: "Boleta gratis para un concurso de sopas (PDF)",
      h1: "Boleta imprimible gratis para un concurso de sopas",
      description:
        "Boleta gratis para imprimir para un concurso de sopas: 6 boletas por hoja, una hoja del jurado y una hoja de conteo en un PDF. O vota desde el celular con un código QR.",
      intro:
        "Un PDF gratis de tres páginas: seis boletas para recortar, una hoja del jurado y una hoja de conteo. Sin registrarte.",
      sections: [
        {
          heading: "Boleta del concurso de sopas",
          text: "Seis boletas por hoja para recortar. Cada invitado escribe el número de la mejor sopa y de la más creativa.",
          to: "pdf",
          linkText: "Descargar el PDF",
        },
        {
          heading: "Hoja del jurado imprimible",
          text: "Una fila por sopa, del 1 al 10 en aroma, apariencia, textura y sabor. Está en el mismo PDF.",
          to: "pdf",
          linkText: "Descargar el PDF",
        },
        {
          heading: `¿Prefieres votar con el celular? Hazlo gratis en ${SITE_NAME}`,
          text: "Los invitados escanean un código QR, votan desde el celular y la app cuenta.",
          to: "app",
          linkText: `Ir a ${SITE_NAME}`,
        },
      ],
      tips: [
        "Pon un número frente a cada olla y guarda la lista de cocineros fuera de la vista.",
        "Pon una tarjeta de ingredientes junto a cada olla. La crema, la harina, los mariscos y el caldo de pollo no se notan en una sopa.",
        "Sirve pruebas de 2 oz, con agua y pan simple entre una y otra.",
      ],
      parts: [
        { kind: "slips", heading: "Boleta del concurso de sopas", lines: ["Mejor sopa", "Más creativa"] },
        {
          kind: "scores",
          heading: "Hoja del jurado: sopas",
          scale: "Califica cada una del 1 (mala) al 10 (excelente). En un empate gana la nota más alta de sabor.",
          judge: "Juez",
          entry: "Sopa #",
          criteria: ["Aroma", "Apariencia", "Textura", "Sabor"],
          total: "Total",
        },
        { kind: "tally", heading: "Conteo del concurso de sopas", columns: ["Sopa #", "Sopa", "Cocinero", "Votos", "Total"], note: TALLY_NOTE },
      ],
    },
  ],
};
