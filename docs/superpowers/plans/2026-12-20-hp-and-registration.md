# 第1段階「HP と登録」 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 同窓会アプリに HP のページ（トップ・同窓会について・補助の案内・個人情報の扱い・問い合わせ）と、卒業生の自分での登録・会長の承認・会員の一覧・登録の取り消しを足し、本番に出せる状態にする。

**Architecture:** 今の Expo Router の画面（`src/app/`）に HP と会員の画面を足し、裏側は Amplify Gen 2 に `Member`・`SiteText`・`Inquiry` のモデルと、権限の要る処理（承認・会員の一覧・登録の取り消し）を Lambda の custom query / mutation として足す。権限の判定は裏側で行い、`scripts/check-auth.ts` で実際の sandbox に対して確かめる。

**Tech Stack:** Expo SDK 58 + expo-router、aws-amplify v6、Amplify Gen 2（`@aws-amplify/backend` ^1.25、defineFunction）、Cognito、Jest 30 + jest-expo + @testing-library/react-native 14（`render`・`fireEvent` は await する）、TypeScript ~6.0。

**Spec:** `docs/superpowers/specs/2026-12-20-hp-and-member-app-design.md`（第1段階＝6章の1行目。2・3・5・7・8.1・8.2章が効く）

## Global Constraints

- UI の言葉・メッセージ・コメントは日本語。画面に％や差分の数字を出さない。
- 「入会」と書かない。登録は「連絡先を同窓会に知らせるもの」。ボタンは「登録する」。
- 卒業生は全員会員。会費の話を画面に出さない。
- HP（ログインなしで見える場所）に、卒業生の名前・連絡先・写真を出さない。
- 会員の一覧に出すのは、公開を選んだ承認済みの会員の **名前・卒業年・ゼミだけ**。連絡先（`shareContacts`）・メールは出さない。
- 承認していない人（承認待ち・却下・ログインなし）は会員の一覧を見られない。
- 本番の管理者（admins）は会長だけ。グループは `admins` と `members` の2つ。
- 第1段階ではメールを送る仕組み（SES）を使わない。登録の確認は Cognito 標準のメールで行う。
- 本物の個人情報はリポジトリ・ログ・エラー表示に出さない。テストと sandbox はダミーだけ（`@example.com`）。
- リソースは ap-northeast-1、タグは `amplify/backend.ts` の今のもの（Project=alumni-hub、ManagedBy=claude-code）を変えない。
- 変更はブランチと PR。main に直接 push しない。本番（alumni-prod）への反映は会長の確認を取ってから。
- 権限の判定は必ず裏側で行う。画面で隠すだけにしない。

## Review Focus

1. 登録の途中でアプリを閉じた人（メールの確認コードを入れていない）が、あとでログインしようとしたとき：確認コードの画面に進み、コードを送り直せる。→ Task 4 の `ログイン時に未確認なら確認コードの画面に進む`
2. 承認された直後の人が「会員の一覧」を開いたとき：古いログイン情報のままで「承認待ち」と出ない（ログイン情報を取り直す）。→ Task 4 の `自分の情報の画面はログイン情報を取り直してから状態を出す`
3. 同じ人が登録の情報を2回送った（二度押し・戻る）とき：会員の情報は1人1件のまま。→ Task 2 の `既にあるときは新しく作らず直す` と Task 7 の check-auth
4. 会長が自分の登録を消そうとしたとき：消えずに断られる（管理者がいなくなるのを防ぐ）。→ Task 1 の `admins は登録を消せない`
5. 問い合わせに極端に長い文や空のメールが入ったとき：送る前に日本語で止まる。→ Task 2 の `validateInquiry`

---

## ファイルの地図

