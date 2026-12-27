# 第2段階-1「近況と卒業年の掲示板」Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 承認された会員が、同じ卒業年の人の近況を読み、卒業年の掲示板で書き込み・返事・通報ができ、新しい書き込みを週1回メールで知らせる。

**Architecture:** 今の作りに合わせ、掲示板と通報の表は admins だけが直接読み書きでき、会員の操作はすべて Lambda（`board-api`）を通す。Lambda はログインの証明と `Member` の承認の状態・卒業年から、読める掲示板を決める（画面で隠すだけにしない）。判定は AWS を呼ばない `board-logic.ts` に集め、jest で確かめる。週1回のメールは定期実行の Lambda（`board-weekly-mail`）から SES で送る。送り主のドメインが決まるまでは送らない（環境変数が空なら何もしない）。

**Tech Stack:** Expo SDK 58 / expo-router / Amplify Gen 2（AppSync・DynamoDB・Lambda）/ SES（`@aws-sdk/client-sesv2`）/ jest + @testing-library/react-native

**Spec:** `docs/superpowers/specs/2026-12-27-stage2-connections-design.md`（第2段階-1 の範囲：5.1〜5.4、5.8、5.9、7。元の設計書 `2026-12-20-hp-and-member-app-design.md` の 7 も引き継ぐ）

## Global Constraints

- リソースは ap-northeast-1。タグ Project=alumni-hub・ManagedBy=claude-code（`amplify/backend.ts` の `Tags.of(backend.stack)` で付いている）
- 変更はブランチと PR。main に直接 push しない
- 本物の個人情報は本番だけ。テストと sandbox はダミー（`@example.com`）
- 近況は200字まで、書き込み・返事は1000字まで。長さは裏側でも止める
- 掲示板・近況の本文と個人情報を、ログ・エラー表示に出さない（エラーは `throwIfErrors` の形で種類だけ）
- 権限の判定はすべて裏側。承認待ち・ゲスト・ほかの卒業年の人は、読めない・書けない
- UI の言葉は日本語。件数は「◯件」。0件の数は出さない。％や差分は出さない。HP（誰でも見られる場所）には出さない
- 週1回のメールに書き込みの本文を入れない。受け取るかは本人が選ぶ（初めは「受け取る」）
- 費用は月数百円の範囲。IAM ユーザーやアクセスキーは作らない。AWS の変更はコード（Amplify / CDK）から

## Review Focus

1. 承認を取り消された人のログインの証明は最長1時間残る → グループだけで判定せず、毎回 `Member.status === 'approved'` を確かめる（Task 1 の `canUseBoard` のテスト）
2. 会長（admins）が会員の登録を持っていない → 会長はどの年も読めるが、書き込みは自分の登録の卒業年だけ。登録が無ければ書けない（Task 1 のテスト）
3. 返事に返事を付けようとする、消された書き込みに返事を付ける → 断る（Task 1 の `validatePost` のテスト）
4. 卒業年を直して承認待ちに戻った人の、前の年の書き込み → 前の年の掲示板に残り、名前は今の登録の名前で出る（Task 1 の `toThreads` のテスト）
5. 週1回のメールを受け取らないと選んだ人、承認されていない人、新しい書き込みが自分の分だけの人 → 送らない（Task 1 の `weeklyRecipients` のテスト）

---

## File Structure

| ファイル | 役目 |
|---|---|
| `amplify/functions/shared/board-logic.ts`（新） | 掲示板・近況・週1回のメールの判定。AWS を呼ばない |
| `amplify/data/resource.ts` | `Member` に近況とメールの設定を足す。`BoardPost`・`BoardReport` の表、会員の操作（`board-api` に渡す） |
| `amplify/functions/board-api/`（新） | 会員と会長の掲示板の操作をまとめて受ける Lambda（`event.info.fieldName` で振り分け） |
| `amplify/functions/board-weekly-mail/`（新） | 週1回のメールを送る定期実行の Lambda |
| `amplify/functions/shared/mail.ts`（新） | SES で送る部品（送り主が空なら送らない） |
| `amplify/functions/delete-my-registration/handler.ts`・`review-member/handler.ts` | 退会・承認の取り消しで、掲示板の書き込みを「消されました」にし、近況を消す |
| `amplify/functions/list-public-members/handler.ts` | 同じ卒業年の人にだけ近況を付けて返す |
| `amplify/backend.ts` | 新しい関数の登録、SES の権限とドメインの登録（`MAIL_DOMAIN` があるときだけ） |
| `src/board.ts`（新） | 画面から掲示板を使う関数 |
| `src/members.ts` | 近況とメールの設定の読み書き、一覧の近況 |
| `src/app/board.tsx`（新） | 卒業年の掲示板の画面 |
| `src/app/members.tsx`・`src/app/me.tsx` | 近況の表示・入力、メールの設定、掲示板へのリンク |
| `src/admin/ReportSection.tsx`（新）・`src/app/admin/index.tsx` | 通報の一覧と、消す・そのままにする |
| `src/siteTextDefaults.ts` | 個人情報の扱いの初めの文章に、近況・掲示板を足す |
| `scripts/check-auth.ts` | 掲示板の権限の確認を足す |
| `docs/運用の手順.md` | 通報の見方、ドメインと SES の手順 |

