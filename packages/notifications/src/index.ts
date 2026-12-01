/**
 * Envío de emails detrás de una interfaz propia (directrices, sección 4.3): cambiar de proveedor
 * (Resend → Amazon SES) no toca el resto de la app. Los textos salen de @app/i18n en el idioma del
 * destinatario (su preferencia o, si no tiene, el de la empresa).
 */
import { createTranslator, type MessageKey, type TranslationValues } from '@app/i18n';

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface EmailSender {
  send(message: EmailMessage): Promise<{ id: string }>;
}

/** Desarrollo y tests: muestra el email en la consola y lo guarda en memoria. */
export class ConsoleEmailSender implements EmailSender {
  readonly sent: EmailMessage[] = [];
  async send(message: EmailMessage) {
    this.sent.push(message);
    console.info(`[email] para ${message.to}: ${message.subject}`);
    return { id: `console-${this.sent.length}` };
  }
}

/** Resend por HTTP (sin SDK, para poder reemplazarlo sin dependencias). */
export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(message: EmailMessage) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: this.from, ...message }),
    });
    if (!response.ok) throw new Error(`Resend respondió ${response.status}`);
    const data = (await response.json()) as { id: string };
    return { id: data.id };
  }
}

export function emailSenderFromEnv(env: Record<string, string | undefined> = process.env): EmailSender {
  if (env.RESEND_API_KEY && env.EMAIL_FROM) return new ResendEmailSender(env.RESEND_API_KEY, env.EMAIL_FROM);
  return new ConsoleEmailSender();
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Arma un email simple traducido: asunto y párrafos por clave. */
export function buildEmail(input: {
  to: string;
  locale: string;
  subject: MessageKey;
  paragraphs: MessageKey[];
  values?: TranslationValues;
}): EmailMessage {
  const t = createTranslator(input.locale);
  const lines = input.paragraphs.map((key) => t(key, input.values));
  return {
    to: input.to,
    subject: t(input.subject, input.values),
    text: lines.join('\n\n'),
    html: lines.map((l) => `<p>${escapeHtml(l)}</p>`).join(''),
  };
}
