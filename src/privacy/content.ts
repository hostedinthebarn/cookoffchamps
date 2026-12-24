// The privacy page (BIZ-38), from Counsel's draft B in review-2026-Q4. Words live
// here, apart from the page template; the Spanish version is below, with the same
// sections in the same order. Every fact was checked against the code, and the Q&A
// in src/help/ must say the same things: change both together.
// The Pro events section (BIZ-72) is Counsel's BIZ-45 second-pass draft; its Spanish needs native-speaker review (SW-29 style).
// Until BIZ-1 forms the LLC the party is the parent brand (PARENT_SITE_NAME); then name it here.
// The heard_from line, "How long" addition and first dated note (MKT-149) are Counsel's MKT-148 wording; the Spanish needs a native-speaker read.
// Not legal advice.

import { CONTACT_EMAIL, PARENT_SITE_NAME, PRIVACY_EMAIL, SITE_NAME } from "../site";

export interface PrivacySection {
  id: string;
  title: string;
  body: string[];
}

export interface PrivacyContent {
  lang: string;
  langName: string;
  /** Where the page is published, e.g. "/privacy/". */
  path: string;
  title: string;
  /** The footer link's text. */
  linkText: string;
  description: string;
  /** Shown as "Last updated: …"; change it whenever the words change. */
  updatedLabel: string;
  updated: string;
  appHref: string;
  /** The Q&A, linked at the foot of the page. */
  helpLink: string;
  helpHref: string;
  partOf: string;
  sections: PrivacySection[];
}

/** The address for privacy questions and requests; it must be routed to a real inbox. */
export { PRIVACY_EMAIL };