---

### Task 1: 掲示板の判定（board-logic）

**Files:**
- Create: `amplify/functions/shared/board-logic.ts`
- Test: `__tests__/board-logic.test.ts`

**Interfaces:**
- Consumes: なし（`member-logic.ts` の `MemberRow` の形を参考にする）
- Produces:
  ```ts
  export const NOTE_MAX = 200; export const POST_MAX = 1000;
  export type BoardMember = { id: string; name: string; gradYear: number; seminar: string; isPublic: boolean; status?: string | null; email?: string; boardMail?: boolean | null; note?: string | null; noteUpdatedAt?: string | null };
  export type PostRow = { id: string; gradYear: number; authorId: string | null; parentId: string | null; body: string | null; deleted: boolean | null; createdAt: string };
  export type ThreadPost = { id: string; authorName: string; authorGradYear: number | null; authorSeminar: string; body: string; deleted: boolean; createdAt: string; mine: boolean };
  export type Thread = ThreadPost & { replies: ThreadPost[] };
  export function canUseBoard(groups: string[], me: BoardMember | null): boolean
  export function boardYearToRead(groups: string[], me: BoardMember | null, requested: number | null): number | null
  export function boardYearToWrite(groups: string[], me: BoardMember | null): number | null
  export function checkText(text: string, max: number): 'empty' | 'tooLong' | null
  export function validatePost(body: string, parent: PostRow | null, year: number): 'empty' | 'tooLong' | 'badParent' | null
  export function canDeletePost(post: PostRow, sub: string, groups: string[]): boolean
  export function toThreads(posts: PostRow[], members: BoardMember[], sub: string): Thread[]
  export function notesForViewer(members: BoardMember[], viewer: BoardMember | null, groups: string[]): Map<string, { note: string; noteUpdatedAt: string }>
  export function weeklyRecipients(members: BoardMember[], posts: PostRow[], since: string): { email: string; gradYear: number; count: number }[]
  export const DELETED_TEXT = 'この書き込みは消されました';
  ```

- [ ] **Step 1: 失敗するテストを書く**（`__tests__/board-logic.test.ts`）。ダミーの会員 `a`（2008・approved・members）、`b`（2008・approved）、`c`（1995・approved）、`p`（2008・status null）を作り、次を確かめる：
  - `canUseBoard(['members'], a)` は true、`canUseBoard(['members'], p)` は false（グループに残っていても承認待ちなら false）、`canUseBoard(['admins'], null)` は true、`canUseBoard([], a)` は false
  - `boardYearToRead(['members'], a, 1995)` は 2008（会員は頼んだ年を無視して自分の年）、`boardYearToRead(['admins'], null, 1995)` は 1995、`boardYearToRead(['admins'], a, null)` は 2008、`boardYearToRead(['admins'], null, null)` は null
  - `boardYearToWrite(['admins'], null)` は null、`boardYearToWrite(['admins'], a)` は 2008、`boardYearToWrite(['members'], p)` は null
  - `checkText('  ', 200)` は 'empty'、`checkText('あ'.repeat(201), 200)` は 'tooLong'、`checkText('あ'.repeat(200), 200)` は null
  - `validatePost('返事', 返事の書き込み(parentId あり), 2008)` は 'badParent'、`validatePost('返事', 消された書き込み, 2008)` は 'badParent'、`validatePost('返事', 1995年の書き込み, 2008)` は 'badParent'、`validatePost('こんにちは', null, 2008)` は null
  - `canDeletePost(自分の書き込み, 'a', ['members'])` は true、他人の書き込みは false、`['admins']` なら true、消された書き込みは false
  - `toThreads`：新しい順に並ぶ。返事は親の下に古い順。消された書き込みは `body: DELETED_TEXT`・`authorName: ''`。登録が消えた人（members に無い authorId）の書き込みも `authorName: ''`。名前は今の登録の名前（書いたあとに名前を直した人は新しい名前）。卒業年を 2008→2009 に直した人の 2008 年の書き込みは 2008 年の掲示板に残り、`authorGradYear: 2009`。`mine` は sub が一致するときだけ true
  - `notesForViewer`：見る人が 2008 年の会員なら、2008 年で approved かつ isPublic の人の近況だけが入る（1995 年、承認待ち、isPublic=false、近況が空の人は入らない）。admins はすべての年の承認済み・公開の人が入る
  - `weeklyRecipients`：since より後の、消されていない書き込みがある年の、approved で boardMail が false でない人に送る。自分の書き込みだけの人は数に入れない（count は自分以外の書き込みの数、0なら送らない）。email が無い人は送らない