| ファイル | 役目 |
|---|---|
| `amplify/auth/resource.ts` | グループ `admins`・`members`。関数に Cognito の操作の権限を渡す |
| `amplify/backend.ts` | 自分での登録を許す（`allowAdminCreateUserOnly` の行を消す）。関数を登録 |
| `amplify/data/resource.ts` | `Member`・`SiteText`・`Inquiry` モデルと、custom query / mutation |
| `amplify/functions/review-member/` | 承認・却下（admins だけ） |
| `amplify/functions/list-public-members/` | 会員の一覧（members と admins） |
| `amplify/functions/delete-my-registration/` | 自分の登録を消す（ログインした人。admins は不可） |
| `amplify/functions/shared/member-logic.ts` | 上の3つが使う、AWS を呼ばない判定（テストする） |
| `src/validation.ts` | 入力の確かめ（登録・問い合わせ） |
| `src/members.ts` | 会員まわりの読み書き（画面からは必ずここを使う） |
| `src/siteText.ts` ・ `src/siteTextDefaults.ts` | HP の文章の読み書きと、DB に無いときの初期の文章 |
| `src/inquiries.ts` | 問い合わせの送信・一覧・削除 |
| `src/auth.ts` | 登録（signUp・確認コード）・ログイン・ログイン情報の取り直し |
| `src/site.ts` | 学科・理系同窓会のリンク（`deptUrl`・`rikeiAlumniUrl`、分かるまで null） |
| `src/app/index.tsx` ほか HP の画面 | `about.tsx`・`subsidy.tsx`・`privacy.tsx`・`contact.tsx` |
| `src/app/register.tsx`・`login.tsx`・`me.tsx`・`members.tsx` | 会員の画面 |
| `src/admin/*.tsx` | 管理画面の部品（承認・問い合わせ・HP の文章）。`src/app/admin/index.tsx` から使う |
| `scripts/check-auth.ts` | 権限の確認に第1段階の項目を足す |
| `docs/運用の手順.md`・`docs/参加の手順.md` | 承認のしかた、自分で登録できるようになったこと |

---

### Task 1: 裏側（ログインの設定・モデル・権限の要る処理）

**Files:**
- Modify: `amplify/auth/resource.ts`, `amplify/backend.ts`, `amplify/data/resource.ts`
- Create: `amplify/functions/shared/member-logic.ts`, `amplify/functions/review-member/{resource.ts,handler.ts}`, `amplify/functions/list-public-members/{resource.ts,handler.ts}`, `amplify/functions/delete-my-registration/{resource.ts,handler.ts}`
- Test: `__tests__/member-logic.test.ts`

**Interfaces:**
- Produces（モデル。`Schema` から型が出る）:
  - `Member { name: string; gradYear: number; seminar: string; email: string; isPublic: boolean; shareContacts?: string | null; status?: 'pending' | 'approved' | 'rejected' | null }`。`status` が null は「承認待ち」。認可：`allow.owner().to(['create','read','update'])`、`allow.group('admins')`。`status` はフィールド単位で `allow.owner().to(['read'])`・`allow.group('admins')`（本人は書けない）。
  - `SiteText { key: string（identifier）; body: string }`。認可：`allow.guest().to(['read'])`、`allow.authenticated().to(['read'])`、`allow.group('admins')`。
  - `Inquiry { name: string; email: string; body: string }`（createdAt は自動）。認可：`allow.guest().to(['create'])`、`allow.authenticated().to(['create'])`、`allow.group('admins')`。
  - `reviewMember(memberId: string, decision: 'approve' | 'reject'): { ok: boolean; status: string }` — `allow.group('admins')`
  - `listPublicMembers(): PublicMember[]`（`PublicMember { name: string; gradYear: number; seminar: string }`）— `allow.groups(['members','admins'])`
  - `deleteMyRegistration(): { ok: boolean; reason?: string }` — `allow.authenticated()`
  - `member-logic.ts`：
    - `toPublicMembers(rows: MemberRow[]): PublicMember[]` — `status === 'approved' && isPublic` だけ、名前・卒業年・ゼミだけを返す。卒業年の新しい順、同じ年は名前順。
    - `usernameFromOwner(owner: string): string` — Amplify の owner 文字列（`<sub>::<username>` または `<sub>`）から Cognito のユーザー名を取り出す。
    - `canDeleteRegistration(groups: string[]): boolean` — `admins` を含むなら false。

