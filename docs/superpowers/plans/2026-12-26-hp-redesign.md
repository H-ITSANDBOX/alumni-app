# HP（トップページ）の作り直し 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** トップを「写真で迎えて、動きで誘う」作りに変え、法政のオレンジと紺、AIと一緒に作る欄と仲間の募集、学科の50年、ホーム画面に置ける HP（PWA）を入れる。

**Architecture:** 今の Expo アプリ（`src/app/`）の中で作る。トップページの見た目は v0 が作った React + Tailwind の部品（`src/v0/HomePage.tsx`、`'use dom'`）を Expo の DOM components で埋め込み、`src/app/index.tsx` がデータを読んで props で渡す。どの欄を出すかの判断は `src/hp/` の普通の関数にする。文章は今の SiteText（キーは自由な文字列）に 3 つ足し、写真はコードの一覧（`src/hp/photos.ts`）に入れる。

**Tech Stack:** Expo SDK 58 / DOM components（react-native-webview 14）/ Tailwind CSS 4（@tailwindcss/postcss）/ / expo-router / React Native 0.88 / react-native-web、Jest 30 + jest-expo + @testing-library/react-native 14（`await render`）、TypeScript ~6.0。

**Spec:** `docs/superpowers/specs/2026-12-26-hp-redesign-design.md`

## Global Constraints

- UI の文字はすべて日本語。「入会」という言葉は使わない（今のテストが確かめている）。
- だれでも見られるページに、卒業生の名前・連絡先・顔が分かる写真を出さない。
- 「0件」など件数を出さない。％や差分などの生の数字を出さない。
- 色：紺 `#1F3A93`、オレンジ `#F39800`。オレンジは大事なボタン（「無料・1分で登録」「仲間になる（学生も歓迎）」）・バッジ・大事な数字だけ。ほかのボタンは紺。
- オレンジの上の文字は白にしない（濃い色）。
- 文字は 16px 以上（小さな説明も 14px 以上）。押せるものは高さ 44px 以上。明るさの差は WCAG AA（普通の文字 4.5 以上、大きな文字 3 以上）。
- 1 つの欄に、オレンジのボタンは 1 つまで。ボタン・写真に `accessibilityLabel`。
- 中身は最大 720px の中央寄せ。迎えの写真だけ横幅いっぱい。
- 新しく入れてよいのは `react-native-webview`（`npx expo install`）、`tailwindcss`・`@tailwindcss/postcss`・`postcss`（devDependencies）だけ。試しのブランチ `spike/v0-dom`（d3f81bf）に動いた設定がある。
- v0 の部品と約束した props（`HomePageProps`）は `docs/v0-prompts/top-page.md` と設計書 12 章のとおり。名前を変えない。
- v0 の部品の中では、Next.js 専用のもの・shadcn/ui・アイコンのライブラリを使わない。
- リポジトリは公開。紙の資料の画像は入れない。
- テストは `npx jest`、型は `npx tsc --noEmit`。

## Review Focus

1. 年表の文章の書き方の揺れ（全角「｜」と半角「|」、前後の空白、空行、区切りの無い行）→ 読める行だけ出し、壊れない（Task 2 のテスト）。
2. ログイン状態を調べられない（通信できない）とき → ログインしていない扱いで、トップは普通に出る（Task 3 のテスト）。v0 の部品が Next.js 専用のものや絵文字を持ち込む → 取り込み時に落とす（Task 4 のテスト）。
3. 新しい 3 つの文章を読めないとき → 初期の文章が出る。`timeline` は空なので年表は出ない（Task 3 のテスト）。
4. 幅 320px の狭いスマホ → 3 ステップは縦並びで、文字が切れない（Task 7 の撮影）。
5. 問い合わせに `topic` が無い・`join` 以外 → 本文は空。`join` のときだけ「【仲間になりたい】」が 1 回だけ入る（Task 5 のテスト）。

---

### Task 1: 色と大きさの決まり、共通の部品

**Files:**
- Create: `src/hp/theme.ts`, `src/hp/contrast.ts`
- Modify: `src/components/ui.tsx`
- Test: `__tests__/theme.test.ts`, `__tests__/ui-components.test.tsx`