- [ ] **Step 2: 失敗を確かめる**
  Run: `npx jest __tests__/board-logic.test.ts`
  Expected: FAIL（`Cannot find module '../amplify/functions/shared/board-logic'`）

- [ ] **Step 3: `board-logic.ts` を作る**（上の Interfaces のとおり。`member-logic.ts` と同じく SDK を import しない）。文字数は `[...text.trim()].length` で数える（絵文字を1字に数える）

- [ ] **Step 4: 通ることを確かめる**
  Run: `npx jest __tests__/board-logic.test.ts`
  Expected: PASS

- [ ] **Step 5: コミット**
  ```bash
  git add amplify/functions/shared/board-logic.ts __tests__/board-logic.test.ts
  git commit -m "掲示板と近況の判定（読める年・書ける年・長さ・返事・消す・並べ方・週1回の宛先）"
  ```

### Task 2: データの形と、会員の操作の Lambda（board-api）

**Files:**
- Modify: `amplify/data/resource.ts`、`amplify/backend.ts`、`amplify/functions/shared/data-client.ts`
- Create: `amplify/functions/board-api/resource.ts`、`amplify/functions/board-api/handler.ts`
- Test: `__tests__/board-api.test.ts`

**Interfaces:**
- Consumes: Task 1 のすべて
- Produces（`amplify/data/resource.ts`）:
  - `Member` に `note: a.string()`、`noteUpdatedAt: a.datetime()`、`boardMail: a.boolean()`（空は「受け取る」）
  - `BoardPost` モデル：`gradYear: a.integer().required()`、`authorId: a.string()`、`parentId: a.id()`、`body: a.string()`、`deleted: a.boolean()`。`.secondaryIndexes((i) => [i('gradYear').sortKeys(['createdAt']).queryField('listBoardPostsByYear')])`。認可は `allow.group('admins')` だけ
  - `BoardReport` モデル：`postId: a.id().required()`、`reporterId: a.string().required()`、`resolved: a.boolean()`。認可は `allow.group('admins')` だけ
  - customType `BoardThreadPost`（ThreadPost と同じ項目）、`BoardThread`（＋`replies`）、`BoardPage { year: Int, threads: [BoardThread], nextToken: String }`、`BoardResult { ok: Boolean!, reason: String }`、`BoardReportView { id, postId, postBody, postGradYear, createdAt }`
  - query `listBoard(gradYear: Int, nextToken: String): BoardPage`（members・admins）
  - mutation `createBoardPost(body: String!, parentId: ID): BoardResult`、`deleteBoardPost(postId: ID!): BoardResult`、`reportBoardPost(postId: ID!): BoardResult`、`saveMyNote(note: String!): BoardResult`、`setBoardMail(on: Boolean!): BoardResult`（members・admins）
  - query `listBoardReports: [BoardReportView]`、mutation `resolveBoardReport(reportId: ID!, removePost: Boolean!): BoardResult`（admins）
  - すべて `a.handler.function(boardApi)`。schema 全体の `.authorization` に `allow.resource(boardApi)` を足す
- Produces（`data-client.ts`）: `listAllBoardPosts(client, gradYear: number, since?: string): Promise<PostRow[]>`（ページ送りで最後まで）

