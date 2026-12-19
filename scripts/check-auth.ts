// 裏側の権限が設計どおりかを、実際の裏側（sandbox）に対して確かめる。
//   ゲストは読めるが書けない／自分で新規登録できない／admins は書ける・直せる・消せる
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

  // 3. 自分で新規登録できない
  const email = `check-auth-${Date.now()}@example.com`;
  const password = `Aa1!${randomBytes(12).toString('base64url')}`;
  try {
    await signUp({ username: email, password });
    record('自分で新規登録できない', false, '登録できてしまった');
    aws(['cognito-idp', 'admin-delete-user', '--user-pool-id', poolId, '--username', email]);
  } catch (e) {
    record('自分で新規登録できない', true, (e as Error).name);
  }

  // 4. admins は書ける・直せる・消せる（試験ユーザーを作って最後に消す）
  aws(['cognito-idp', 'admin-create-user', '--user-pool-id', poolId, '--username', email, '--message-action', 'SUPPRESS']);
  try {
    aws(['cognito-idp', 'admin-set-user-password', '--user-pool-id', poolId, '--username', email, '--password', password, '--permanent']);
    aws(['cognito-idp', 'admin-add-user-to-group', '--user-pool-id', poolId, '--username', email, '--group-name', 'admins']);
    await signIn({ username: email, password });
    const c = await client.models.Notice.create(
      { title: '権限確認（消してよい）', body: 'admins の書き込み確認', publishedAt: new Date().toISOString() },
      { authMode: 'userPool' },
    );
    const id = c.data?.id;
    const u = id
      ? await client.models.Notice.update({ id, title: '権限確認（更新）' }, { authMode: 'userPool' })
      : null;
    const d = id ? await client.models.Notice.delete({ id }, { authMode: 'userPool' }) : null;
    const ok = Boolean(id) && !c.errors?.length && !u?.errors?.length && !d?.errors?.length;
    record('admins は作る・直す・消すができる', ok, c.errors?.[0]?.message ?? u?.errors?.[0]?.message ?? d?.errors?.[0]?.message);
    await signOut();
  } finally {
    aws(['cognito-idp', 'admin-delete-user', '--user-pool-id', poolId, '--username', email]);
  }

  const failed = results.filter((r) => !r.ok).length;
  console.log(failed === 0 ? 'すべて期待どおりでした' : `${failed} 件が期待と違いました`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error('確認の途中で止まりました：', (e as Error).message);
  process.exit(1);
});
