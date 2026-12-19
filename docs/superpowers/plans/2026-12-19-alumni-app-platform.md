# 同窓会アプリ 開発環境（第0段階） 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** コードを書かない同窓生が AI と一緒に機能を作って試せる AWS・GitHub の環境と、最初に公開する Web アプリの土台を作る。

**Architecture:** 同窓会の Organizations（管理アカウント `555111848813`）の下に `alumni-prod`（本番）と `alumni-sandbox`（参加者の試し場所）を作る。アプリは Expo（Web 出力）＋ Amplify Gen 2 の1リポジトリ `hosei-ise-alumni/alumni-app`。本番は Amplify Hosting が `main` から自動で組み立て、参加者は `alumni-sandbox` で各自の `npx ampx sandbox --identifier <名前>` を使う。

**Tech Stack:** Node.js 22、TypeScript、Expo SDK（最新の安定版）＋ expo-router、aws-amplify v6、@aws-amplify/backend（Gen 2）、aws-cdk-lib、Jest（jest-expo）＋ @testing-library/react-native、AWS CLI v2（SSO）、GitHub CLI `gh`。

**Spec:** `docs/superpowers/specs/2026-12-19-alumni-app-platform-design.md`

## Global Constraints

- リソースは ap-northeast-1（例外：Identity Center は us-east-1 の既存インスタンス `ssoins-7223efc83d1cf9cb`、Budgets などリージョンに属さないもの）。
- すべてのリソースに `Project=alumni-hub`、`ManagedBy=claude-code`。参加者の sandbox には加えて `Owner=<SSO ユーザー名>`。
- 管理アカウント `555111848813` にこのプロジェクトのリソースを置かない。`itsandbox-*` には触らない。
- IAM ユーザー・アクセスキーを作らない。入り方は SSO（入口 `https://d-90663cfc8b.awsapps.com/start`）のみ。
- 秘密情報をコード・リポジトリ（公開）・ログに書かない。
- UI ラベル・文書・Claude Code の応答はすべて日本語。参加者向けの文書は専門用語に一言の説明を添える。
- AWS のアカウント作成・IAM（許可セット・割り当て）・削除に当たる操作は、実行直前に対象と影響を会長に示して確認を取る。
- 予算：`alumni-prod` 月20ドル、`alumni-sandbox` 月30ドル。80%・100%で会長にメール。
- 使われていない sandbox の知らせは14日。自動では消さない。

## Review Focus

1. ログインしていない人（ゲスト）がお知らせを作る・直す・消す → 拒否される（Task 4 の権限確認スクリプト）。
2. 誰かが管理画面から勝手に新規登録しようとする → 登録できない。登録できても `admins` グループ外なので書けない（Task 3 の CDK 上書き、Task 4 の確認）。
3. お知らせが0件 → 一覧に「まだお知らせはありません」と出て、エラーにならない（Task 5 のテスト）。
4. 長い日本語・改行を含むお知らせ本文 → 改行が保たれ、画面からはみ出さない（Task 5 のテスト）。
5. 2人の参加者が同じ identifier で sandbox を作る → 起きないよう、identifier は SSO ユーザー名と決め、手順書と CLAUDE.md に明記する（Task 7）。

## ファイル構成（リポジトリ `C:\Users\hozak\Desktop\AlumniHub`）

```text
amplify/
  backend.ts            タグ付け、Cognito の自己登録を止める上書き
  auth/resource.ts      メールでログイン、グループ admins
  data/resource.ts      Notice モデルと権限
app/                    expo-router の画面
  _layout.tsx           共通の枠（見出し・メニュー）
  index.tsx             トップ
  notices/index.tsx     お知らせ一覧
  notices/[id].tsx      お知らせ詳細
  join.tsx              一緒に作りませんか
  admin/index.tsx       管理画面（ログイン＋お知らせの一覧・作成・編集・削除）
src/
  amplify.ts            Amplify の設定読み込み（amplify_outputs.json）
  notices.ts            お知らせの取得・保存の関数（画面から使う唯一の窓口）
  site.ts               同窓会名・SNS の URL などの定数
__tests__/              画面と関数のテスト
scripts/check-auth.ts   ゲストが書けないことを実際の裏側で確かめる
infra/sandbox-watch/    使われていない sandbox を知らせる小さな CDK アプリ
infra/accounts.md       アカウント・許可セット・予算を作ったコマンドの記録
amplify.yml             Amplify Hosting の組み立て手順
CLAUDE.md               参加者の Claude Code への指示書
docs/参加の手順.md
docs/運用の手順.md
```