**Interfaces:**
- Produces:
  - `COLORS = { navy: '#1F3A93', orange: '#F39800', onOrange: '#1A1A1A', text: '#222222', muted: '#555555', bg: '#FFFFFF', softNavy: '#EEF1FB', softOrange: '#FFF6E5' } as const`（`src/hp/theme.ts`）
  - `contrastRatio(fg: string, bg: string): number`（`src/hp/contrast.ts`、`#RRGGBB` を受け、WCAG 2 の計算式）
  - `PrimaryLinkButton({ href, label }: { href: Href; label: string })`（`ui.tsx`、オレンジ地・`COLORS.onOrange` の文字・角は丸い端・高さ 44 以上）
  - `Page` に省略できる `onScroll?: (y: number) => void` と `footer?: ReactNode` を足す。`footer` は ScrollView の外（画面の下）に出す。

- [ ] **Step 1: 失敗するテストを書く**

```ts
// __tests__/theme.test.ts
import { contrastRatio } from '../src/hp/contrast';
import { COLORS } from '../src/hp/theme';
it('白と黒の明るさの差は 21', () => expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 1));
it.each([
  ['紺の文字・白地', COLORS.navy, COLORS.bg],
  ['白の文字・紺地', COLORS.bg, COLORS.navy],
  ['濃い文字・オレンジ地', COLORS.onOrange, COLORS.orange],
  ['本文・白地', COLORS.text, COLORS.bg],
  ['薄い文字・白地', COLORS.muted, COLORS.bg],
  ['紺の文字・薄い紺地', COLORS.navy, COLORS.softNavy],
])('%s は 4.5 以上', (_n, fg, bg) => expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5));
it('白の文字・オレンジ地は 4.5 未満（使わない理由）', () => expect(contrastRatio('#FFFFFF', COLORS.orange)).toBeLessThan(4.5));
```

```tsx
// __tests__/ui-components.test.tsx
// PrimaryLinkButton：role link・名前が label、style に backgroundColor '#F39800' と minHeight >= 44
// Page：footer に渡したものが出る。ScrollView の scroll（contentOffset.y = 500）で onScroll(500) が呼ばれる
// ui の hint と date の fontSize が 14 以上、button と linkButton の minHeight が 44 以上
```

- [ ] **Step 2: 落ちることを確かめる** — Run: `npx jest __tests__/theme.test.ts __tests__/ui-components.test.tsx` / Expected: FAIL（モジュールが無い）
- [ ] **Step 3: 実装する** — `theme.ts`・`contrast.ts` を作る。`ui.tsx` は `#1F3A93` を `COLORS.navy` に置き換え、`hint`・`date` を 14、`button`・`linkButton` に `minHeight: 44`・`borderRadius: 999`（丸い端）・`buttonText` 16 にする。`PrimaryLinkButton` と `Page` の 2 つの props を足す。
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` / Expected: すべて PASS（今の 101 件も）
- [ ] **Step 5: コミット** — `git commit -m "HP の色と大きさの決まり、オレンジのボタン部品を追加"`

### Task 2: 年表の読み取り、写真の一覧、文章のキー

**Files:**
- Create: `src/hp/timeline.ts`, `src/hp/photos.ts`
- Modify: `src/siteTextDefaults.ts`, `src/site.ts`
- Test: `__tests__/timeline.test.ts`, `__tests__/site-text.test.ts`（足す）

**Interfaces:**
- Produces:
  - `type TimelineEntry = { year: string; event: string }`、`parseTimeline(text: string): TimelineEntry[]`
  - `type Photo = { source: ImageSourcePropType; caption: string }`、`HERO_PHOTO: Photo | null = null`、`SEASON_PHOTOS: Photo[] = []`、`TIMELINE_PHOTOS: Photo[] = []`（写真が届いたら足す。今は空）
  - `SiteTextKey` に `'now' | 'aiStory' | 'timeline'` を足す。ラベルは「いまの動き」「AIと一緒に作る同窓会」「学科の50年」
  - `SITE.githubUrl = 'https://github.com/H-ITSANDBOX/alumni-app'`

- [ ] **Step 1: 失敗するテストを書く**

```ts
// __tests__/timeline.test.ts
import { parseTimeline } from '../src/hp/timeline';
it('「年｜出来事」を1行ずつ読む', () =>
  expect(parseTimeline('1965｜工学部に経営工学科ができる\n2008|理工学部ができる')).toEqual([
    { year: '1965', event: '工学部に経営工学科ができる' },
    { year: '2008', event: '理工学部ができる' },
  ]));
