// メールを SES で送る部品と、文面。本文には書き込みの中身も会員の名前も入れない
import { SendEmailCommand, SESv2Client } from '@aws-sdk/client-sesv2';

let ses: SESv2Client | undefined;

const SEND_TIMEOUT_MS = 5000;

// 送り主（MAIL_FROM）が空＝ドメインがまだ無いあいだは、何も送らない
export async function sendMail(to: string, subject: string, text: string): Promise<'sent' | 'skipped'> {
  const from = process.env.MAIL_FROM;
  if (!from) return 'skipped';
  ses ??= new SESv2Client({});
  const command = new SendEmailCommand({
    FromEmailAddress: from,
    Destination: { ToAddresses: [to] },
    Content: {
      Simple: {
        Subject: { Data: subject, Charset: 'UTF-8' },
        Body: { Text: { Data: text, Charset: 'UTF-8' } },
      },
    },
  });
  // SES が返事をしないと、呼んだ側（通報など）まで時間切れで失敗するので、途中で打ち切る
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), SEND_TIMEOUT_MS);
  try {
    await ses.send(command, { abortSignal: abort.signal });
  } finally {
    clearTimeout(timer);
  }
  return 'sent';
}

export function weeklyMailText(gradYear: number, count: number, url: string): { subject: string; text: string } {
  return {
    subject: `【経営工学 同窓会】${gradYear}年卒の掲示板に新しい書き込みが${count}件あります`,
    text: [
      `${gradYear}年卒の掲示板に新しい書き込みが${count}件あります。`,
      url,
      '',
      'このメールを止めるには、アプリの「自分の情報」で「掲示板の新しい書き込みをメールで受け取る」のチェックを外してください。',
    ].join('\n'),
  };
}