---

### Task 1: AWS アカウント2つと入り方

**Files:**
- Create: `infra/accounts.md`（実行したコマンドと結果の ID を記録。秘密情報は書かない）
- Modify: `C:\Users\hozak\.aws\config`（profile 追加。変更前にバックアップ）

**Interfaces:**
- Produces: profile `alumni-prod-admin`（AlumniAdmin）、`alumni-prod-dev`（AlumniDev）、`alumni-sb-admin`（AlumniAdmin）、`alumni-sb-member`（AlumniMember）。すべて `sso_session = alumni`、`region = ap-northeast-1`。アカウント ID は `infra/accounts.md` に記録し、以降のタスクはそこを見る。

- [ ] **Step 1:** 会長に2つのメールアドレス（`alumni-prod` 用、`alumni-sandbox` 用）を確認する。
- [ ] **Step 2:** 既存の予算アラート4つ（`ITSANDBOX-Organization-Budget` ほか）の通知先を `aws budgets describe-notifications-for-budget` と `describe-subscribers-for-notification`（ThresholdType を省略せず渡す）で調べ、会長以外に届くものがあれば会長に報告する。
- [ ] **Step 3:** 作るもの（アカウント2つ・許可セット1つ・割り当て6つ）を会長に示して確認を取ってから、`aws organizations create-account --account-name alumni-prod --email <…> --tags Key=Project,Value=alumni-hub Key=ManagedBy,Value=claude-code --profile alumni-admin` を実行する。`alumni-sandbox` も同様。`describe-create-account-status` で `SUCCEEDED` を確認する。
- [ ] **Step 4:** 許可セット `AlumniMember`（`AmplifyBackendDeployFullAccess` ＋ `ReadOnlyAccess`、`PT8H`、同じタグ）を us-east-1 に作る。
- [ ] **Step 5:** 割り当てを作る：`kaicho` に `alumni-prod` の AlumniAdmin・AlumniDev、`alumni-sandbox` の AlumniAdmin・AlumniMember。`list-account-assignments` で4件を確認する。
- [ ] **Step 6:** `config` に4つの profile を追記し、`aws sso login --profile alumni-sb-admin` のあと、各 profile で `aws sts get-caller-identity` を実行する。
  Expected: 4つとも `assumed-role/AWSReservedSSO_<許可セット名>_…/kaicho` で、アカウント ID が正しい。
- [ ] **Step 7:** 両アカウントで `npx aws-cdk@latest bootstrap aws://<ID>/ap-northeast-1 --profile alumni-<prod|sb>-admin --tags Project=alumni-hub --tags ManagedBy=claude-code` を実行する。
  Expected: `Environment aws://<ID>/ap-northeast-1 bootstrapped.`
- [ ] **Step 8:** 予算を作る：`alumni-prod` 20ドル、`alumni-sandbox` 30ドル。各アカウントの admin profile で `aws budgets create-budget`、通知は ACTUAL 80%・100%、宛先は会長のメール。`describe-budgets` で確認する。
- [ ] **Step 9:** 管理アカウントで、コスト配分タグ `Owner` と `Project` を有効にする（`aws ce update-cost-allocation-tags-status --profile alumni-admin`）。タグが一度も使われていないと有効にできないため、失敗したら Task 3 のあとにもう一度行う、と `infra/accounts.md` に書く。
- [ ] **Step 10:** `infra/accounts.md` に記録し、コミットする。

```powershell
git add infra/accounts.md
git commit -m "AWS：alumni-prod と alumni-sandbox を作り、SSO・CDK の準備・予算を設定"
```

### Task 2: アプリの土台（Expo ＋ Amplify Gen 2）とテストの仕組み

**Files:**
- Create: `package.json`、`tsconfig.json`、`app.json`、`app/_layout.tsx`、`app/index.tsx`、`src/site.ts`、`__tests__/index.test.tsx`、`jest.config.js`
- Create: `amplify/backend.ts`、`amplify/auth/resource.ts`、`amplify/data/resource.ts`（Task 3 で中身を足す。ここでは `npm create amplify@latest` の初期形）

