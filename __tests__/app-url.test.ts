import { resolveAppUrl } from '../amplify/app-url';

it('APP_URL があればそれを使う', () => {
  expect(resolveAppUrl({ APP_URL: 'https://app.example.com', AWS_BRANCH: 'main', AWS_APP_ID: 'abc' })).toBe(
    'https://app.example.com',
  );
});

it('APP_URL が無ければ、Amplify Hosting のブランチの URL にする', () => {
  expect(resolveAppUrl({ AWS_BRANCH: 'main', AWS_APP_ID: 'abc' })).toBe('https://main.abc.amplifyapp.com');
});

it.each([{}, { APP_URL: '' }, { AWS_BRANCH: 'main' }])('アドレスが決められなければ、作る前に止める（%o）', (env) => {
  expect(() => resolveAppUrl(env)).toThrow('MAIL_DOMAIN を入れるときは APP_URL も入れてください');
});