it('前後の空白と空行は無視する', () =>
  expect(parseTimeline('\n  1990年代 ｜ 研究室が増える  \n\n')).toEqual([{ year: '1990年代', event: '研究室が増える' }]));
it('区切りが無い行・年か出来事が空の行は出さない', () =>
  expect(parseTimeline('区切りなし\n｜出来事だけ\n2000｜')).toEqual([]));
it('出来事の中の2つ目の区切りは出来事に残す', () =>
  expect(parseTimeline('2011｜A｜B')).toEqual([{ year: '2011', event: 'A｜B' }]));
it('空の文章は空の一覧', () => expect(parseTimeline('')).toEqual([]));
```

`site-text.test.ts` に足す：`SITE_TEXT_DEFAULTS.timeline === ''`、`now` に「言い出しっぺ」を含む、`aiStory` に「会長と AI」を含む、どれも「0件」を含まない。

- [ ] **Step 2: 落ちることを確かめる** — Run: `npx jest __tests__/timeline.test.ts __tests__/site-text.test.ts` / Expected: FAIL
- [ ] **Step 3: 実装する** — 区切りは最初の `｜` か `|`。初期の文章は設計書 6 章どおり：
  - `now`：「最初の言い出しっぺを待っています。同期やゼミで集まりたくなったら、登録して声をかけてください。」
  - `aiStory`：「この HP とアプリは、会長と AI が一緒に作り、運用しています。\n\n【最近 AI と作ったもの】\n・登録と承認の仕組み\n・スマホでのログイン\n・この HP」
  - `timeline`：`''`
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` / Expected: すべて PASS（管理画面の文章の一覧のテストが数で確かめていれば、3 つ増えた数に直す）
- [ ] **Step 5: コミット** — `git commit -m "年表の読み取り・写真の一覧・HP の文章のキーを追加"`

### Task 3: トップページの入れ物（アプリ側）と、仮の部品

**Files:**
- Create: `src/hp/homeSections.ts`, `src/v0/types.ts`, `src/v0/global.css`, `src/v0/HomePage.tsx`（仮。Task 4 で v0 のものに替える）, `src/css.d.ts`, `postcss.config.mjs`
- Modify: `src/app/index.tsx`, `package.json`
- Test: `__tests__/home-sections.test.ts`, `__tests__/index.test.tsx`（書き直し）

**Interfaces:**
- Consumes: Task 2 の `parseTimeline`・写真の一覧・SiteText キー・`SITE.githubUrl`、既存の `getSession()`・`listNotices()`・`getSiteText()`・`formatDate()`
- Produces:
  - `HomePageProps`（`src/v0/types.ts`、v0 への指示文の型をそのまま）
  - `homeSections(p: Pick<HomePageProps, 'timeline' | 'seasonPhotos' | 'instagramUrl'>): { timeline: boolean; seasonPhotos: boolean; instagram: boolean }`
  - `showRegisterBar(scrollY: number, signedIn: boolean): boolean`（y が 360 を超え、signedIn でないとき true）
  - `src/app/index.tsx`：文章 4 つ・お知らせ・ログイン状態を読み、`HomePage` に props を渡す。`go` は `router.push`、`openUrl` は `Linking.openURL`

- [ ] **Step 1: 失敗するテストを書く**
  - `home-sections.test.ts`：timeline 空 → false、写真 0 枚 → false、instagramUrl null → false、それぞれ中身があれば true。`showRegisterBar(500,false)` true、`(500,true)` false、`(100,false)` false
  - `index.test.tsx`（`../src/v0/HomePage` を jest.mock し、受け取った props を記録する）：
    - `it('文章4つを読んで渡す')`：getSiteText が intro・now・aiStory・timeline で呼ばれ、props.intro などに入る。timeline は parseTimeline 済みの一覧
    - `it('お知らせは新しい3件を日付つきで渡す')`
    - `it('お知らせを読めなければ error を渡す')`
    - `it('ログイン状態を調べられなければ signedIn は false')`
    - `it('go は画面の移動、openUrl は外のページを開く')`
