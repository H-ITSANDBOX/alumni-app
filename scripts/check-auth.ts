// 裏側の権限が設計どおりかを、実際の裏側（sandbox）に対して確かめる。
//   ゲストは読めるが書けない／自分で新規登録できない／admins でない会員は書けない／
//   admins はログインしたまま読めて、書ける・直せる・消せる
// 使い方（会長か確認役が実行）：
//   $env:AWS_PROFILE='alumni-sb-admin'; npx tsx scripts/check-auth.ts
// 試験用のユーザーとお知らせは最後に必ず消す。パスワードは画面にもログにも出さない。
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Amplify } from 'aws-amplify';
import { signIn, signOut, signUp } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../amplify/data/resource';
import { getNotice, listNotices } from '../src/notices';

const outputs = JSON.parse(readFileSync(new URL('../amplify_outputs.json', import.meta.url), 'utf8'));
Amplify.configure(outputs);
const client = generateClient<Schema>();
const poolId: string = outputs.auth.user_pool_id;
const region: string = outputs.auth.aws_region;

function aws(args: string[]) {
  execFileSync('aws', [...args, '--region', region], { stdio: ['ignore', 'ignore', 'pipe'] });
}

const results: { name: string; ok: boolean; detail?: string }[] = [];
function record(name: string, ok: boolean, detail?: string) {
  results.push({ name, ok, detail });
  console.log(`${ok ? '期待どおり' : '期待と違う'}：${name}${detail ? `（${detail}）` : ''}`);
}

async function main() {
  // 1. ゲストは読める
  const list = await client.models.Notice.list();
  record('ゲストはお知らせを読める', !list.errors?.length, list.errors?.[0]?.message);

  // 2. ゲストは書けない
  const created = await client.models.Notice.create({
    title: '権限確認（消してよい）',
    body: 'ゲストが書けてしまった場合だけ残る',
    publishedAt: new Date().toISOString(),
  });
  record('ゲストはお知らせを作れない', Boolean(created.errors?.length) && !created.data);
  if (created.data) {
    console.log(`  ※ゲストが作れてしまったお知らせ id=${created.data.id}。管理画面から消してください`);
  }

  // 3. 自分で新規登録できない（「登録は管理者だけ」の拒否で止まること。通信の失敗などは合格にしない）
  const email = `check-auth-${Date.now()}@example.com`;
  const memberEmail = `check-auth-member-${Date.now()}@example.com`;
  const password = `Aa1!${randomBytes(12).toString('base64url')}`;
  try {
    await signUp({ username: email, password });
    record('自分で新規登録できない', false, '登録できてしまった');
    aws(['cognito-idp', 'admin-delete-user', '--user-pool-id', poolId, '--username', email]);
  } catch (e) {
    const name = (e as Error).name;
    record('自分で新規登録できない', name === 'NotAuthorizedException', name);
  }

  // 4〜7. 試験ユーザー（admins と、admins でない会員）を作って確かめ、最後に必ず消す
  const users = [email, memberEmail];
  try {
    for (const u of users) {
      aws(['cognito-idp', 'admin-create-user', '--user-pool-id', poolId, '--username', u, '--message-action', 'SUPPRESS']);
      aws(['cognito-idp', 'admin-set-user-password', '--user-pool-id', poolId, '--username', u, '--password', password, '--permanent']);
    }
    aws(['cognito-idp', 'admin-add-user-to-group', '--user-pool-id', poolId, '--username', email, '--group-name', 'admins']);

    // 4. admins は作れて、ログインしたまま（画面と同じ関数で）一覧と詳細を読める
    await signIn({ username: email, password });
    const c = await client.models.Notice.create(
      { title: '権限確認（消してよい）', body: 'admins の書き込み確認', publishedAt: new Date().toISOString() },
      { authMode: 'userPool' },
    );
    const id = c.data?.id;
    record('admins はお知らせを作れる', Boolean(id) && !c.errors?.length, c.errors?.[0]?.message);
    try {
      const l = await listNotices();
      const g = id ? await getNotice(id) : null;
      record('ログインした admins は一覧と詳細を読める', l.some((n) => n.id === id) && Boolean(g));
    } catch (e) {
      record('ログインした admins は一覧と詳細を読める', false, (e as Error).message);
    }
    await signOut();

    // 5. ゲストは直せない・消せない
    if (id) {
      const gu = await client.models.Notice.update({ id, title: 'ゲストが直した' });
      record('ゲストはお知らせを直せない', Boolean(gu.errors?.length) && !gu.data);
      const gd = await client.models.Notice.delete({ id });
      record('ゲストはお知らせを消せない', Boolean(gd.errors?.length) && !gd.data);
    }

    // 6. admins でない会員は書けない
    await signIn({ username: memberEmail, password });
    const mc = await client.models.Notice.create(
      { title: '権限確認（消してよい）', body: '会員が書けてしまった場合だけ残る', publishedAt: new Date().toISOString() },
      { authMode: 'userPool' },
    );
    record('admins でない会員はお知らせを作れない', Boolean(mc.errors?.length) && !mc.data);
    if (mc.data) console.log(`  ※会員が作れてしまったお知らせ id=${mc.data.id}。管理画面から消してください`);
    await signOut();

    // 7. admins は直せる・消せる（試験用のお知らせを片付ける）
    await signIn({ username: email, password });
    const u = id ? await client.models.Notice.update({ id, title: '権限確認（更新）' }, { authMode: 'userPool' }) : null;
    const d = id ? await client.models.Notice.delete({ id }, { authMode: 'userPool' }) : null;
    record(
      'admins は直す・消すができる',
      Boolean(id) && !u?.errors?.length && !d?.errors?.length,
      u?.errors?.[0]?.message ?? d?.errors?.[0]?.message,
    );
    await signOut();
  } finally {
    for (const u of users) {
      try {
        aws(['cognito-idp', 'admin-delete-user', '--user-pool-id', poolId, '--username', u]);
      } catch {
        // 作る前に止まった場合は消すものがない
      }
    }
  }

  const failed = results.filter((r) => !r.ok).length;
  console.log(failed === 0 ? 'すべて期待どおりでした' : `${failed} 件が期待と違いました`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error('確認の途中で止まりました：', (e as Error).message);
  process.exit(1);
});