- [ ] **Step 1: 判定のテストを書く**（`__tests__/member-logic.test.ts`）

```ts
it('公開を選んだ承認済みの会員だけを、名前・卒業年・ゼミだけで返す', () => {
  const rows = [
    { name: 'A', gradYear: 2008, seminar: '品質管理', email: 'a@example.com', isPublic: true, shareContacts: 'LINE:a', status: 'approved' },
    { name: 'B', gradYear: 2010, seminar: 'OR', email: 'b@example.com', isPublic: false, status: 'approved' },
    { name: 'C', gradYear: 2012, seminar: 'IE', email: 'c@example.com', isPublic: true, status: null },
    { name: 'D', gradYear: 2015, seminar: 'IE', email: 'd@example.com', isPublic: true, status: 'rejected' },
  ];
  expect(toPublicMembers(rows)).toEqual([{ name: 'A', gradYear: 2008, seminar: '品質管理' }]);
});
it('卒業年の新しい順、同じ年は名前順に並ぶ', () => { /* 2008:い, 2010:あ, 2008:あ → 2010あ, 2008あ, 2008い */ });
it('owner 文字列からユーザー名を取り出す', () => {
  expect(usernameFromOwner('abc-123::abc-123')).toBe('abc-123');
  expect(usernameFromOwner('abc-123')).toBe('abc-123');
});
it('admins は登録を消せない', () => {
  expect(canDeleteRegistration(['admins'])).toBe(false);
  expect(canDeleteRegistration(['members'])).toBe(true);
  expect(canDeleteRegistration([])).toBe(true);
});
```

- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/member-logic.test.ts` / Expected: FAIL（モジュールが無い）
- [ ] **Step 3: `member-logic.ts` を書く**（上の3関数。AWS の SDK を import しない）
- [ ] **Step 4: 通るのを確かめる** — Run: `npx jest __tests__/member-logic.test.ts` / Expected: PASS（4件）
- [ ] **Step 5: ログインの設定**：`amplify/auth/resource.ts` の groups を `['admins', 'members']` にし、`access` で `reviewMember` の関数に `addUserToGroup`、`deleteMyRegistration` の関数に `deleteUser` を渡す。`amplify/backend.ts` から `allowAdminCreateUserOnly` の3行とそのコメントを消し、3つの関数を `defineBackend` に足す。タグの行は変えない。
- [ ] **Step 6: モデルと custom の処理**を `amplify/data/resource.ts` に足す（上の Interfaces どおり）。関数にはスキーマの `allow.resource(fn)` で Member を読み書きする権限を渡す。`Notice` の今の認可は変えない。
  - `review-member`：`memberId` の Member を読み、`approve` なら `usernameFromOwner` で取ったユーザーを `members` に入れ、`status='approved'`。`reject` なら `status='rejected'`（グループは触らない）。Member が無ければ `{ ok:false, status:'notFound' }`。
  - `list-public-members`：Member を全件（ページ送りしながら）読み、`toPublicMembers` を返す。
  - `delete-my-registration`：呼んだ人のグループを見て `canDeleteRegistration` が false なら `{ ok:false, reason:'admin' }`。そうでなければ、その人の Member をすべて消し、Cognito のユーザーを消して `{ ok:true }`。
- [ ] **Step 7: 型と組み立てを確かめる** — Run: `npx tsc --noEmit` と `ALUMNI_OWNER=kaicho npx ampx sandbox --identifier kaicho --profile alumni-sb-member --once`（Git Bash） / Expected: tsc exit 0、`Deployment completed`。AlumniMember の権限で Cognito の操作を含む関数が作れないときは、止まって報告する（権限を広げるのは会長の確認が要る）。
- [ ] **Step 8: コミット** — `git add amplify __tests__/member-logic.test.ts && git commit -m "裏側：自分で登録・会員のグループ・会員の情報・HP の文章・問い合わせ・承認と一覧と取り消しの処理"`

### Task 2: 画面から使う窓口（入力の確かめ・会員・HP の文章・問い合わせ）

**Files:**
- Create: `src/validation.ts`, `src/members.ts`, `src/siteText.ts`, `src/siteTextDefaults.ts`, `src/inquiries.ts`
- Test: `__tests__/validation.test.ts`, `__tests__/site-text.test.ts`

**Interfaces:**
- Consumes: Task 1 のモデルと custom の処理（`Schema`）、`readAuthMode`（`src/notices.ts` の今のもの）
- Produces:
  - `ProfileInput = { name: string; gradYear: string; seminar: string; isPublic: boolean; shareContacts: string }`
  - `validateProfile(input: ProfileInput, thisYear: number): string | null` — 最初に見つかった問題を日本語で返す。問題なければ null。
  - `InquiryInput = { name: string; email: string; body: string }`、`validateInquiry(input: InquiryInput): string | null`
  - `SiteTextKey = 'intro' | 'about' | 'subsidy' | 'privacy'`、`SITE_TEXT_DEFAULTS: Record<SiteTextKey, string>`
  - `getSiteText(key: SiteTextKey): Promise<string>`（DB に無い・読めないときは初期の文章）、`saveSiteText(key: SiteTextKey, body: string): Promise<void>`（admins）
  - `MyMember = { id: string; name: string; gradYear: number; seminar: string; isPublic: boolean; shareContacts: string; status: 'pending' | 'approved' | 'rejected' }`
  - `getMyMember(): Promise<MyMember | null>`、`saveMyMember(input: ProfileInput, email: string): Promise<MyMember>`（**既にあるときは新しく作らず直す**）、`deleteMyRegistration(): Promise<'done' | 'admin'>`
  - `listPublicMembers(): Promise<PublicMember[]>`、`listPendingMembers(): Promise<MyMember[]>`（admins）、`reviewMember(id: string, decision: 'approve' | 'reject'): Promise<void>`（admins）
  - `sendInquiry(input: InquiryInput): Promise<void>`、`listInquiries(): Promise<{ id: string; name: string; email: string; body: string; createdAt: string }[]>`（admins、新しい順）、`deleteInquiry(id: string): Promise<void>`（admins）

- [ ] **Step 1: 入力の確かめのテストを書く**（`__tests__/validation.test.ts`）

```ts
const ok = { name: '山田 太郎', gradYear: '2008', seminar: '品質管理', isPublic: true, shareContacts: '' };
it('正しい登録は通る', () => expect(validateProfile(ok, 2026)).toBeNull());
it('名前が空なら止める', () => expect(validateProfile({ ...ok, name: '  ' }, 2026)).toBe('名前を入れてください'));
it('卒業年が数字でなければ止める', () => expect(validateProfile({ ...ok, gradYear: '平成20' }, 2026)).toBe('卒業年は西暦の数字で入れてください（例：2008）'));
it('卒業年が1950年より前か今年より後なら止める', () => {
  expect(validateProfile({ ...ok, gradYear: '1949' }, 2026)).toBe('卒業年は1950年から2026年のあいだで入れてください');
  expect(validateProfile({ ...ok, gradYear: '2027' }, 2026)).toBe('卒業年は1950年から2026年のあいだで入れてください');
});
it('ゼミが空なら止める', () => expect(validateProfile({ ...ok, seminar: '' }, 2026)).toBe('卒業研究室（ゼミ）を入れてください。分からなければ「不明」と入れてください'));
it('知らせてもよい連絡先は200文字まで', () => expect(validateProfile({ ...ok, shareContacts: 'a'.repeat(201) }, 2026)).toBe('知らせてもよい連絡先は200文字までにしてください'));
const q = { name: '佐藤', email: 'sato@example.com', body: '質問です' };
it('正しい問い合わせは通る', () => expect(validateInquiry(q)).toBeNull());
it('メールの形でなければ止める', () => expect(validateInquiry({ ...q, email: 'sato' })).toBe('メールアドレスを正しく入れてください'));
it('本文が空なら止める', () => expect(validateInquiry({ ...q, body: ' ' })).toBe('問い合わせの内容を入れてください'));
it('本文は2000文字まで', () => expect(validateInquiry({ ...q, body: 'あ'.repeat(2001) })).toBe('問い合わせの内容は2000文字までにしてください'));
```

- [ ] **Step 2: HP の文章のテストを書く**（`__tests__/site-text.test.ts`）：`aws-amplify/data` の `generateClient` をモックし、`getSiteText('subsidy')` が DB の行があればその本文、行が無ければ `SITE_TEXT_DEFAULTS.subsidy`、読み込みが失敗しても `SITE_TEXT_DEFAULTS.subsidy` を返すことを確かめる（3件）。`SITE_TEXT_DEFAULTS.subsidy` に `'1人 1,000円'` と `'申請は準備中です'` が含まれること、`SITE_TEXT_DEFAULTS.privacy` に `'登録を消す'` が含まれることも確かめる。
- [ ] **Step 3: 失敗を確かめる** — Run: `npx jest __tests__/validation.test.ts __tests__/site-text.test.ts` / Expected: FAIL
- [ ] **Step 4: 5つのファイルを書く**。`siteTextDefaults.ts` の初期の文章は、設計書2・5.2・8.2章の内容で下書きする（会長が管理画面で直す前提）。
  - intro：卒業生は全員が会員であること、活動はネットが中心であること
  - about：ネットでの活動（Facebook・Instagram・お知らせ）
  - subsidy：卒業生の集まりに1人 1,000円の補助（幹事1名が、集まりのあとに、場所・日時・参加者の卒業年次とフルネームとゼミ・集合写真を出す。写真は SNS に出さずアプリの中だけ）。末尾に「申請は準備中です。問い合わせからご連絡ください」
  - privacy：預かるもの（メール・名前・卒業年・ゼミ・公開の有無・知らせてもよい連絡先）、使い道（同窓会からの連絡、承認済みの会員どうしのつながり）、誰が見られるか（会員の一覧には公開を選んだ人の名前・卒業年・ゼミだけ。連絡先は本人が選んだときだけ。会長は全員分）、HP には名前を出さないこと、「登録を消す」で消せること
  - 読むときは `readAuthMode`（ログイン中は userPool、そうでなければ identityPool）を使う。
- [ ] **Step 5: 通るのを確かめる** — Run: `npx jest` / Expected: すべて PASS
- [ ] **Step 6: コミット** — `git commit -m "画面から使う窓口：入力の確かめ・会員・HP の文章（初期の文章つき）・問い合わせ"`

### Task 3: HP の画面

**Files:**
- Modify: `src/app/index.tsx`, `src/app/_layout.tsx`, `src/site.ts`
- Create: `src/app/about.tsx`, `src/app/subsidy.tsx`, `src/app/privacy.tsx`, `src/app/contact.tsx`, `src/components/SiteTextView.tsx`
- Test: `__tests__/index.test.tsx`（直す）, `__tests__/hp-pages.test.tsx`, `__tests__/contact.test.tsx`

**Interfaces:**
- Consumes: `getSiteText`、`listNotices`、`validateInquiry`、`sendInquiry`
- Produces: `SiteTextView({ textKey }: { textKey: SiteTextKey })` — 読み込み中は「読み込み中…」、本文は改行を保って表示。`SITE.deptUrl: string | null`、`SITE.rikeiAlumniUrl: string | null`（分かるまで null。null のリンクは出さない）

- [ ] **Step 1: テストを書く**
  - `index.test.tsx`：同窓会の名前、intro の本文、「登録する」「同窓会について」「集まりへの補助」「お知らせ」「ログイン」、下に「問い合わせ」「個人情報の扱い」が出る。お知らせは新しい3件だけ出る（4件渡して、いちばん古い題名が出ない）。「入会」という文字が画面のどこにも無い。
  - `hp-pages.test.tsx`：同窓会についてに about の本文・Facebook・「一緒に作りませんか」へのリンクが出て、`instagramUrl`・`deptUrl` が null ならそのリンクが出ない。補助の案内に subsidy の本文と「問い合わせ」へのリンク。個人情報の扱いに privacy の本文。
  - `contact.test.tsx`：空のまま送ると「問い合わせの内容を入れてください」が出て `sendInquiry` が呼ばれない。正しく入れて「送る」で `sendInquiry` が1回呼ばれ「送りました。会長から返事をします」と出る。送信が失敗すると「送れませんでした。時間をおいてもう一度お試しください」。
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/index.test.tsx __tests__/hp-pages.test.tsx __tests__/contact.test.tsx` / Expected: FAIL
- [ ] **Step 3: 画面を書く**。見た目は今の `index.tsx` の書き方（StyleSheet、`#1F3A93` のボタン、最大幅 720）に合わせる。`_layout.tsx` に新しい画面の日本語の題名を足す（同窓会について・集まりへの補助・個人情報の扱い・問い合わせ）。
- [ ] **Step 4: 通るのを確かめる** — Run: `npx jest` / Expected: すべて PASS
- [ ] **Step 5: コミット** — `git commit -m "HP：トップ・同窓会について・集まりへの補助・個人情報の扱い・問い合わせ"`