**Interfaces:**
- Produces: `src/site.ts` の `export const SITE = { name: string; tagline: string; facebookUrl: string; instagramUrl: string | null }`。`name` は「法政大学理工学部経営システム工学科&法政大学工学部経営工学科同窓会」、`facebookUrl` は `https://www.facebook.com/HoseiISadmin`、`instagramUrl` は会長から聞くまで `null`（`null` のときリンクを出さない）。
- Produces: `npm test`（Jest）、`npm run web`（`expo start --web`）、`npm run build:web`（`expo export -p web`、出力は `dist/`）。

- [ ] **Step 1:** `npx create-expo-app@latest . --template tabs` は使わず、`--template blank-typescript` で作り、expo-router を入れる。`npm create amplify@latest -- --yes` で `amplify/` を足す。
- [ ] **Step 2: 失敗するテストを書く** `__tests__/index.test.tsx`

```tsx
it('トップに同窓会名と Facebook へのリンクが出る', () => {
  render(<Home />);
  expect(screen.getByText(SITE.name)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Facebook' })).toBeTruthy();
});
it('インスタの URL が無いときはインスタのリンクを出さない', () => {
  render(<Home />);
  expect(screen.queryByRole('link', { name: 'Instagram' })).toBeNull();
});
```

- [ ] **Step 3:** `npm test` を実行し、失敗することを確かめる。
- [ ] **Step 4:** `app/index.tsx` を作る（同窓会名、ひとこと紹介、SNS リンク、「お知らせ」「一緒に作りませんか」への導線）。
- [ ] **Step 5:** `npm test` が PASS、`npm run build:web` が `dist/index.html` を出すことを確かめる。
- [ ] **Step 6:** コミットする。

### Task 3: 裏側（ログイン・お知らせのデータ・タグ）

**Files:**
- Modify: `amplify/auth/resource.ts`、`amplify/data/resource.ts`、`amplify/backend.ts`

**Interfaces:**
- Produces: モデル `Notice { id: string; title: string(必須); body: string(必須); publishedAt: AWSDateTime(必須) }`。権限は `allow.guest().to(['read'])`、`allow.group('admins')`（全操作）。`defaultAuthorizationMode: 'identityPool'`。
- Produces: Cognito グループ `admins`（`defineAuth({ loginWith: { email: true }, groups: ['admins'] })`）。
- Produces: `backend.ts` で `Tags.of(backend.stack)` に `Project`・`ManagedBy`、さらに環境変数 `ALUMNI_OWNER` があれば `Owner` を付ける。`cfnUserPool.adminCreateUserConfig = { allowAdminCreateUserOnly: true }` で自己登録を止める。

- [ ] **Step 1:** 上の3ファイルを書く。
- [ ] **Step 2:** `$env:ALUMNI_OWNER='kaicho'; npx ampx sandbox --identifier kaicho --profile alumni-sb-member --once` を実行する（`AlumniMember` の権限で足りることの確認を兼ねる）。
  Expected: デプロイが成功し、`amplify_outputs.json` ができる。権限不足で失敗したら、どの操作が拒否されたかを記録して止まり、会長に報告する。
- [ ] **Step 3:** `aws cloudformation describe-stacks --profile alumni-sb-member` でスタックに `Project`・`ManagedBy`・`Owner=kaicho` のタグが付いていることを確かめる。
- [ ] **Step 4:** コミットする。

### Task 4: 権限の確認スクリプト

**Files:**
- Create: `scripts/check-auth.ts`（`npx tsx scripts/check-auth.ts` で動く）

**Interfaces:**
- Consumes: Task 3 の `Notice` と `amplify_outputs.json`。
- Produces: 終了コード 0（すべて期待どおり）／1（どれか違う）。

- [ ] **Step 1:** 次を確かめるスクリプトを書く。
  - ゲストで `Notice.list` → 成功する
  - ゲストで `Notice.create` → 権限エラーになる
  - `signUp`（自己登録）→ 拒否される
  - Cognito に `admins` グループの試験ユーザーを作り（`aws cognito-idp admin-create-user` ＋ `admin-add-user-to-group`、sandbox のプールのみ）、そのユーザーで `create`・`update`・`delete` → 成功する。最後に試験データと試験ユーザーを消す。
- [ ] **Step 2:** sandbox に対して実行する。
  Expected: 4項目すべて「期待どおり」と表示され、終了コード 0。
- [ ] **Step 3:** コミットする。

### Task 5: お知らせの画面

**Files:**
- Create: `src/amplify.ts`、`src/notices.ts`、`app/notices/index.tsx`、`app/notices/[id].tsx`、`__tests__/notices.test.tsx`