- [ ] **Step 1: 失敗するテストを書く**（`__tests__/board-api.test.ts`）。`../amplify/functions/shared/data-client` を jest.mock し、`createDataClient` が models の get/create/update/list と `listBoardPostsByYear` を持つ偽物を返すようにする。`handler` に `{ info: { fieldName }, identity: { sub, groups }, arguments }` を渡して次を確かめる：
  - 承認待ちの人の `listBoard` は `Unauthorized` の例外
  - 2008 年の会員が `listBoard({ gradYear: 1995 })` を呼ぶと、2008 年で読む（`listBoardPostsByYear` に `gradYear: 2008`）
  - `createBoardPost` は `gradYear` を引数でなく自分の登録から入れ、`authorId` に sub を入れる。1001字は `{ ok: false, reason: 'tooLong' }` で、create を呼ばない
  - `deleteBoardPost`（他人の書き込み・members）は `{ ok: false, reason: 'notAllowed' }`。自分の書き込みは `update({ id, body: null, authorId: null, deleted: true })`
  - `reportBoardPost` は同じ年の書き込みだけ受け付け（ほかの年は `notFound`）、`BoardReport` を作る
  - `saveMyNote('')` は note を null にし、`saveMyNote` は `noteUpdatedAt` を入れる。201字は `tooLong`
  - `setBoardMail(false)` は `Member.update({ id: sub, boardMail: false })`
  - 知らない fieldName は例外

- [ ] **Step 2: 失敗を確かめる**
  Run: `npx jest __tests__/board-api.test.ts`
  Expected: FAIL（handler が無い）

- [ ] **Step 3: schema・関数・backend を作る**
  - `board-api/resource.ts`：`defineFunction({ name: 'board-api', entry: './handler.ts', timeoutSeconds: 30, resourceGroupName: 'data' })`、`MAIL_FROM` と `ADMIN_NOTIFY_EMAIL` は Task 4 で足す
  - `handler.ts`：`event.info.fieldName` で振り分ける。毎回 `Member.get({ id: sub })` で自分を読み、`canUseBoard` が false なら `throw new Error('Unauthorized')`（`listBoardReports`・`resolveBoardReport` は admins かだけを見る）。名前を付けるための会員は `listAllMembers` で読む。本文はログに出さない
  - `resolveBoardReport(removePost: true)` は書き込みを Task 1 の消した形にし、その書き込みの通報をすべて `resolved: true` にする。`false` はその通報だけ `resolved: true`
  - `backend.ts`：`defineBackend` に `boardApi` を足す
- [ ] **Step 4: 通ることと型を確かめる**
  Run: `npx jest __tests__/board-api.test.ts && npx tsc --noEmit`
  Expected: PASS、型のエラーなし

- [ ] **Step 5: コミット**
  ```bash
  git add amplify __tests__/board-api.test.ts
  git commit -m "掲示板・近況・通報のデータと、会員の操作を受ける board-api"
  ```

### Task 3: 退会・承認の取り消しの片付けと、会員の一覧の近況

**Files:**
- Modify: `amplify/functions/delete-my-registration/handler.ts`、`amplify/functions/review-member/handler.ts`、`amplify/functions/list-public-members/handler.ts`、`amplify/data/resource.ts`（`PublicMember` に `note`・`noteUpdatedAt`）、`amplify/functions/shared/data-client.ts`
- Test: `__tests__/board-cleanup.test.ts`

**Interfaces:**
- Consumes: Task 1 の `notesForViewer`、Task 2 の `BoardPost`
- Produces: `data-client.ts` に `eraseBoardDataOf(client, sub: string): Promise<void>`（その人の書き込みを消した形にし、その人の通報を消す。近況は `Member` ごと消える／取り消しでは `note: null, noteUpdatedAt: null`）。`PublicMember` は `{ name, gradYear, seminar, note?: string | null, noteUpdatedAt?: string | null }`

- [ ] **Step 1: 失敗するテストを書く**：偽の client で `eraseBoardDataOf(client, 'a')` が、a の書き込み2件を `{ body: null, authorId: null, deleted: true }` に更新し、a の通報を削除し、b の書き込みは触らないこと。`toPublicMembersWithNotes`（list-public-members で使う、`member-logic.toPublicMembers` に `notesForViewer` の結果を足す関数を `board-logic.ts` に置く）が、同じ年の人にだけ note を付けること
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/board-cleanup.test.ts` / Expected: FAIL
- [ ] **Step 3: 作る**：`deleteMyRegistration` は `Member.delete` の前に `eraseBoardDataOf` を呼ぶ。`reviewMember` は「承認済みの人の reject」のときに `eraseBoardDataOf` と近況の消去を呼ぶ（承認待ちに戻るだけの `saveMyRegistration` では呼ばない：設計書 5.9）。`listPublicMembers` は `toPublicMembersWithNotes` を返す
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest && npx tsc --noEmit` / Expected: 全部 PASS
- [ ] **Step 5: コミット** — `git commit -m "退会・承認の取り消しで掲示板の書き込みと近況を片付け、一覧に同じ年の近況を出す"`