export const en: PrivacyContent = {
  lang: "en",
  langName: "English",
  path: "/privacy/",
  title: "Privacy Policy",
  linkText: "Privacy Policy",
  description: `What ${SITE_NAME} keeps about organizers, cooks and guests, for how long, and who else handles it.`,
  updatedLabel: "Last updated",
  updated: "2026-12-14",
  appHref: "/",
  helpLink: "Help and questions",
  helpHref: "/help/#privacy",
  partOf: "Part of",
  sections: [
    {
      id: "who",
      title: "Who we are",
      body: [`${SITE_NAME} is run by ${PARENT_SITE_NAME}. Questions or requests: ${PRIVACY_EMAIL}.`],
    },
    {
      id: "what-we-keep",
      title: "What we keep",
      body: [
        "Organizers: your email address, your events and a login session.",
        "Co-organizers: the email address the organizer added, and the invite we send you.",
        "Cooks: the name, dish and photo the organizer enters.",
        "How you heard about us: if an organizer chooses to tell us after the reveal, one answer per event (Facebook, Instagram, YouTube, Google, a friend or other). It's kept with the event and deleted with it. We use it only to see which ways of finding us work.",
        "Guests: a random ID in a cookie, kept with your vote. No guest names or emails.",
        "IP addresses: only in a scrambled form (a keyed hash), to limit login emails and code guesses. It can't be turned back into the address without a secret key that only the app holds.",
      ],
    },
    {
      id: "emails",
      title: "Emails from us",
      body: [
        `We email organizers their login links, and co-organizers their invites. After your event, Gary, who built ${SITE_NAME}, may email you once from ${CONTACT_EMAIL} to ask how it went. If you reply that you'd rather not hear from us, we won't email you again. We don't add you to a mailing list or use your address for advertising.`,
      ],
    },
    {
      id: "pro-events",
      title: "Pro events",
      body: [
        "In a pro event, the organizer also enters each judge's name and each dish's raffle-ticket number. Judges' scores and comments are kept with the event.",
        "The organizer can download the results, including judges' names, scores and comments, and can let cooks read the comments on their own dish (the comments, not who wrote them). Public results never show judges' names. All of it is deleted with the event.",
      ],
    },
    {
      id: "photos",
      title: "Photos",
      body: ["We remove location, time and phone details from every photo before storing it. Anyone with the event link can see them."],
    },
    {
      id: "social",
      title: "Our social media accounts",
      body: [
        "When you comment on or message our Facebook, Instagram or YouTube accounts, we keep your username, what you wrote and our reply, so we can answer you and check our replies. Cindy, our AI assistant, writes some replies and tells you she's an AI. We delete our copy within 30 days. Those platforms keep their own copies under their own policies. We never sell these messages or use them for advertising.",
      ],
    },
    {
      id: "how-long",
      title: "How long",
      body: [
        "Login links: 15 minutes. Sessions: 30 days. Vote cookie: one year. Scrambled IP addresses: a day at most. Events, votes, photos and how-you-heard answers: until the event's creator deletes it. Comments and messages on our social media accounts: up to 30 days. YouTube comments: up to 30 days.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies",
      body: [
        "Two, both needed for the app to work: one keeps you logged in, one remembers your vote. Your language choice is kept in your browser (localStorage). No advertising cookies, so there is no cookie banner.",
        "We count page visits with Cloudflare Web Analytics, which sets no cookies and builds no profile of you. If you'd rather not be counted, blocking static.cloudflareinsights.com in your browser or a content blocker stops it, and the app works the same.",
      ],
    },
    {
      id: "others",
      title: "Who else handles it",
      body: [
        "Cloudflare (hosting, storage, anti-bot check, visit counts) and Resend (email). They process it for us, not for themselves. We don't sell data.",
        `Google handles the email Gary sends and receives from ${CONTACT_EMAIL}, including your reply if you write back.`,
        "Anthropic runs the AI that reads messages and comments on our social media accounts and writes Cindy's replies. It handles them only for us, not for its own purposes.",
        "We also read the analytics for our own social media accounts (Facebook, Instagram, YouTube and Pinterest) to see how our posts do. That's about our posts and holds nothing about the people who use the app.",
      ],
    },
    {
      id: "choices",
      title: "Your choices",
      body: [
        `Ask us to see, correct or delete what we hold about you: ${PRIVACY_EMAIL}. The creator of an event can delete it, and its photos and votes, at any time.`,
      ],
    },
    {
      id: "changes",
      title: "Changes",
      body: [
        "We'll date this page and note what changed.",
        "2026-11-27: Added \"Emails from us\" and Google under \"Who else handles it\". After an event, we may email the organizer once to ask how it went.",
        `2026-12-07: Organizers can now tell us how they heard about ${SITE_NAME}. It's optional, one answer per event, and it's deleted with the event.`,
        "2026-12-07: Said that Anthropic handles social media messages only for us.",
        "2026-12-14: Social media comments and messages, YouTube included, are kept up to 30 days.",
      ],
    },
  ],
};

export const es: PrivacyContent = {
  lang: "es",
  langName: "Español",
  path: "/es/privacidad/",
  title: "Política de privacidad",
  linkText: "Política de privacidad",
  description: `Qué guarda ${SITE_NAME} de quien organiza, quien cocina y los invitados, por cuánto tiempo y quién más lo maneja.`,
  updatedLabel: "Última actualización",
  updated: "2026-12-14",
  appHref: "/?lang=es",
  helpLink: "Ayuda y preguntas",
  helpHref: "/es/ayuda/#privacy",
  partOf: "Parte de",
  sections: [
    {
      id: "who",
      title: "Quiénes somos",
      body: [`${SITE_NAME} está a cargo de ${PARENT_SITE_NAME}. Preguntas o solicitudes: ${PRIVACY_EMAIL}.`],
    },
    {
      id: "what-we-keep",
      title: "Qué guardamos",
      body: [
        "Quien organiza: tu correo, tus concursos y una sesión de acceso.",
        "Quien coorganiza: el correo que agregó quien organiza, y la invitación que te enviamos.",
        "Quien cocina: el nombre, el platillo y la foto que escribe quien organiza.",
        "Cómo supiste de nosotros: si quien organiza decide decírnoslo después de anunciar a los ganadores, una respuesta por concurso (Facebook, Instagram, YouTube, Google, una amistad u otro). Se guarda con el concurso y se borra con él. Solo la usamos para ver qué formas de encontrarnos funcionan.",
        "Invitados: un identificador al azar en una cookie, guardado con tu voto. Sin nombres ni correos de invitados.",
        "Direcciones IP: solo de forma codificada (un hash con clave), para limitar los correos de acceso y los intentos de código. No se puede convertir de nuevo en la dirección sin una clave secreta que solo tiene la app.",
      ],
    },
    {
      id: "emails",
      title: "Correos que te enviamos",
      body: [
        `A quien organiza le enviamos sus enlaces para entrar, y a quien coorganiza, su invitación. Después de tu concurso, Gary, quien creó ${SITE_NAME}, puede escribirte una sola vez desde ${CONTACT_EMAIL} para preguntarte cómo te fue. Si le respondes que prefieres que no te escriba, no te volvemos a escribir. No te agregamos a ninguna lista de correo ni usamos tu correo para publicidad.`,
      ],
    },
    {
      id: "pro-events",
      title: "Concursos profesionales",
      body: [
        "En un concurso profesional, quien organiza también escribe el nombre de cada juez y el número de boleto de rifa de cada platillo. Las calificaciones y los comentarios de los jueces se guardan con el concurso.",
        "Quien organiza puede descargar los resultados, con los nombres, las calificaciones y los comentarios de los jueces, y puede dejar que quienes cocinaron lean los comentarios sobre su propio platillo (los comentarios, no quién los escribió). Los resultados públicos nunca muestran los nombres de los jueces. Todo se borra junto con el concurso.",
      ],
    },
    {
      id: "photos",
      title: "Fotos",
      body: ["Quitamos los datos de ubicación, hora y teléfono de cada foto antes de guardarla. Cualquiera que tenga el enlace del concurso puede verlas."],
    },
    {
      id: "social",
      title: "Nuestras cuentas en redes sociales",
      body: [
        "Cuando comentas o nos escribes en nuestras cuentas de Facebook, Instagram o YouTube, guardamos tu nombre de usuario, lo que escribiste y nuestra respuesta, para poder contestarte y revisar nuestras respuestas. Cindy, nuestra asistente de IA, escribe algunas respuestas y te dice que es una IA. Borramos nuestra copia en un plazo de 30 días. Esas plataformas guardan sus propias copias según sus propias políticas. Nunca vendemos estos mensajes ni los usamos para publicidad.",
      ],
    },
    {
      id: "how-long",
      title: "Por cuánto tiempo",
      body: [
        "Enlaces de acceso: 15 minutos. Sesiones: 30 días. Cookie del voto: un año. Direcciones IP codificadas: un día como máximo. Concursos, votos, fotos y respuestas sobre cómo supiste de nosotros: hasta que quien creó el concurso lo borre. Comentarios y mensajes en nuestras cuentas de redes sociales: hasta 30 días. Comentarios de YouTube: hasta 30 días.",
      ],
    },
    {
      id: "cookies",
      title: "Cookies",
      body: [
        "Dos, y las dos son necesarias para que la app funcione: una mantiene tu sesión abierta y otra recuerda tu voto. Tu elección de idioma se guarda en tu navegador (localStorage). No hay cookies de publicidad, así que no hay aviso de cookies.",
        "Contamos las visitas con Cloudflare Web Analytics, que no usa cookies ni crea un perfil tuyo. Si prefieres que no te contemos, bloquea static.cloudflareinsights.com en tu navegador o con un bloqueador de contenido; la app funciona igual.",
      ],
    },
    {
      id: "others",
      title: "Quién más lo maneja",
      body: [
        "Cloudflare (alojamiento, almacenamiento, verificación contra robots y conteo de visitas) y Resend (correo). Lo procesan por nosotros, no para sí mismos. No vendemos datos.",
        `Google maneja el correo que Gary envía y recibe desde ${CONTACT_EMAIL}, incluida tu respuesta si le escribes.`,
        "Anthropic hace funcionar la IA que lee los mensajes y comentarios de nuestras cuentas en redes sociales y escribe las respuestas de Cindy. Lo hace solo para nosotros, no para sus propios fines.",
        "También leemos las estadísticas de nuestras propias cuentas en redes sociales (Facebook, Instagram, YouTube y Pinterest) para ver cómo les va a nuestras publicaciones. Son datos sobre nuestras publicaciones y no incluyen nada sobre las personas que usan la app.",
      ],
    },
    {
      id: "choices",
      title: "Tus opciones",
      body: [
        `Pídenos ver, corregir o borrar lo que tenemos sobre ti: ${PRIVACY_EMAIL}. Quien creó un concurso puede borrarlo, junto con sus fotos y votos, cuando quiera.`,
      ],
    },
    {
      id: "changes",
      title: "Cambios",
      body: [
        "Pondremos fecha a esta página y anotaremos qué cambió.",
        "2026-11-27: Agregamos \"Correos que te enviamos\" y a Google en \"Quién más lo maneja\". Después de un concurso, podemos escribirle una sola vez a quien organizó para preguntarle cómo le fue.",
        `2026-12-07: Quien organiza ahora puede decirnos cómo supo de ${SITE_NAME}. Es opcional, una respuesta por concurso, y se borra con el concurso.`,
        "2026-12-07: Aclaramos que Anthropic trata los mensajes de redes sociales solo para nosotros.",
        "2026-12-14: Los comentarios y mensajes de redes sociales, incluidos los de YouTube, se guardan hasta 30 días.",
      ],
    },
  ],
};
