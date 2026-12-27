// メールに書くアプリのアドレス。Amplify Hosting では、公開するブランチの URL になる。
// 決められないまま作ると、メールのリンクが開けないので、作る前に止める
export function resolveAppUrl(env: Record<string, string | undefined>): string {
  const { APP_URL, AWS_BRANCH, AWS_APP_ID } = env;
  const url = APP_URL || (AWS_BRANCH && AWS_APP_ID ? `https://${AWS_BRANCH}.${AWS_APP_ID}.amplifyapp.com` : '');
  if (!url) throw new Error('MAIL_DOMAIN を入れるときは APP_URL も入れてください');
  return url;
}
