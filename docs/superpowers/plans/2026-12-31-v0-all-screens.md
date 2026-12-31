# 全画面を図面風に揃える 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** v0 の見本（図面風）をトップと誰でも見られるページに取り込み、ログイン後の画面も同じ決まりで揃え、昔の写真をトップに載せる。あわせて、今後 AI のエージェントが安全に直せるよう、色・文章・決まりを1か所にまとめてテストで守る。

**Architecture:** トップは今どおり DOM の部品（`src/v0/HomePage.tsx`、`'use dom'`）で、欄ごとに `src/v0/home/` へ分ける。ほかの画面は React Native のまま、誰でも見られるページ用の枠 `PublicPage` と、ログイン後の下のメニュー `MemberNav` を足す。色などの値は `src/hp/theme.ts`、短い文章は `src/hp/content.ts` に置き、テストで散らばりを防ぐ。

**Tech Stack:** Expo SDK 58（expo-router）、React Native / react-native-web、DOM の部品は Tailwind CSS v4、Jest + jest-expo、TypeScript。

**Spec:** `docs/superpowers/specs/2026-12-31-v0-all-screens-design.md`

**v0 の見本のコード：** `.superpowers/v0-all-screens/`（git の対象外。`components/home-page.tsx`・`components/page-shell.tsx`・`components/simple-body.tsx`・`app/*/page.tsx`・`globals.css`）。見た目の手本としてだけ読む。v0 の画像（`public/images/`）は使わない。

## Global Constraints

- UI の文言は日本語。卒業生の名前・顔を誰でも見られるページに出さない。「0件」や％を出さない
- 見た目は v0、中身と文言は今のアプリの事実どおり。決めていない約束（「返事の目安 数日以内」「約30秒」「改訂 2026.12」など）は書かない
- 地は白にごく薄い方眼、線と文字は紺 #1F3A93。オレンジ #F39800 はその画面でいちばん押してほしいボタン1つだけ。オレンジの上の文字は濃い紺 #14254F
- 見出し・本文とも Zen Kaku Gothic New（Web）、数字は等幅（JetBrains Mono）。Expo Go では代わりの書体でよい
- 枠は角の無い2pxの紺の線。文字は16px以上（小さな説明も14px以上）。押せるものは高さ44px以上
- 色の値は `src/hp/theme.ts` だけ（DOM の部品が使う `src/v0/global.css` の `@theme` は、theme.ts と同じ値であることをテストで守る）
- 短い文章（導入文・要点の表・登録すると使えること・これからの道のり・メニュー・トップの見出し）は `src/hp/content.ts` だけ
- 作らない：「集まりを呼びかける」「手元の写真を送る」の画面と、そこへのボタン・メニュー（`/gatherings`・`/photos/send`）
- 元の写真はリポジトリに入れない。縮小・切り抜きしたものだけを `assets/hp/` に入れる
- テストは `npx jest`、型は `npx tsc --noEmit`。どちらも通してからコミット
- ブランチ `docs/v0-all-screens`。main に直接 push しない

## Review Focus

1. ログインしたが承認待ちの人がログイン後の画面を開く → 下のメニューは出ず、今どおり「承認をお待ちください」が見える（Task 7 のテスト）
2. 承認された会員（会長でない）→ 下のメニューに「管理画面」が出ない。会長には出る（Task 7）
3. 昔の写真が0枚 → 「昔の写真」の小見出しも「募集中」の枠も出ない（Task 5）
4. ログイン中に誰でも見られるページを開く → 上の帯の右は「登録」ではなく「自分の情報」（Task 6）
5. Expo Go（ネイティブ）で、Web 専用の書き方（方眼の背景・Web フォント）が落ちる原因にならない（Task 6・7 で `Platform.OS === 'web'` のときだけ使い、テストで native 側の描画を確かめる）

---

### Task 1: 色の値を theme.ts の1か所にまとめる

**Files:**
- Modify: `src/hp/theme.ts`, `src/v0/global.css`, `src/components/ui.tsx`, `src/app/_layout.tsx`, `src/v0/HomePage.tsx`
- Test: `__tests__/theme.test.ts`