**Interfaces:**
- Produces（`src/notices.ts`）：
  - `listNotices(): Promise<Notice[]>`（`publishedAt` の新しい順）
  - `getNotice(id: string): Promise<Notice | null>`
  - `saveNotice(input: { id?: string; title: string; body: string; publishedAt: string }): Promise<Notice>`
  - `deleteNotice(id: string): Promise<void>`
- 画面のテストでは `src/notices.ts` を jest でモックする。

- [ ] **Step 1: 失敗するテストを書く**

```tsx
it('お知らせが新しい順に並ぶ', async () => { /* listNotices が2件返す → 新しい方が先 */ });
it('0件のとき「まだお知らせはありません」と出る', async () => { /* [] → 文言が出る */ });
it('本文の改行が保たれる', async () => { /* body 'a\nb' → 2行で出る */ });
it('存在しない id の詳細は「お知らせが見つかりません」と出る', async () => { /* getNotice → null */ });
it('読み込みに失敗したら「読み込めませんでした。時間をおいて開き直してください」と出る', async () => {});
```

- [ ] **Step 2:** `npm test` で失敗を確かめる。
- [ ] **Step 3:** `src/notices.ts` と2画面を作る。日付は「2026年12月19日」の形で出す。
- [ ] **Step 4:** `npm test` が PASS。`npm run web` で sandbox に繋いでブラウザで一覧と詳細が出ることを確かめる。
- [ ] **Step 5:** コミットする。

### Task 6: 「一緒に作りませんか」と管理画面

**Files:**
- Create: `app/join.tsx`、`app/admin/index.tsx`、`__tests__/admin.test.tsx`、`__tests__/join.test.tsx`

**Interfaces:**
- Consumes: Task 5 の `listNotices`・`saveNotice`・`deleteNotice`。aws-amplify/auth の `signIn`・`signOut`・`fetchAuthSession`（`admins` グループか判定）。
- 参加の申し込み方は「Facebook ページのメッセージで、氏名・卒業年を送ってください」とし、`SITE.facebookUrl` へリンクする（申し込みフォームは作らない。会長が同窓生か確認してから招待するため）。

- [ ] **Step 1: 失敗するテストを書く**

```tsx
it('ログインしていないと、ログインの入力欄だけが出る', () => {});
it('admins でないユーザーには「このアカウントには管理の権限がありません」と出て、編集できない', () => {});
it('題名か本文が空だと保存できず「題名と本文を入れてください」と出る', () => {});
it('削除は「本当に消しますか？」の確認を経てから deleteNotice を呼ぶ', () => {});
it('参加ページに Facebook へのリンクと申し込み方が出る', () => {});
```

- [ ] **Step 2:** `npm test` で失敗を確かめる。
- [ ] **Step 3:** 2画面を作る。新規登録の導線は置かない。
- [ ] **Step 4:** `npm test` が PASS。sandbox で、Task 4 と同じ方法で作った admins の試験ユーザーでログインし、作成・編集・削除がブラウザでできることを確かめる。最後に試験ユーザーを消す。
- [ ] **Step 5:** コミットする。

### Task 7: 指示書と手順書

**Files:**
- Create: `CLAUDE.md`、`docs/参加の手順.md`、`docs/運用の手順.md`

- [ ] **Step 1:** `CLAUDE.md` を書く。設計書 6.6 の4項目に加え、次を明記する。
  - sandbox の identifier は自分の SSO ユーザー名にすること
  - 使う profile は `alumni-sb-member` だけにすること
  - 機能を足したら `npm test` を通してからプルリクエストを出すこと
- [ ] **Step 2:** `docs/参加の手順.md` を、設計書 6.6 の9段階で書く。
  - Windows と Mac の両方の手順を載せる。
  - 画面の文言は実際の表記で書く。
  - 各段階の終わりに「こうなれば成功」を書く。
  - 段階5と9（sandbox を作る・消す）には、`$env:ALUMNI_OWNER` の設定を含める。
- [ ] **Step 3:** `docs/運用の手順.md` を書く。内容は次の5つ。
  - 参加者の迎え入れ（Identity Center でユーザーを作り、`alumni-sandbox` に AlumniMember を割り当て、GitHub 組織に招待する）
  - プルリクエストの承認
  - 費用の見方
  - 抜ける人の片付け
  - 後継者への引き継ぎで渡すもの
  - 人集め（設計書 8章）：SNS の募集文の見本、月1回1時間の体験会の進め方、幽霊の会員7人への案内文の見本