### Task 4: メール（週1回の知らせと、会長への通報の知らせ）

**Files:**
- Create: `amplify/functions/shared/mail.ts`、`amplify/functions/board-weekly-mail/resource.ts`、`amplify/functions/board-weekly-mail/handler.ts`
- Modify: `amplify/backend.ts`、`amplify/functions/board-api/handler.ts`（通報で会長に知らせる）、`package.json`（devDependencies に `@aws-sdk/client-sesv2` を `npm install -D` で）
- Test: `__tests__/board-mail.test.ts`

**Interfaces:**
- Consumes: Task 1 の `weeklyRecipients`、Task 2 の `listAllBoardPosts`
- Produces:
  - `mail.ts`：`sendMail(to: string, subject: string, text: string): Promise<'sent' | 'skipped'>`（`process.env.MAIL_FROM` が空なら送らず 'skipped'）。`weeklyMailText(gradYear: number, count: number, url: string): { subject: string; text: string }`
  - 週1回のメールの文面（設計書の例のとおり、本文を入れない）：件名 `【経営工学 同窓会】${gradYear}年卒の掲示板に新しい書き込みが${count}件あります`、本文に掲示板のアドレスと「このメールを止めるには、アプリの「自分の情報」で「掲示板の知らせを受け取らない」を選んでください。」
  - `board-weekly-mail`：`defineFunction({ name: 'board-weekly-mail', schedule: 'every week', resourceGroupName: 'data', timeoutSeconds: 120 })`。曜日は会長が決めるまで Amplify の既定（設計書 8 の未決）
- backend.ts：`MAIL_DOMAIN`（`process.env.MAIL_DOMAIN`、Amplify Hosting の環境変数）があるときだけ、`aws-cdk-lib/aws-ses` の `EmailIdentity`（`Identity.domain(MAIL_DOMAIN)`、DKIM は既定）を作り、`MAIL_FROM=info@${MAIL_DOMAIN}` と `APP_URL` を2つの関数に渡し、`ses:SendEmail` をその identity に限って許す。会長の通知先は `secret('ADMIN_NOTIFY_EMAIL')`（リポジトリに書かない）

- [ ] **Step 1: 失敗するテストを書く**：`weeklyMailText(2008, 3, 'https://x/board')` の件名と本文（本文に書き込みの中身が無い・止め方がある）。`sendMail` は `MAIL_FROM` が空なら SES を呼ばず 'skipped'（`@aws-sdk/client-sesv2` を jest.mock）。週1回の handler が `weeklyRecipients` の宛先だけに送ること（過去7日を since にする）
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/board-mail.test.ts` / Expected: FAIL
- [ ] **Step 3: 作る**（上の Produces のとおり。通報の知らせは件名 `【同窓会アプリ】掲示板の書き込みが通報されました`、本文は「管理画面の「通報」で確かめてください」だけ。書き込みの本文と通報した人は入れない）
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest && npx tsc --noEmit` / Expected: 全部 PASS
- [ ] **Step 5: コミット** — `git commit -m "週1回の掲示板の知らせと、会長への通報の知らせ（送り主のドメインが決まるまでは送らない）"`

### Task 5: 画面から使う関数（src/board.ts・src/members.ts）

**Files:**
- Create: `src/board.ts`
- Modify: `src/members.ts`
- Test: `__tests__/board-client.test.ts`、`__tests__/members-api.test.ts`

