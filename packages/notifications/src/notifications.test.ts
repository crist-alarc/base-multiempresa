import { describe, expect, it } from 'vitest';
import { buildEmail, ConsoleEmailSender } from './index';

describe('emails', () => {
  it('se traducen al idioma del destinatario', async () => {
    const email = buildEmail({
      to: 'a@b.cl',
      locale: 'en-US',
      subject: 'auth.welcome',
      paragraphs: ['app.tagline'],
      values: { name: '<Ana>' },
    });
    expect(email.subject).toBe('Hi, <Ana>');
    expect(email.html).toContain('A foundation');
    const sender = new ConsoleEmailSender();
    await sender.send(email);
    expect(sender.sent).toHaveLength(1);
  });
});