**Interfaces:**
- Produces: `COLORS`（既存の鍵に加え `deepNavy: '#14254F'`, `paleNavy: '#EEF1F9'`, `danger: '#B03A2E'`, `line: '#BBBBBB'`, `rule: '#DDDDDD'`, `white: '#FFFFFF'`、`onOrange` は `'#14254F'` に変更）、`GRID = { major: 'rgba(31,58,147,0.09)', minor: 'rgba(31,58,147,0.04)', majorSize: 120, minorSize: 24 }`、`SIZES = { body: 16, small: 14, tap: 44, border: 2, maxWidth: 1240 }`、`FONTS = { web: "'Zen Kaku Gothic New', sans-serif", mono: "'JetBrains Mono', ui-monospace, monospace", cssImport: '<Google Fonts の @import の URL>' }`
- Tailwind の色の名前（`global.css` の `@theme`）：`--color-navy`, `--color-deep-navy`, `--color-orange`, `--color-pale-navy`, `--color-danger`, `--color-white`。以後 DOM の部品は `text-navy` `bg-orange` のように書く

- [ ] **Step 1: 失敗するテストを書く**（`__tests__/theme.test.ts` に追加）
  - `it('色の値（#RGB・#RRGGBB）は theme.ts と global.css の @theme だけに書く')`：`src/` の `.ts`・`.tsx`・`.css` を全部読み、コメントを除いた中に `/#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?\b/` があるファイルの一覧が `['src/hp/theme.ts', 'src/v0/global.css']` と等しい
  - `it('global.css の @theme の色は theme.ts と同じ')`：`--color-navy` が `COLORS.navy`、`--color-deep-navy` が `COLORS.deepNavy`、`--color-orange` が `COLORS.orange`、`--color-pale-navy` が `COLORS.paleNavy`、`--color-danger` が `COLORS.danger`、`--color-white` が `COLORS.white`（大文字小文字は区別しない）
  - 既存の明るさの差の表に `['濃い紺の文字・オレンジ地', COLORS.deepNavy, COLORS.orange]` と `['危険の色・白地', COLORS.danger, COLORS.bg]` を足す
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/theme.test.ts` / Expected: FAIL（ui.tsx・_layout.tsx・HomePage.tsx に色の値がある、@theme が無い）
- [ ] **Step 3: theme.ts に値を足し、ほかのファイルの色の値を置き換える**。ui.tsx と _layout.tsx は `COLORS` を読む。HomePage.tsx は `text-[#1F3A93]` → `text-navy` などに置き換え、`FONT_CSS` の中の色は `GRID`・`COLORS` から組み立てる。見た目は変えない
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` と `npx tsc --noEmit` / Expected: すべて PASS、型の誤り0
- [ ] **Step 5: コミット** — `git commit -m "色の値を theme.ts の1か所にまとめ、ほかに書いたら失敗するテストを足す"`

### Task 2: 短い文章を content.ts にまとめる

**Files:**
- Create: `src/hp/content.ts`
- Test: `__tests__/content.test.ts`

**Interfaces:**
- Produces（型と鍵の名前はこのとおり）:
  - `type Fact = { label: string; value: string }`
  - `type PublicPageKey = 'about' | 'subsidy' | 'privacy' | 'contact' | 'join' | 'install' | 'login' | 'register' | 'forgot' | 'notices'`
  - `PUBLIC_PAGES: Record<PublicPageKey, { title: string; lead: string; facts: Fact[] }>`
  - `PUBLIC_NAV: { label: string; href: string }[]`（掲示板 `/board`・お知らせ `/notices`・同窓会について `/about`）と `PUBLIC_NAV_CTA = { signedOut: { label: '登録', href: '/register' }, signedIn: { label: '自分の情報', href: '/me' } }`
  - `MEMBER_NAV: { key: 'board' | 'members' | 'notices' | 'me' | 'admin'; label: string; href: string }[]`（掲示板 `/board`・会員の一覧 `/members`・お知らせ `/notices`・自分の情報 `/me`・管理画面 `/admin`）
  - `HOME`：トップの見出しと決まった文言（`heroTitle: 'おかえり、経営工学の仲間へ'`、`heroFacts: Fact[]`＝名称／対象／会費／入力（今のトップの表と同じ値）、各欄の見出し、ボタンの文言、`steps`＝今の3ステップ、`uses`、`roadmap`、`board`、`oldPhotosTitle: '昔の写真'`、`currentPhotosTitle: 'いまのキャンパス'`、`creditPrefix: '出典：'`）
  - `HOME.uses: { title: string; body: string; href: string }[]` ＝「掲示板で話す」（/board）・「お知らせ」（/notices）・「集まりへの補助」（/subsidy）の3つ
  - `HOME.roadmap: { title: string; body: string; when: 'いま' | 'これから' }[]` ＝「AIと一緒に作る」（いま）・「AIが事務を手伝う」（これから）・「AIが運営する同窓会」（これから）。本文は v0 の文を下敷きに、これからの2つは「目指しています」で終える
  - `HOME.aiTitle = 'AIと一緒に作り、AIが運営する同窓会へ'`
  - `HOME.board = { title: '卒業年の掲示板', body: string }`：「登録して承認された会員が、このアプリの中で使えます。書き込みには名前・卒業年・ゼミが出ます。」の趣旨
- 公開ページの文言（事実だけ。`title` は今の画面の題と同じ）:
  - about：lead「法政大学 工学部経営工学科と理工学部経営システム工学科の卒業生の集まりです。卒業生は全員が会員です。」 facts：対象＝全卒業生・在学生、会費＝無料、活動＝ネットが中心
  - subsidy：lead「卒業生どうしの集まりに、同窓会から補助を出します。」 facts：補助＝1人1,000円、数え方＝実際に来た人数
  - privacy：lead「登録していただいた内容の扱いです。」 facts：見られる人＝承認された会員と会長、名前の公開＝選んだ方だけ
  - contact：lead「同窓会への質問や相談を送れます。返事は、入れていただいたメールアドレスに送ります。」 facts：返事＝会長から
  - join：lead「アプリづくりに参加する人を募集しています。学生も歓迎です。」 facts：作り方＝AI と一緒に、コード＝GitHub で公開
  - install：lead「スマホのホーム画面に置くと、アプリのように開けます。」 facts：なし（空の配列）
  - login／forgot：lead は今の画面の説明文、facts はなし
  - register：lead「連絡先を同窓会に知らせるための登録です。会長が卒業生であることを確かめて、承認します。」 facts：会費＝無料、入力＝メール・名前・卒業年、承認＝会長が確かめます
  - notices：lead「同窓会からのお知らせです。」 facts：なし

- [ ] **Step 1: 失敗するテストを書く**（`__tests__/content.test.ts`）
  - `it('登録すると使えることに、まだ無い機能を載せない')`：`HOME.uses` の title に「集まりを呼びかける」が無く、href に `/gatherings`・`/photos/send` が無い
  - `it('道のりの2つ目と3つ目は「これから」')`：`HOME.roadmap.map(r => r.when)` が `['いま', 'これから', 'これから']`
  - `it('決めていない約束を書かない')`：content.ts の全文字列をつないだものに「数日以内」「約30秒」「改訂」「連絡アプリ」「名前の代わり」が含まれない
  - `it('3ステップに1人1,000円の補助がある')`：`HOME.steps` のどれかに「1,000円」が含まれる
  - `it('メニューに写真を送る画面が無い')`：`PUBLIC_NAV` と `MEMBER_NAV` の href に `/photos/send`・`/gatherings` が無い
  - `it('「0件」や％を書かない')`：全文字列に `/0件|％|%/` が無い
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/content.test.ts` / Expected: FAIL（content.ts が無い）
- [ ] **Step 3: `src/hp/content.ts` を上の Interfaces どおりに書く**
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` と `npx tsc --noEmit` / Expected: PASS
- [ ] **Step 5: コミット** — `git commit -m "HP の短い文章を content.ts にまとめる"`

### Task 3: トップを欄ごとのファイルに分ける（見た目は変えない）

**Files:**
- Modify: `src/v0/HomePage.tsx`（`'use dom'` の入口。欄を並べるだけ）
- Create: `src/v0/home/parts.tsx`（`DimensionLine`, `Section`, `LineButton`, `RegisterButton` など共通の小部品）と、欄ごとのファイル `src/v0/home/Hero.tsx`, `Steps.tsx`, `Now.tsx`, `Notices.tsx`, `Campus.tsx`, `AiStory.tsx`, `Sns.tsx`, `History.tsx`, `More.tsx`, `Footer.tsx`, `StickyBar.tsx`
- Modify: `__tests__/v0-rules.test.ts`

**Interfaces:**
- Consumes: Task 1 の Tailwind の色の名前、Task 2 の `HOME`
- Produces: 各欄は `export function <名前>(props: { ... }): JSX.Element`。props は `HomePageProps` から必要なものだけ受け取る。`'use dom'` は `HomePage.tsx` の1行目だけ

- [ ] **Step 1: テストを直す**（`__tests__/v0-rules.test.ts`）
  - 今は `src/v0/HomePage.tsx` 1つを読んでいる。`src/v0/HomePage.tsx` と `src/v0/home/*.tsx` をつないだ文字列を読むように変える（「1行目が use dom」と「既定で書き出す」だけは HomePage.tsx 単独で見る）
  - 追加 `it('トップの部品の中に日本語の文章を書かない（content.ts から読む）')`：HomePage.tsx と `src/v0/home/*.tsx` からコメントを除いた中に `/[ぁ-んァ-ヶ一-龠]/` が無い
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/v0-rules.test.ts` / Expected: 日本語のテストが FAIL
- [ ] **Step 3: 欄ごとに分け、文言を `HOME` から読む**。見出し・ボタン・表の値はすべて content.ts に移す
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` と `npx tsc --noEmit` / Expected: PASS
- [ ] **Step 5: 見た目が変わっていないことを撮影で確かめる** — `npx expo start --web --port 8081` を起動し、スマホ幅とPC幅でトップを撮影して分ける前と比べる（撮影は `scripts/screenshots.sh` の手順）
- [ ] **Step 6: コミット** — `git commit -m "トップを欄ごとのファイルに分け、文言を content.ts から読む"`

### Task 4: 昔の写真を取り込む

**Files:**
- Create: `assets/hp/old-*.jpg`（14枚）、`assets/hp/now-crossing.jpg`（1枚）
- Modify: `src/hp/photos.ts`, `src/v0/types.ts`, `src/hp/homeSections.ts`, `src/app/index.tsx`
- Test: `__tests__/photos.test.ts`（新規）、`__tests__/home-sections.test.ts`

**Interfaces:**
- Produces:
  - `photos.ts`：`export type OldPhoto = Photo & { decade: string; credit: string }`、`export const OLD_PHOTOS: OldPhoto[]`
  - `types.ts`：`export type HomeOldPhoto = HomePhoto & { decade: string; credit: string }`、`HomePageProps` に `oldPhotos: HomeOldPhoto[]` を足す
  - `homeSections(p)` の戻り値に `oldPhotos: boolean`（`p.oldPhotos.length > 0`）を足し、引数の Pick に `'oldPhotos'` を足す
- 写真の元：`C:\Users\hozak\Desktop\昔の写真\` と `一覧.txt`（1行「ファイル名｜年代｜説明｜出典」）。並びは一覧の順。年代・説明・出典は一覧の文字そのまま
- 加工：14枚は下の印刷された説明の帯を切り落とす（下から見て、ほぼ白い行が続く所の上で切る）。縮小はしない（元が横350px前後のため）。品質80の JPEG。ファイル名は `old-01.jpg`〜`old-14.jpg`（一覧の順）。`484338666_...jpg` は横1200pxに縮小して `now-crossing.jpg` とし、`SEASON_PHOTOS` の最後に「キャンパス近くの交差点とジョナサン」として足す
- 加工の道具：この端末の Python は動かない。node から Edge（`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`）を playwright-core で開き、canvas で切り抜く使い捨ての作業スクリプトを、リポジトリの外（作業用のフォルダ）に置いて使う。スクリプトはコミットしない

- [ ] **Step 1: 失敗するテストを書く**
  - `__tests__/photos.test.ts`：`it('昔の写真には説明・年代・出典がある')`（`OLD_PHOTOS` が14枚で、全部の caption・decade・credit が空でない）、`it('『経営工学科の半世紀』の写真には出典が入る')`（全部の credit が `『経営工学科の半世紀』`）、`it('並びは古い順の一覧どおり')`（先頭の decade が `'1964年'`、2番目が `'1980年代'`、3番目が `'2000年代'`）
  - `__tests__/home-sections.test.ts`：`it('昔の写真が0枚なら欄を出さない')`（`homeSections({ ..., oldPhotos: [] }).oldPhotos === false`）と、1枚あれば true
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/photos.test.ts __tests__/home-sections.test.ts` / Expected: FAIL
- [ ] **Step 3: 写真を加工して `assets/hp/` に置き、`OLD_PHOTOS` と型・`homeSections`・`index.tsx`（`oldPhotos={OLD_PHOTOS.map(...)}`）を足す**。切り抜いた14枚は1枚ずつ目で見て、説明の帯が残っていないこと・写真が欠けていないことを確かめる
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` と `npx tsc --noEmit` / Expected: PASS
- [ ] **Step 5: コミット** — `git add assets/hp/old-*.jpg assets/hp/now-crossing.jpg ...` → `git commit -m "昔の写真（『経営工学科の半世紀』）を取り込む"`

### Task 5: トップに v0 の見た目と新しい欄を入れる

**Files:**
- Modify: `src/v0/HomePage.tsx`, `src/v0/home/*.tsx`
- Create: `src/v0/home/Uses.tsx`, `src/v0/home/BoardIntro.tsx`, `src/v0/home/Roadmap.tsx`
- Test: `__tests__/v0-rules.test.ts`, `__tests__/index.test.tsx`

**Interfaces:**
- Consumes: `HOME`（Task 2）、`oldPhotos` と `homeSections().oldPhotos`（Task 4）
- 欄の並び（上から）：迎え（Hero、要点の表つき）→ 紹介文 → 参加は3ステップ（流れ図）→ 登録すると使えること（Uses）→ 新しいお知らせ → 卒業年の掲示板（BoardIntro）→ いまの動き → キャンパスの季節（いまのキャンパス＋昔の写真）→ AIと一緒に作り、AIが運営する同窓会へ（aiStory の文章＋Roadmap）→ SNS → 学科の50年 → そのほか → 下の帯 → 下に出る登録の帯
- 見た目の手本：`.superpowers/v0-all-screens/components/home-page.tsx` の同じ名前の欄（`JoinFrame`, `Board`, `Campus`, `PhotoGrid`, 道のりの `stages`）。文言は手本でなく `HOME` を使う
- 昔の写真：写真・年代（等幅）・説明・「出典：『経営工学科の半世紀』」。手本の「募集中」の枠と「手元の写真を送る」は作らない。写真の枠は元の大きさを超えて引き伸ばさない（PC でも1枚の幅は最大360px）
- 道のり：`when` が「これから」の段は、破線の枠と「これから」の小さな札で、今できることと見分けがつくようにする

- [ ] **Step 1: 失敗するテストを書く**
  - `v0-rules.test.ts`：`it('募集中の枠と写真を送る画面へのリンクを作らない')`（部品の文字列に `/photos/send`・`/gatherings`・`募集中` が無い）、`it('昔の写真は homeSections で出すかを決める')`（`sections.oldPhotos` を参照している）
  - `index.test.tsx`：`it('トップに昔の写真を渡す')`（`HomePage` に渡した `oldPhotos` が14件で、先頭の decade が `'1964年'`）
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/v0-rules.test.ts __tests__/index.test.tsx` / Expected: FAIL
- [ ] **Step 3: 欄を作り、手本の見た目に揃える**
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` と `npx tsc --noEmit` / Expected: PASS
- [ ] **Step 5: 撮影で確かめる** — スマホ幅・PC幅でトップ全体を撮影し、欄の並び、昔の写真の出典、道のりの「これから」、オレンジが各欄1つまで、を目で確かめる
- [ ] **Step 6: コミット** — `git commit -m "トップに v0 の見た目と、登録すると使えること・掲示板・昔の写真・道のりの欄を入れる"`

### Task 6: 誰でも見られるページを共通の枠に揃える

**Files:**
- Create: `src/components/PublicPage.tsx`, `src/components/webStyle.ts`
- Modify: `src/app/_layout.tsx`, `src/app/about.tsx`, `subsidy.tsx`, `privacy.tsx`, `contact.tsx`, `join.tsx`, `install.tsx`, `login.tsx`, `register.tsx`, `forgot.tsx`, `src/app/notices/index.tsx`, `src/app/notices/[id].tsx`, `src/components/ui.tsx`
- Test: `__tests__/public-page.test.tsx`（新規）、既存の `hp-pages.test.tsx` などで落ちたものの直し

**Interfaces:**
- Consumes: `PUBLIC_PAGES`, `PUBLIC_NAV`, `PUBLIC_NAV_CTA`（Task 2）、`COLORS`・`GRID`・`SIZES`・`FONTS`（Task 1）、`getSession()`（`src/auth.ts`）
- Produces:
  - `export function PublicPage(props: { page: PublicPageKey; children: ReactNode }): JSX.Element`：上の帯（左に `SITE` の短い名前で `/` へ、右に `PUBLIC_NAV` と、ログイン状態で `PUBLIC_NAV_CTA` の signedOut/signedIn を出し分け）→ パンくず「トップ ＞ 題」→ 題・導入文・要点の表（facts が空なら表を出さない）→ 中身 → 下の帯（問い合わせ・個人情報の扱い）
  - `export function publicCta(signedIn: boolean): { label: string; href: string }`（テストする純粋な関数）
  - `webStyle.ts`：`export const gridBackground: ViewStyle`（`Platform.OS === 'web'` のときだけ方眼の背景、それ以外は白）と、Web で一度だけ `FONTS.cssImport` を読み込む `ensureWebFonts(): void`
  - `_layout.tsx`：上の11画面は `headerShown: false`（PublicPage が帯を出すため）
  - `ui.tsx` の見た目：ボタンは角の無い2pxの紺の枠（主ボタンは紺の塗り、`primary` はオレンジ地に濃い紺の文字）、`danger` は白地に危険の色の枠と文字、入力欄は角の無い1pxの線
- 見た目の手本：`.superpowers/v0-all-screens/components/page-shell.tsx` と `simple-body.tsx`

- [ ] **Step 1: 失敗するテストを書く**（`__tests__/public-page.test.tsx`）
  - `it('ログインしていなければ右は「登録」、していれば「自分の情報」')`：`publicCta(false)` が `{ label: '登録', href: '/register' }`、`publicCta(true)` が `{ label: '自分の情報', href: '/me' }`
  - `it('題・導入文・要点の表を出す')`：`<PublicPage page="subsidy">` を描くと「集まりへの補助」「1人1,000円」が見える
  - `it('要点が無いページは表を出さない')`：`page="install"` で表（testID `facts`）が無い
  - `it('写真を送る・集まりを呼びかけるへのリンクが無い')`
  - `it('ネイティブでも描ける')`：`Platform.OS` を `'ios'` にして描いても落ちず、方眼の背景の値が使われない
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/public-page.test.tsx` / Expected: FAIL
- [ ] **Step 3: `PublicPage` と `webStyle.ts` を作り、11画面を `<PublicPage page="...">` で包む。`ui.tsx` の見た目を変える**。各画面の中身と動き（入力・送信・リンク）は変えない
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` と `npx tsc --noEmit` / Expected: PASS（既存のテストが文言や見た目の都合で落ちたら、動きを変えずにテストを直す。直した理由をコミットに書く）
- [ ] **Step 5: 撮影で確かめる** — 11画面をスマホ幅・PC幅で撮影し、帯・パンくず・表・ボタンが揃っていることを確かめる
- [ ] **Step 6: コミット** — `git commit -m "誰でも見られるページを図面風の共通の枠に揃える"`

### Task 7: ログイン後の画面に下のメニューを付け、見た目を揃える

**Files:**
- Create: `src/components/MemberNav.tsx`, `src/memberNav.ts`
- Modify: `src/app/_layout.tsx`, `src/app/board.tsx`, `board-year.tsx`, `board-write.tsx`, `members.tsx`, `me.tsx`, `src/app/admin/index.tsx`
- Test: `__tests__/member-nav.test.tsx`（新規）

**Interfaces:**
- Consumes: `MEMBER_NAV`（Task 2）、`loadBoardAccess(forceRefresh: boolean): Promise<BoardAccess>`（`src/boardAccess.ts`。`{ kind: 'ok', viewer: { isAdmin } }` が承認済み）、`ui.tsx` の新しい見た目（Task 6）、`gridBackground`（Task 6）
- Produces:
  - `src/memberNav.ts`：`export function memberNavItems(access: BoardAccess): typeof MEMBER_NAV`（`kind !== 'ok'` なら空の配列、`isAdmin` でなければ `admin` を除く）
  - `MemberNav.tsx`：`export function MemberNav(props: { current: 'board' | 'members' | 'notices' | 'me' | 'admin' }): JSX.Element | null`。画面の下に固定。今いる画面は太字と上の線で示す。項目が空なら何も描かない。アイコンは使わず文字だけ
  - 6画面の Stack の見出しは残し、見出しの見た目（白地・紺の太字・下の線）を `_layout.tsx` の `screenOptions` で揃える。各画面の一番下に `<MemberNav current="...">` を置き、中身が隠れないよう下の余白を取る

- [ ] **Step 1: 失敗するテストを書く**（`__tests__/member-nav.test.tsx`）
  - `it('承認待ち・未ログインには出さない')`：`memberNavItems({ kind: 'waiting' })` と `memberNavItems({ kind: 'signedOut' })` が `[]`
  - `it('承認された会員には管理画面を出さない')`：`{ kind: 'ok', viewer: { isAdmin: false, ownYear: 2008 } }` の key が `['board', 'members', 'notices', 'me']`
  - `it('会長には管理画面も出す')`：`isAdmin: true` で key の最後が `'admin'`
  - `it('今いる画面が分かる')`：`<MemberNav current="members">` を描くと「会員の一覧」の項目が選ばれた状態（`accessibilityState.selected === true`）
  - `it('ネイティブでも描ける')`：`Platform.OS = 'ios'` で落ちない
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/member-nav.test.tsx` / Expected: FAIL
- [ ] **Step 3: `memberNavItems` と `MemberNav` を作り、6画面に置く。見出しの見た目を揃える**
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` と `npx tsc --noEmit` / Expected: PASS
- [ ] **Step 5: 撮影で確かめる** — sandbox にダミーの会員を入れ（`.superpowers/seed/seed-board.ts`）、会員と会長でログインして6画面をスマホ幅・PC幅で撮影。終わったら `.superpowers/seed/clean-board.ts` で消す
- [ ] **Step 6: コミット** — `git commit -m "ログイン後の画面に下のメニューを付け、見た目を図面風に揃える"`

### Task 8: デザインの決まりを文書にする

**Files:**
- Create: `docs/design-rules.md`
- Modify: `CLAUDE.md`, `docs/v0の使い方.md`
- Test: `__tests__/design-rules-doc.test.ts`（新規）

**Interfaces:**
- Consumes: Task 1〜7 で決まった名前（`theme.ts` の鍵、`content.ts` の鍵、`PublicPage`、`MemberNav`、`src/v0/home/`）

- [ ] **Step 1: 失敗するテストを書く**（`__tests__/design-rules-doc.test.ts`）
  - `it('決まりの文書がある')`：`docs/design-rules.md` があり、「src/hp/theme.ts」「src/hp/content.ts」「assets/hp/」「エージェント」を含む
  - `it('CLAUDE.md から決まりの文書を指す')`：CLAUDE.md に `docs/design-rules.md` が含まれる
- [ ] **Step 2: 失敗を確かめる** — Run: `npx jest __tests__/design-rules-doc.test.ts` / Expected: FAIL
- [ ] **Step 3: 文書を書く**。中身：色・文字・線・使わない飾り（設計書の一覧）、文言の決まり（日本語・事実だけ・名前を出さない・「0件」や％を出さない）、文章と写真の置き場所と直す人の表（content.ts＝エージェント可／管理画面の「HP の文章」＝会長／写真＝会長、エージェントは足さない）、部品の置き場所（トップは `src/v0/home/`、公開ページは `PublicPage`、ログイン後は `MemberNav`）、確かめ方（`npx jest`・`npx tsc --noEmit`・撮影）。CLAUDE.md の「HP のトップ」の行の近くに1行で指す。`docs/v0の使い方.md` の冒頭に「2026-12-31 以降の改善は v0 でなく、リポジトリの決まりに沿って行う」と1行足す
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` と `npx tsc --noEmit` / Expected: PASS
- [ ] **Step 5: コミット** — `git commit -m "デザインの決まりを docs/design-rules.md にまとめ、CLAUDE.md から指す"`

---

## 最後の確認（全タスクの後）

- Run: `npx jest` / Expected: すべて PASS
- Run: `npx tsc --noEmit` / Expected: 誤り0
- 全画面（18画面）をスマホ幅・PC幅で撮り直し、`C:\Users\hozak\Desktop\v0-素材\after\` に置く（会長に見てもらう用）
- PR を作る（`H-ITSANDBOX/alumni-app`、ブランチ `docs/v0-all-screens` → main）。説明に「家でやること：iPhone の実機（Expo Go）でトップ・公開ページ・掲示板・下のメニューを確かめる」を書く。マージと本番への反映は会長の確認のあと