- [ ] **Step 4: 通しの確認**
  - Identity Center に試験ユーザー `trial-member` を作る（会長の確認後）。
  - `docs/参加の手順.md` の段階3〜9を、その人として上から順に実行する。
  - つまずいた箇所は手順書を直す。
  - 最後に `trial-member` と、その sandbox を消す（会長の確認後）。
  Expected: 手順書の記述だけで sandbox ができ、画面が見え、消せる。
- [ ] **Step 5:** コミットする。

### Task 8: 使われていない sandbox の知らせ

**Files:**
- Create: `infra/sandbox-watch/`（`bin/app.ts`、`lib/stack.ts`、`lambda/handler.ts`、`lambda/find-idle.ts`、`test/find-idle.test.ts`、`package.json`、`cdk.json`）

**Interfaces:**
- Produces: `findIdleSandboxes(stacks: { name: string; lastUpdated: Date; owner?: string }[], now: Date, days = 14): { name: string; owner?: string; idleDays: number }[]`。対象は名前が `amplify-` で始まり `-sandbox-` を含むスタックだけ。
- スタック：`alumni-sandbox` に置く。EventBridge Scheduler で毎日 9:00（Asia/Tokyo）に Lambda を実行し、該当があれば SNS トピック `alumni-sandbox-idle` で会長にメールする。タグは Global Constraints のとおり。

- [ ] **Step 1: 失敗するテストを書く**

```ts
it('14日以上更新のない sandbox だけを返す', () => { /* 13日→含まない、14日→含む */ });
it('sandbox 以外のスタック（CDKToolkit など）は含まない', () => {});
it('Owner タグが無くても落ちない', () => {});
```

- [ ] **Step 2:** テストを実行し、失敗することを確かめる。
- [ ] **Step 3:** `find-idle.ts`、`handler.ts`（CloudFormation `ListStacks`・`DescribeStacks` → `findIdleSandboxes` → SNS `Publish`）、`stack.ts` を作る。
- [ ] **Step 4:** テストが PASS することを確かめる。そのうえで `npx cdk deploy --profile alumni-sb-admin` を実行し、会長が SNS の購読確認メールの「Confirm subscription」を押す。最後に Lambda を手で1回実行する。
  Expected: 該当がなければメールは来ない。`days` を 0 にした試験実行では、kaicho の sandbox が載ったメールが届く。
- [ ] **Step 5:** コミットする。

### Task 9: GitHub と本番の公開

**Files:**
- Create: `amplify.yml`

**Interfaces:**
- `amplify.yml`：
  - backend：`npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID`
  - frontend：`npm ci`、`npx expo export -p web`
  - artifacts：`dist`

- [ ] **Step 1:** 会長に、GitHub で組織 `hosei-ise-alumni` を作る手順を、画面の文言付きで渡す。手順は次のとおり。
  1. 右上のアイコン →「Your organizations」→「New organization」
  2. 「Free」を選ぶ
  3. 名前に `hosei-ise-alumni` を入れる
  4. 「Next」を押す
- [ ] **Step 2:** `gh repo create hosei-ise-alumni/alumni-app --public --source . --push` を実行する（push 先を会長に示してから）。
- [ ] **Step 3:** 本番の Amplify Hosting を作る。会長が `alumni-prod` に AlumniAdmin でサインインし、次の順に操作する（手順を渡す）。
  1. 「AWS Amplify」→「新しいアプリを作成」→「GitHub」
  2. `hosei-ise-alumni/alumni-app` の `main` を選ぶ
  3. 接続したら、アプリにタグ `Project=alumni-hub`、`ManagedBy=claude-code` を付ける
- [ ] **Step 4:** 最初の組み立てが成功し、公開 URL でトップ・お知らせ・参加ページが開くことを確かめる。本番の Cognito に会長のユーザーを作って `admins` に入れ、管理画面からお知らせを1件書いて公開ページに出ることを確かめる（会長の確認後）。
- [ ] **Step 5:** `main` を保護する：`gh api` で branch protection を設定する。
  - 承認1件を必須にする
  - `enforce_admins=false`（会長の例外。確認役ができたら true にすると `docs/運用の手順.md` に書く）
  - force push を禁止する
- [ ] **Step 6:** `docs/運用の手順.md` に公開 URL を書き足し、ブランチを切ってプルリクエストで `main` に入れる。