### Task 4: 登録・ログイン・自分の情報

**Files:**
- Modify: `src/auth.ts`, `src/app/_layout.tsx`
- Create: `src/app/register.tsx`, `src/app/login.tsx`, `src/app/me.tsx`
- Test: `__tests__/auth-flow.test.tsx`, `__tests__/me.test.tsx`

**Interfaces:**
- Consumes: `validateProfile`、`getMyMember`、`saveMyMember`、`deleteMyRegistration`（Task 2）、今の `login`・`setNewPassword`・`logout`
- Produces（`src/auth.ts`）:
  - `startRegistration(email: string, password: string): Promise<'needCode' | 'done'>`
  - `confirmRegistration(email: string, code: string): Promise<void>`、`resendCode(email: string): Promise<void>`
  - `login(email, password)` の戻り値に `'needCode'` を足す（Cognito の `CONFIRM_SIGN_UP`、または `UserNotConfirmedException` のとき）
  - `getSession(forceRefresh?: boolean): Promise<{ signedIn: boolean; email: string | null; groups: string[] }>`
  - パスワードの決まりに合わないときなど、Cognito のエラーを日本語にする `authErrorMessage(e: unknown): string`（`UsernameExistsException`→「このメールアドレスは登録済みです。ログインしてください」、`InvalidPasswordException`→「パスワードは8文字以上で、大文字・小文字・数字・記号を入れてください」、`CodeMismatchException`→「確認コードが違います」、`NotAuthorizedException`→「メールアドレスかパスワードが違います」、それ以外→「うまくいきませんでした。時間をおいてもう一度お試しください」）