- [ ] **Step 2: 落ちることを確かめる** — Run: `npx jest __tests__/home-sections.test.ts __tests__/index.test.tsx` / Expected: FAIL
- [ ] **Step 3: 実装する** — 部品と設定を入れる（`spike/v0-dom` を見てよい）。`src/css.d.ts` に `declare module '*.css';`。仮の `HomePage.tsx` は `'use dom'` で、props を素直に並べるだけ（見た目は凝らない。Task 4 で替える）。`homeSections` と `showRegisterBar` を使う。
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest`・`npx tsc --noEmit`・`npm run build:web` / Expected: すべて PASS、型のエラー 0、build 成功
- [ ] **Step 5: コミット** — `git commit -m "トップページを v0 の部品を埋め込める形にする（データの受け渡しと欄の判断）"`

### Task 4: v0 の部品の取り込み（v0 のコードが届いてから）

**前提：** 会長が v0 で作ったコードが、`C:\Users\hozak\Desktop\v0-export\` の zip か、リポジトリ `H-ITSANDBOX/alumni-v0` にある。無ければこの作業は止めて、会長に伝える。

**Files:**
- Modify: `src/v0/HomePage.tsx`（v0 の `components/home-page.tsx` に替える）、`src/v0/global.css`（書体の @import と、v0 が使う Tailwind の設定）
- Test: `__tests__/v0-rules.test.ts`

- [ ] **Step 1: 失敗するテストを書く** — `v0-rules.test.ts`：`src/v0/HomePage.tsx` の中身を文字列で読み、
  - 1 行目が `'use dom'`
  - `next/`・`@/components/ui`・`lucide-react` を含まない
  - 絵文字（`/\p{Extended_Pictographic}/u`）を含まない
  - `bg-gradient`・`linear-gradient` を含まない
  - `export default function HomePage` を含む
- [ ] **Step 2: 落ちることを確かめる** — 仮の部品のうちは通ってしまう場合は、v0 のコードをそのまま置いた状態で走らせ、落ちる所を確かめる
- [ ] **Step 3: 取り込む** — v0 のコードを読み、`'use dom'` を足し、Next.js 専用の書き方・使えない部品を直す。props は `HomePageProps` に合わせる（v0 が名前を変えていたら直す）。v0 の仮の画像は使わない
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest`・`npx tsc --noEmit`・`npm run build:web` / Expected: すべて PASS、build 成功
- [ ] **Step 5: コミット** — `git commit -m "v0 で作ったトップページを取り込む"`

### Task 5: 仲間の募集のページと、問い合わせへの引き継ぎ

**Files:**
- Modify: `src/app/join.tsx`, `src/app/contact.tsx`
- Test: `__tests__/join.test.tsx`（書き直し）, `__tests__/contact.test.tsx`（足す）

**Interfaces:**
- Consumes: Task 1 の `Page`・`PrimaryLinkButton`、Task 2 の `SITE.githubUrl`
- Produces: `/contact?topic=join` で本文の初めが `【仲間になりたい】\n` になる

- [ ] **Step 1: 失敗するテストを書く**

```tsx
// join
it('学生も歓迎と書いてある') // /学生/ が出る
it('同窓生であることの確認とは書かない') // /同窓生であることを確認/ が無い
it('申し込みは問い合わせから') // link「仲間になる（学生も歓迎）」の href が /contact?topic=join
it('コードを見る入り口がある') // 「コードを見る（GitHub）」
it('Facebook のメッセージで申し込むとは書かない') // /Facebook ページに、メッセージ/ が無い
// contact（useLocalSearchParams を jest.mock）
it('topic=join なら本文の初めに【仲間になりたい】が入る') // 本文の入力欄の value が '【仲間になりたい】\n'
it('topic が無い・ほかの値なら本文は空') // undefined と 'x' の2通り
```

- [ ] **Step 2: 落ちることを確かめる** — Run: `npx jest __tests__/join.test.tsx __tests__/contact.test.tsx` / Expected: FAIL
- [ ] **Step 3: 実装する** — `join.tsx` は `Page`・`ui` を使って書き直す。中身：作っているのは会長と AI／プログラムが書けなくても大丈夫／学生も歓迎／関わり方 3 つ（アイデア・試して感想・AI と一緒に作る）／申し込みは問い合わせから、会長が確認してから参加の案内を送る。`contact.tsx` は `useState` の初期値でだけ前置きを入れる（2 回入らない）。
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` / Expected: すべて PASS
- [ ] **Step 5: コミット** — `git commit -m "仲間の募集を学生にも開き、申し込みを問い合わせに引き継ぐ"`

### Task 6: ホーム画面に置く（PWA）と、置き方の案内

**Files:**
- Create: `src/app/install.tsx`, `public/manifest.json`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`（180px）, `scripts/make-icon.html`
- Modify: `src/app/_layout.tsx`（`install` の題「ホーム画面に置く」）、HTML の head（Expo の web 出力 `single` に合う方法で `manifest` と `apple-touch-icon`、`theme-color` を入れる。方法は任せる）
- Test: `__tests__/hp-pages.test.tsx`（足す）

