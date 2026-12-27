import { weeklyRecipients } from '../shared/board-logic';
import { createDataClient, listAllBoardPosts, listAllMembers } from '../shared/data-client';
import { sendMail, weeklyMailText } from '../shared/mail';

const dataClient = createDataClient();

const WEEK = 7 * 24 * 60 * 60 * 1000;

// 週1回、過去7日に新しい書き込みがあった卒業年の会員に知らせる。宛先や本文はログに出さない
export const handler = async (): Promise<void> => {
  // 送り主が決まるまでは、会員の情報も読まない
  if (!process.env.MAIL_FROM) return;

  const client = await dataClient;
  const since = new Date(Date.now() - WEEK).toISOString();
  const members = await listAllMembers(client);
  const years = [...new Set(members.filter((m) => m.status === 'approved').map((m) => m.gradYear))];
  const posts = (await Promise.all(years.map((year) => listAllBoardPosts(client, year, since)))).flat();
  const url = `${process.env.APP_URL ?? ''}/board`;

  // 途中で失敗して全体をやり直すと同じ人に2通届くので、1人ずつ失敗を受け止める
  let sent = 0;
  let failed = 0;
  for (const { email, gradYear, count } of weeklyRecipients(members, posts, since)) {
    const { subject, text } = weeklyMailText(gradYear, count, url);
    try {
      await sendMail(email, subject, text);
      sent += 1;
    } catch (e) {
      failed += 1;
      // エラーの文には宛先が入ることがあるので、種類だけ出す
      console.error('週1回のメールを送れませんでした', e instanceof Error ? e.name : '不明');
    }
  }
  console.log(`週1回のメール：送った ${sent}件、送れなかった ${failed}件`);
};