- [ ] **Step 1: テストを書く**（`aws-amplify/auth` と `src/members.ts` をモック）
  - `auth-flow.test.tsx`：
    - 登録：メールとパスワード → `startRegistration` → 確認コードの欄 → `confirmRegistration` → ログイン → 名前・卒業年・ゼミ・公開するか・知らせてもよい連絡先の欄 → `saveMyMember` が呼ばれ「登録しました。会長の承認をお待ちください」
    - 卒業年が不正なら `validateProfile` の文が出て `saveMyMember` が呼ばれない
    - `ログイン時に未確認なら確認コードの画面に進む`：`login` が `'needCode'` を返すと確認コードの欄と「確認コードを送り直す」が出る
    - `UsernameExistsException` のとき「このメールアドレスは登録済みです。ログインしてください」
  - `me.test.tsx`：
    - `自分の情報の画面はログイン情報を取り直してから状態を出す`：`getSession(true)` が呼ばれてから状態が出る
    - 状態ごとの表示：承認待ち→「会長の承認をお待ちください」、承認済み→「会員の一覧を見る」リンク、却下→「承認されませんでした。お心当たりがない場合は、問い合わせからご連絡ください」
    - 「登録を消す」→「本当に消しますか？登録した情報はすべて消えます」→「消す」で `deleteMyRegistration`、`'done'` ならトップへ。`'admin'` なら「会長のアカウントは消せません」
    - 会員の情報がまだ無い（確認コードのあと閉じた）人には登録の欄が出る
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/auth-flow.test.tsx __tests__/me.test.tsx` / Expected: FAIL
- [ ] **Step 3: 書く**。ログイン後の行き先：admins なら `/admin`、それ以外は `/me`。今の管理画面のログイン（`src/app/admin/index.tsx`）は `login` の `'needCode'` を受けても壊れないようにする。
- [ ] **Step 4: 通るのを確かめる** — Run: `npx jest` / Expected: すべて PASS（今の admin のテストも含む）
- [ ] **Step 5: コミット** — `git commit -m "登録（確認コードつき）・ログイン・自分の情報（承認の状態・直す・登録を消す）"`

### Task 5: 会員の一覧

**Files:**
- Create: `src/app/members.tsx`
- Modify: `src/app/_layout.tsx`
- Test: `__tests__/members.test.tsx`

**Interfaces:**
- Consumes: `getSession`、`listPublicMembers`

- [ ] **Step 1: テストを書く**：members グループの人には、名前・卒業年・ゼミが卒業年ごとに出る。卒業年の欄に `2008` と入れると2008年の人だけになる。ログインしていない人には「会員の一覧は、承認された卒業生だけが見られます」と「ログイン」へのリンク、members にも admins にもいない人には「会長の承認をお待ちください」が出て、`listPublicMembers` が呼ばれない。0件なら「まだ公開している会員はいません」。
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/members.test.tsx` / Expected: FAIL
- [ ] **Step 3: 書く**（連絡先・メールの欄は持たない。`PublicMember` の3つだけを出す）
- [ ] **Step 4: 通るのを確かめる** — Run: `npx jest` / Expected: すべて PASS
- [ ] **Step 5: コミット** — `git commit -m "会員の一覧（承認された会員だけ・卒業年で絞り込み）"`