**Interfaces:**
- Consumes: Task 2・3 の query / mutation
- Produces:
  ```ts
  // src/board.ts
  export type BoardThread = Thread（Task 1 と同じ形）; export type BoardPage = { year: number | null; threads: BoardThread[]; nextToken: string | null };
  export async function loadBoard(gradYear?: number, nextToken?: string): Promise<BoardPage>
  export async function postToBoard(body: string, parentId?: string): Promise<void>   // ok:false は Error(reason)
  export async function deleteFromBoard(postId: string): Promise<void>
  export async function reportPost(postId: string): Promise<void>
  export async function listReports(): Promise<{ id: string; postId: string; postBody: string; postGradYear: number; createdAt: string }[]>
  export async function resolveReport(reportId: string, removePost: boolean): Promise<void>
  // src/members.ts
  MyMember に note: string, noteUpdatedAt: string | null, boardMail: boolean（空は true）
  PublicMember に note?: string | null, noteUpdatedAt?: string | null
  export async function saveMyNote(note: string): Promise<void>
  export async function setBoardMail(on: boolean): Promise<void>
  ```
  すべて `{ authMode: 'userPool' }` で呼ぶ（members.ts と同じ）

- [ ] **Step 1: 失敗するテストを書く**：`members-api.test.ts` と同じく `aws-amplify/data` を mock し、`postToBoard('  こんにちは ')` が `createBoardPost({ body: 'こんにちは', parentId: null }, { authMode: 'userPool' })` を呼ぶこと、`{ ok: false, reason: 'tooLong' }` で `tooLong` を含む Error になること、`loadBoard()` が `listBoard({ gradYear: null, nextToken: null })` を呼ぶこと、`getMyMember` が boardMail の空を true にすること
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/board-client.test.ts __tests__/members-api.test.ts` / Expected: FAIL
- [ ] **Step 3: 作る**
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` / Expected: 全部 PASS
- [ ] **Step 5: コミット** — `git commit -m "画面から掲示板・近況・メールの設定を使う関数"`

### Task 6: 掲示板の画面・近況・メールの設定

**Files:**
- Create: `src/app/board.tsx`
- Modify: `src/app/_layout.tsx`（`<Stack.Screen name="board" options={{ title: '卒業年の掲示板' }} />`）、`src/app/members.tsx`、`src/app/me.tsx`
- Test: `__tests__/board.test.tsx`、`__tests__/members.test.tsx`、`__tests__/me.test.tsx`、`__tests__/layout.test.tsx`

**Interfaces:**
- Consumes: Task 5 の関数、`src/components/ui` の `Page`・`Field`・`Button`・`TextLink`・`ui`
- Produces: 画面のみ

画面の決まり（設計書 5.2・5.3）：
- `board.tsx`：見出し `${year}年卒の掲示板`。ログインしていない人は「掲示板は、承認された卒業生だけが見られます」＋ログイン、承認待ちは「会長の承認をお待ちください」（`members.tsx` と同じ分け方）。書き込む欄の上に「書き込むと、同じ卒業年の会員に名前が見えます」。書き込みは「名前（卒業年・ゼミ）日付」と本文、返事は字下げ。自分の書き込みに「消す」（確かめてから）、他人の書き込みに「通報する」（確かめてから。送ったら「会長に知らせました」）。返事は1段だけ（返事に「返事を書く」を出さない）。消された書き込みは「この書き込みは消されました」。最後に「続きを読む」（nextToken があるときだけ）。書き込みがまだ無いときは「まだ書き込みはありません。最初のひとことをどうぞ」
- `members.tsx`：名前の下に近況（あれば）を `「近況」 更新日` で出す。上に `TextLink href="/board" label="卒業年の掲示板へ"`
- `me.tsx`：承認済みのとき「近況のひとこと」の欄（200字まで、同じ卒業年の会員が読めると書く）と保存。「掲示板の新しい書き込みをメールで受け取る」の切り替え（`setBoardMail`）。`TextLink href="/board" label="卒業年の掲示板へ"`

- [ ] **Step 1: 失敗するテストを書く**：`../src/board`・`../src/members`・`../src/auth` を jest.mock し、`board.test.tsx` で（1）承認待ちには「会長の承認をお待ちください」（2）書き込みと返事と「この書き込みは消されました」が出る（3）返事に「返事を書く」が無い（4）自分の書き込みにだけ「消す」、他人にだけ「通報する」（5）書き込みを送ると `postToBoard` が呼ばれ、もう一度 `loadBoard` で読み直す（6）書き込む欄の上の注意書き。`members.test.tsx` に近況の表示と掲示板へのリンク、`me.test.tsx` に近況の保存と切り替え、`layout.test.tsx` に board の題名
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/board.test.tsx __tests__/members.test.tsx __tests__/me.test.tsx __tests__/layout.test.tsx` / Expected: FAIL
- [ ] **Step 3: 作る**（見た目は今の会員の画面に合わせ、`ui` の型を使う）
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest && npx tsc --noEmit` / Expected: 全部 PASS
- [ ] **Step 5: コミット** — `git commit -m "卒業年の掲示板の画面、近況の表示と入力、メールの設定"`

