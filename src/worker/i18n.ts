import { SITE_NAME } from "../site";
// The organizer's emails in English or Spanish (SW-27). There are no accounts to
// hold a setting, so the app sends the language it's showing with each request
// that sends an email: a login link comes in the language it was asked for in,
// and an invite in the inviter's.

export type Lang = "en" | "es";

/** The language a request asked for; English unless it says Spanish. */
export function langOf(value: unknown): Lang {
  return value === "es" ? "es" : "en";
}

export interface LoginEmailText {
  lang: Lang;
  subject: string;
  intro: string;
  /** The line with the 6-digit code; an invite has none, because nobody is waiting at a login form for it. */
  code?: (code: string) => string;
  footer: string;
}

export interface Invite {
  by: string;
  eventName: string;
}

const TEXT = {
  en: {
    subject: `Your ${SITE_NAME} login link`,
    intro: `Here's your link to log in to ${SITE_NAME}.`,
    inviteSubject: (i: Invite) => `You're helping run ${i.eventName}`,
    inviteIntro: (i: Invite) =>
      `${i.by} has made you a co-organizer of "${i.eventName}" on ${SITE_NAME}. This link logs you in and opens the event.`,
    code: (code: string) => `Or type this code where you asked to log in: ${code}`,
    footer: "Either one works once and expires in 15 minutes. If you didn't ask for it, ignore this email.",
    inviteFooter: "The link works once and expires in 15 minutes. If you didn't expect it, ignore this email.",
  },
  es: {
    subject: `Tu enlace para entrar a ${SITE_NAME}`,
    intro: `Aquí está tu enlace para entrar a ${SITE_NAME}.`,
    inviteSubject: (i: Invite) => `Te invitaron a organizar ${i.eventName}`,
    inviteIntro: (i: Invite) =>
      `${i.by} te agregó al equipo organizador de "${i.eventName}" en ${SITE_NAME}. Este enlace te da acceso y abre el concurso.`,
    code: (code: string) => `O escribe este código donde pediste entrar: ${code}`,
    footer: "Cualquiera de los dos funciona una sola vez y vence en 15 minutos. Si no lo pediste, ignora este correo.",
    inviteFooter: "El enlace funciona una sola vez y vence en 15 minutos. Si no esperabas este correo, ignóralo.",
  },
};

/** The login email's words; with `invite`, the co-organizer invitation instead. */
export function loginEmail(lang: Lang, invite?: Invite): LoginEmailText {
  const t = TEXT[lang];
  return invite
    ? { lang, subject: t.inviteSubject(invite), intro: t.inviteIntro(invite), footer: t.inviteFooter }
    : { lang, subject: t.subject, intro: t.intro, code: t.code, footer: t.footer };
}

/** The page an emailed link opens, for the moment before it signs in. */
const SIGN_IN_PAGE: Record<Lang, { title: string; button: string }> = {
  en: { title: `Log in to ${SITE_NAME}`, button: "Log in" },
  es: { title: `Entrar a ${SITE_NAME}`, button: "Entrar" },
};

export const signInPage = (lang: Lang) => SIGN_IN_PAGE[lang];

/** The organizer's results export (SW-25): its column headings. */
export const EXPORT_HEADINGS: Record<Lang, { fixed: string[]; judgeScore: string; comment: string }> = {
  en: {
    fixed: ["Category", "Ticket", "Cook", "Dish", "Place", "Final score", "Judges counted", "People's Choice votes", "Judge"],
    judgeScore: "Judge's score",
    comment: "Comment",
  },
  es: {
    fixed: ["Categoría", "Boleto", "Cocinero", "Platillo", "Lugar", "Calificación final", "Jueces contados", "Votos del público", "Juez"],
    judgeScore: "Calificación del juez",
    comment: "Comentario",
  },
};