### Task 6: 管理画面（承認・問い合わせ・HP の文章）

**Files:**
- Create: `src/admin/ApprovalSection.tsx`, `src/admin/InquirySection.tsx`, `src/admin/SiteTextSection.tsx`
- Modify: `src/app/admin/index.tsx`（今のお知らせの部分は残し、3つの部品を並べる）
- Test: `__tests__/admin-sections.test.tsx`

**Interfaces:**
- Consumes: `listPendingMembers`、`reviewMember`、`listInquiries`、`deleteInquiry`、`getSiteText`、`saveSiteText`、`SITE_TEXT_DEFAULTS`

- [ ] **Step 1: テストを書く**
  - 承認待ちの人が名前・卒業年・ゼミ・メールで並ぶ。「山田 太郎 を承認する」→「本当に承認しますか？」→「承認する」で `reviewMember(id,'approve')`、「承認しました」。「山田 太郎 を却下する」→確認→ `reviewMember(id,'reject')`。0件なら「承認待ちの人はいません」。
  - 問い合わせが新しい順に出る。「消す」→確認→ `deleteInquiry`。
  - HP の文章：4つ（トップの紹介・同窓会について・集まりへの補助・個人情報の扱い）を選んで直し、「保存する」で `saveSiteText(key, body)`、「保存しました」。空のまま保存すると「文章を入れてください」で止まる。
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/admin-sections.test.tsx` / Expected: FAIL
- [ ] **Step 3: 書く**（確認は今のお知らせの削除と同じ、画面の中に出す方式。`Alert` は使わない）
- [ ] **Step 4: 通るのを確かめる** — Run: `npx jest` / Expected: すべて PASS
- [ ] **Step 5: コミット** — `git commit -m "管理画面：登録の承認・問い合わせ・HP の文章"`

### Task 7: 権限の確認（実際の sandbox に対して）と手順書

**Files:**
- Modify: `scripts/check-auth.ts`, `docs/運用の手順.md`, `docs/参加の手順.md`

- [ ] **Step 1: check-auth を直して足す**。今の「自分で新規登録できない」は、設計が変わったので「自分で登録できる（確認コードの段階まで進む）」に変える。足す項目（試験ユーザーは admin 作成・admins / members / グループなしの3人、最後に必ず消す）：
  1. ゲストは Member を読めない・作れない
  2. ゲストは Inquiry を作れるが、読めない
  3. ゲストは SiteText を読めるが、書けない
  4. グループなし（承認待ち）の人は `listPublicMembers` を呼べない
  5. 本人は自分の Member の `status` を `approved` に書き換えられない
  6. 本人はほかの人の Member を読めない
  7. members の人の `listPublicMembers` の結果に、公開しない人・承認されていない人が入らず、`email`・`shareContacts` の値がどこにも含まれない（結果の JSON 文字列に試験用の連絡先の文字が無いことで確かめる）
  8. members の人は `reviewMember` を呼べない
  9. admins の人の `reviewMember('approve')` で、相手が `members` グループに入り `status` が `approved` になる
  10. admins の人の `deleteMyRegistration` は `{ ok:false, reason:'admin' }`
  11. グループなしの人の `deleteMyRegistration` で、Member と Cognito のユーザーが消える
  12. 今の Notice の9項目はそのまま通る
- [ ] **Step 2: sandbox で確かめる** — Run（Git Bash）: `ALUMNI_OWNER=kaicho npx ampx sandbox --identifier kaicho --profile alumni-sb-member --once` のあと `AWS_PROFILE=alumni-sb-admin npx tsx scripts/check-auth.ts` / Expected: `すべて期待どおりでした`、exit 0。試験ユーザーの残りが0人（`aws cognito-idp list-users --user-pool-id <sandbox の pool> --profile alumni-sb-admin --region ap-northeast-1 --query "length(Users)"` が 0）。
- [ ] **Step 3: 手順書**：`docs/運用の手順.md` に「登録の承認のしかた（管理画面 → 登録の承認）」「HP の文章の直し方」「問い合わせの見方」を、画面の言葉つきで足す。今の「新規登録なし」の記述を直す。`docs/参加の手順.md` の段階6の「こうなれば成功」を新しいトップの表示に合わせる。
- [ ] **Step 4: 全体を確かめる** — Run: `npx jest`、`npx tsc --noEmit`、`npm run build:web` / Expected: すべて PASS、exit 0
- [ ] **Step 5: コミット** — `git commit -m "権限の確認に第1段階の項目を足す・手順書（承認・HP の文章・問い合わせ）"`

### Task 8: 本番に出す

- [ ] **Step 1: 会長に確認を取る**：「main に取り込むと本番が自動で更新され、だれでも登録できるようになる」ことと、HP の初期の文章を見てもらう（`npm run web` → http://localhost:8081）。会長の OK が出るまで次に進まない。
- [ ] **Step 2: PR を作り、自動テスト（test）の合格を確かめて取り込む**。本番の組み立てを `aws amplify list-jobs --app-id d3fq3f0emc8ff5 --branch-name main --profile alumni-prod-admin --region ap-northeast-1` で確かめる / Expected: 最新の job が SUCCEED。
- [ ] **Step 3: 本番の画面を確かめる** — Run: `curl -s -o /dev/null -w "%{http_code}" https://main.d3fq3f0emc8ff5.amplifyapp.com/<path>` を `/`・`/about`・`/subsidy`・`/privacy`・`/contact`・`/register`・`/login`・`/members` で / Expected: すべて 200
- [ ] **Step 4: 会長に、ブラウザで本番の登録を1回試してもらう**（会長の別のメールアドレスか `+test` の別名で登録 → 管理画面で承認 → 会員の一覧が見える → 試した登録を「登録を消す」で消す）。
- [ ] **Step 5: 独自のアドレスは会長の決定（設計書8章）を待つ**。決まったら別の PR で Amplify にドメインをつなぐ手順を足す。