### Task 7: 管理画面の通報・個人情報の扱い・手順書

**Files:**
- Create: `src/admin/ReportSection.tsx`
- Modify: `src/app/admin/index.tsx`、`src/siteTextDefaults.ts`、`docs/運用の手順.md`、`CLAUDE.md`
- Test: `__tests__/admin-sections.test.tsx`、`__tests__/site-text.test.ts`

**Interfaces:**
- Consumes: Task 5 の `listReports`・`resolveReport`

- [ ] **Step 1: 失敗するテストを書く**：`ReportSection` が通報を「◯年卒の掲示板・日付・本文」で並べ、「書き込みを消す」で `resolveReport(id, true)`、「そのままにする」で `resolveReport(id, false)` を呼ぶ。通報が無いときは「通報はありません」。`siteTextDefaults.privacy` に「近況」「掲示板」「同じ卒業年」「登録を消すと」の語が入る
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/admin-sections.test.tsx __tests__/site-text.test.ts` / Expected: FAIL
- [ ] **Step 3: 作る**：`admin/index.tsx` に通報の節を足す。個人情報の扱いの初めの文章に、近況と掲示板（読めるのは同じ卒業年の承認済みの会員と会長、登録を消すと近況は消え書き込みは「消されました」になる、週1回のメールは止められる）を足す。手順書に「通報の見方」「独自のアドレス（ドメイン）と SES の手順（家でやる）」を足す。`CLAUDE.md` に掲示板の判定の場所（`board-logic.ts`）を1行
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest && npx tsc --noEmit` / Expected: 全部 PASS
- [ ] **Step 5: コミット** — `git commit -m "管理画面の通報、個人情報の扱いと手順書に掲示板を足す"`

### Task 8: 権限の確認（check-auth）と sandbox での確認

**Files:**
- Modify: `scripts/check-auth.ts`

- [ ] **Step 1: 確認の項目を足す**（`checkBoard(stamp, password)` を作り `main` から呼ぶ。試験用のユーザーは今の `checkMembers` と同じ作り方・消し方）。ユーザー：2008年の承認済み A・B、1995年の承認済み C、承認待ち P。確かめること：
  - P の `listBoard`・`createBoardPost`・`saveMyNote` は断られる（`recordDenied`）
  - A が書いた書き込みを B は読め、C の `listBoard` には出ない（C が `gradYear: 2008` を頼んでも 1995 年が返る）
  - B は A の書き込みを消せない（`notAllowed`）、A は消せて「消されました」になる
  - 会員が `BoardPost`・`BoardReport` の表を直接読めない・作れない（`client.models.BoardPost.list` などが断られる）
  - C の近況は A の会員の一覧に出ない。B の近況は A の一覧に出る
  - 承認を取り消した B の書き込みが「消されました」になり、B の `listBoard` は断られる
  - A を退会させると、A の書き込みが「消されました」になる
- [ ] **Step 2: sandbox に出して確かめる**（家の PC で実行。AWS の SSO が要る）
  Run: `$env:AWS_PROFILE='alumni-sb-admin'; npx ampx sandbox --once` のあと `npx tsx scripts/check-auth.ts`
  Expected: すべて「期待どおり」、試験用のユーザーとデータが消えている
- [ ] **Step 3: コミット** — `git commit -m "権限の確認に掲示板と近況を足す"`

---

## 人の手でやること（コードの外）

1. **独自のアドレス（ドメイン）を取る**（会長が名前と取り先を決める：設計書 8）。取ったら、Amplify Hosting の main の環境変数に `MAIL_DOMAIN` を入れ、`npx ampx sandbox secret set ADMIN_NOTIFY_EMAIL`（sandbox）と Amplify の Secrets（本番）に会長の通知先を入れる
2. **SES の本番の申請**（sandbox の解除）：AWS のコンソールの SES → 「Get set up」→「Request production access」。用途は「同窓会の会員に、本人が選んだ週1回の知らせを送る。宛先は登録した本人のみ」。審査に数日
3. ドメインが決まるまでは、週1回のメールと通報の知らせは送られない（`'skipped'`）。それ以外の機能は使える
