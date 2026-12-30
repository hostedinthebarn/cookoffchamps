import { SITE_NAME } from "../site";
import { LANDING_REF } from "../shared/refs";
// The sales landing page (SW-41), at /welcome/ and /es/bienvenido/. The login screen at / stays clean
// (Gary, 2026-10-27); this is where marketing traffic goes, and it links into the app.
// Words live here, apart from the template (render.ts). The headline, lede and cost line are the
// MKT-82 copy Gary approved on 2026-11-16. No event counts, prices or testimonials until each is
// confirmed from source (Gary, 2026-12-19). The Spanish is a draft that needs a native-speaker read.

export interface Step {
  title: string;
  body: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface LandingContent {
  lang: string;
  langName: string;
  /** Where the page is published, e.g. "/welcome/". */
  path: string;
  title: string;
  description: string;
  /** The heading of the page. */
  headline: string;
  lede: string;
  costLine: string;
  /** The call to action, and where it goes (the app's login form). */
  startText: string;
  startHref: string;
  /** The secondary action: the code box on the home page. */
  voteText: string;
  voteHref: string;
  /** Where the app is, for the masthead. */
  appHref: string;
  stepsTitle: string;
  steps: Step[];
  whoTitle: string;
  who: { title: string; body: string }[];
  /** The line about judged events: no prices until the paid plan exists (SW-26). */
  paidLine: string;
  faqTitle: string;
  faqs: Faq[];
  closingTitle: string;
  closingBody: string;
  /** Where the explainer video (BLOG-30) is, an R2 URL. Null until the file exists: then no slot is drawn. */
  video: { src: string; poster?: string; title: string } | null;
  helpLink: string;
  helpHref: string;
  privacyLink: string;
  privacyHref: string;
  printablesLink: string;
  printablesHref: string;
  partOf: string;
  /** schema.org applicationCategory. */
  category: string;
  /** The share image (built by scripts/build-og.mjs), beside the page. */
  ogImage: string;
  /** The share image's one-sentence line under the headline. */
  ogTagline: string;
  /** The share image's last line, after the product name. */
  ogFoot: string;
}

export const en: LandingContent = {
  lang: "en",
  langName: "English",
  path: "/welcome/",
  title: "Run your cookoff with voting on your guests' phones",
  description:
    `${SITE_NAME}: guests scan a QR code and vote for their favorite dish, with no app and no account. Blind voting, winners revealed 3rd to 1st. Free for family and backyard cookoffs.`,
  headline: "Run your cookoff with voting on your guests' phones",
  lede: `${SITE_NAME} counts the votes, so you have no paper ballots to tally. Pie, chili, cookie or BBQ: guests scan a QR code and pick their favorite dish. They need no app and no account. Voting is blind, so people vote for the food, and you reveal the winners when you're ready.`,
  costLine: "Backyard and family cookoffs are free, with no limit on events. Judged events with scored categories will be a paid option. They aren't open yet.",
  startText: "Start a free cookoff",
  startHref: `/?ref=${LANDING_REF}#login`,
  voteText: "Try voting with a code",
  voteHref: "/",
  appHref: "/",
  stepsTitle: "How a cookoff runs",
  steps: [
    { title: "Set it up", body: "Name your event and add each entry. Each entry can have a photo." },
    { title: "Print the QR poster", body: "Put it on the table. Guests scan it with their phone camera, or type the short code printed under it." },
    { title: "Guests vote blind", body: "Each phone gets one vote. Guests can't see the totals while voting is open. You can peek whenever you like." },
    { title: "Reveal the winners", body: "When you're ready, the results appear third place first, then second, then the winner." },
  ],
  whoTitle: "Who it's for",
  who: [
    { title: "Families and friends", body: "A cookie swap, a Thanksgiving pie contest or a backyard BBQ. Free, with no limit on events." },
    { title: "Churches and schools", body: "A fellowship chili supper or a class bake-off, with nothing for guests to install or sign up for." },
    { title: "Offices and clubs", body: "A potluck contest where everyone judges the dish without knowing whose it is." },
  ],
  paidLine: "Need judges and scored categories, such as for a chili cookoff? Judged events will be a paid option. They aren't open yet, and pricing will be published here when they are.",
  faqTitle: "Questions",
  faqs: [
    { q: "Do my guests need an app or an account?", a: "No. They scan the QR code, or type the short code, and vote in their phone's browser." },
    { q: "Is voting really blind?", a: "Yes. Guests see the entry number, the dish name and its photo if it has one, never the cook. They can't see the totals until you reveal them." },
    { q: "What does it cost?", a: "Family and backyard cookoffs are free, with no limit on events. Judged events with scored categories will be a paid option. They aren't open yet." },
    { q: "What do I need to run one?", a: "Just an email address. We send you a sign-in link each time, so there's nothing to remember or reset. Your guests don't need anything." },
    { q: "Does it work in Spanish?", a: "Yes. The whole app and this page are available in English and Spanish." },
  ],
  closingTitle: "Ready to run yours?",
  closingBody: "Free for family cookoffs, with no limit on events.",
  video: null,
  helpLink: "Help and questions",
  helpHref: "/help/",
  privacyLink: "Privacy",
  privacyHref: "/privacy/",
  printablesLink: "Free printables",
  printablesHref: "/printables/",
  partOf: "Part of",
  category: "LifestyleApplication",
  ogImage: "/welcome/og.png",
  ogTagline: "Guests scan a QR code and vote blind, and you reveal the winners 3rd to 1st.",
  ogFoot: "free for family cookoffs",
};

export const es: LandingContent = {
  lang: "es",
  langName: "Español",
  path: "/es/bienvenido/",
  title: "Organiza tu concurso con votación por teléfono",
  description:
    `${SITE_NAME}: tus invitados escanean un código QR y votan por su platillo favorito, sin app y sin cuenta. Votación a ciegas, ganadores del 3.º al 1.er lugar. Gratis para concursos familiares y de patio.`,
  headline: "Organiza tu concurso con votación desde los teléfonos de tus invitados",
  lede: `${SITE_NAME} cuenta los votos, así que no tienes que contar boletas de papel. Pay, chili, galletas o barbacoa: tus invitados escanean un código QR y eligen su platillo favorito. No necesitan app ni cuenta. La votación es a ciegas, así que votan por la comida, y tú anuncias a los ganadores cuando quieras.`,
  costLine: "Los concursos familiares y de patio son gratis, sin límite de eventos. Los eventos con jueces y categorías calificadas serán una opción de pago. Todavía no están disponibles.",
  startText: "Organizar un concurso gratis",
  startHref: `/?ref=${LANDING_REF}&lang=es#login`,
  voteText: "Probar la votación con un código",
  voteHref: "/?lang=es",
  appHref: "/?lang=es",
  stepsTitle: "Cómo funciona un concurso",
  steps: [
    { title: "Prepáralo", body: "Ponle nombre al evento y agrega cada platillo. Cada platillo puede llevar una foto." },
    { title: "Imprime el cartel con el QR", body: "Ponlo en la mesa. Tus invitados lo escanean con la cámara del teléfono, o escriben el código corto impreso debajo." },
    { title: "Los invitados votan a ciegas", body: "Cada teléfono tiene un voto. Tus invitados no ven los totales mientras la votación está abierta. Tú puedes echar un vistazo cuando quieras." },
    { title: "Anuncia a los ganadores", body: "Cuando quieras, los resultados aparecen empezando por el tercer lugar, luego el segundo y al final el ganador." },
  ],
  whoTitle: "Para quién es",
  who: [
    { title: "Familias y amistades", body: "Un intercambio de galletas, un concurso de pays de Acción de Gracias o una barbacoa de patio. Gratis, sin límite de eventos." },
    { title: "Iglesias y escuelas", body: "Una cena de chili de la comunidad o un concurso de repostería del salón, sin nada que instalar ni registrar." },
    { title: "Oficinas y clubes", body: "Un concurso de comida compartida donde todos califican el platillo sin saber de quién es." },
  ],
  paidLine: "¿Necesitas jueces y categorías calificadas, por ejemplo para un concurso de chili? Los eventos con jueces serán una opción de pago. Todavía no están disponibles, y los precios se publicarán aquí cuando lo estén.",
  faqTitle: "Preguntas",
  faqs: [
    { q: "¿Mis invitados necesitan una app o una cuenta?", a: "No. Escanean el código QR, o escriben el código corto, y votan desde el navegador del teléfono." },
    { q: "¿La votación es realmente a ciegas?", a: "Sí. Tus invitados ven el número del platillo, su nombre y su foto si la tiene, nunca quién lo cocinó. No ven los totales hasta que tú anuncies a los ganadores." },
    { q: "¿Cuánto cuesta?", a: "Los concursos familiares y de patio son gratis, sin límite de eventos. Los eventos con jueces y categorías calificadas serán una opción de pago. Todavía no están disponibles." },
    { q: "¿Qué necesito para organizar uno?", a: "Solo un correo electrónico. Te enviamos un enlace para iniciar sesión cada vez, así que no hay nada que recordar ni restablecer. Tus invitados no necesitan nada." },
    { q: "¿Funciona en español?", a: "Sí. Toda la app y esta página están en inglés y en español." },
  ],
  closingTitle: "¿Listo para organizar el tuyo?",
  closingBody: "Gratis para concursos familiares, sin límite de eventos.",
  video: null,
  helpLink: "Ayuda y preguntas",
  helpHref: "/es/ayuda/",
  privacyLink: "Privacidad",
  privacyHref: "/es/privacidad/",
  printablesLink: "Imprimibles gratis",
  printablesHref: "/es/imprimibles/",
  partOf: "Parte de",
  category: "LifestyleApplication",
  ogImage: "/es/bienvenido/og.png",
  ogTagline: "Tus invitados escanean un código QR y votan a ciegas, y tú anuncias a los ganadores del 3.º al 1.er lugar.",
  ogFoot: "gratis para concursos familiares",
};