**Interfaces:**
- Produces: `/install` のページ。manifest：`name` は同窓会の名前、`short_name: "経営工学 同窓会"`、`display: "standalone"`、`theme_color: "#1F3A93"`、`background_color: "#FFFFFF"`、`start_url: "/"`、アイコン 192・512

- [ ] **Step 1: 失敗するテストを書く** — `it('ホーム画面に置く方法を iPhone と Android に分けて案内する')`：「iPhone」「Safari」「ホーム画面に追加」「Android」「Chrome」が出る。
- [ ] **Step 2: 落ちることを確かめる** — Run: `npx jest __tests__/hp-pages.test.tsx` / Expected: FAIL
- [ ] **Step 3: 実装する** — 案内のページを作る。アイコンは `scripts/make-icon.html`（紺の地にオレンジで「経営工学」）を Edge の画面なし撮影で PNG にする：
  `"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless --disable-gpu --hide-scrollbars --window-size=512,512 --screenshot="$(pwd -W)/public/icon-512.png" "file:///$(pwd -W)/scripts/make-icon.html"`（192・180 も同じように）
- [ ] **Step 4: 通ることを確かめる** — Run: `npx jest` のあと `npm run build:web` / Expected: テストはすべて PASS、`dist/manifest.json` と 3 つのアイコンがあり、`dist/index.html` に `rel="manifest"` と `apple-touch-icon` が入っている（`grep -c 'rel="manifest"' dist/index.html` が 1）
- [ ] **Step 5: コミット** — `git commit -m "HP をホーム画面に置けるようにし、置き方の案内を追加"`（`dist/` はコミットしない）

### Task 7: 画面の撮影、別の目での確認、手順書

**Files:**
- Create: `scripts/screenshots.sh`
- Modify: `docs/運用の手順.md`（年表の書き方「年｜出来事」、写真の足し方＝`src/hp/photos.ts` に足して公開し直す、写真のルール）、`CLAUDE.md`（`src/hp/` の説明を 1〜2 行）

- [ ] **Step 1: 撮影の仕組みを作る** — `scripts/screenshots.sh`：`npx expo start --web --port 8082` を裏で動かし、Edge の画面なし撮影で、幅 320・390・1280（Edge の画面なしは窓の幅に下限があるため、狭い幅は `--window-size` ではなく DevTools の機器の真似か、幅を決めた iframe の入れ物で撮る）（高さ 2400）× ページ（`/`・`/join`・`/install`）を `.superpowers/screens/` に撮る（git の対象外）。終わったら expo を止める。
- [ ] **Step 2: 撮って見る** — Run: `bash scripts/screenshots.sh` / Expected: 9 枚の PNG。Read で全部見て、Global Constraints の大きさ・並び・切れ・重なりに合わない所を直す。直したら撮り直す。
- [ ] **Step 3: 別の目での確認** — 前提を知らない subagent 2 つに 9 枚を渡す。1 つは「50 代の卒業生で、初めてこの HP に来た」つもり、もう 1 つは「デザイン事務所のアートディレクター」として AI っぽさ・書体・余白・写真の使い方を見る。、迷う所・読みにくい所・押しにくい所を挙げてもらう。直すものは直し（振る舞いを変えるならテストを先に）、直さないものは理由を ledger に書く。
- [ ] **Step 4: 全部を確かめる** — Run: `npx jest`・`npx tsc --noEmit`・`npm run build:web` / Expected: すべて PASS、エラー 0、build 成功
- [ ] **Step 5: コミット** — `git commit -m "HP の撮影の仕組みと手順書を追加"`

## 計画の外（家で・会長と）

- 本番への反映（PR → main → Amplify Hosting の自動の公開、約 20 分）と、会長の iPhone での確認（Safari とホーム画面への追加）。
- 年表の中身：本の PDF（〜1996 年）とネット（1997 年〜）から Claude が下書き → 会長が確かめて管理画面の「学科の50年」に入れる。
- 写真：会長から届いたら `src/hp/photos.ts` に足す。
