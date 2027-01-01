# トップページに動きを付ける Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** トップの一番上の写真の入れ替え、欄の浮かび上がり、昔の写真の横に流れる帯を作る。

**Architecture:** 並びと番号の計算はテストした関数（`src/hp/slides.ts`・`src/hp/photos.ts`）で決める。動きは Web の部品（`src/v0/`、'use dom'）の中で CSS の opacity と IntersectionObserver で作り、共通の仕組みは `src/v0/home/motion.ts` に置く。DOM の部品は jest で描けないので、決まりは今までどおりソースを読むテスト（v0-rules）で守る。

**Tech Stack:** Expo SDK 58（'use dom'）、Tailwind v4、jest-expo。

**Spec:** docs/superpowers/specs/2027-01-01-moving-top-design.md

## Global Constraints
- 自動で動くのは一番上（6000ms ごと、切り替え約1.2秒）と帯（4000ms ごと）だけ。
- 「動きを減らす」設定（`prefers-reduced-motion: reduce`）では自動で動かさない・浮かび上がりもしない。
- 自動で動くものには「止める」「動かす」のボタン（44px 以上、aria-pressed）。
- 帯は人が触ったら自動送りをやめる。
- 写真のズーム（scale）はしない。昔の写真は引き伸ばさない。
- 文言は `src/hp/content.ts`、色は `src/hp/theme.ts` だけ。新しいライブラリは入れない。

## Review Focus
1. IntersectionObserver が無い環境で、欄が透明のまま見えなくならない → 浮かび上がりの CSS はルートに `hp-motion` が付いたときだけ効く（Task 3 のテスト）。
2. 写真が1枚（または0枚）のとき、止めるボタンを出さず、タイマーも回さない（Task 1 の nextIndex と Task 2 のテスト）。
3. 画面を閉じた・別の画面に移ったあとにタイマーが残らない → useEffect の後片付けで clearInterval（Task 2 のテスト）。
4. 帯の最後の写真のあと、先頭に戻る（Task 4）。
5. 止めたあとに勝手に再開しない（ボタンの状態だけで決める、Task 2・4）。

---

### Task 1: 一番上の写真の並びと番号の計算

**Files:** Create `src/hp/slides.ts`・`__tests__/slides.test.ts`／Modify `src/hp/photos.ts`・`src/v0/types.ts`・`src/app/index.tsx`・`__tests__/photos.test.ts`・`__tests__/index.test.tsx`・`docs/v0-prompts/top-page.md`

**Interfaces (Produces):**
- `nextIndex(i: number, n: number): number`（n が 1 以下なら 0、最後の次は 0）
- `HERO_INTERVAL_MS = 6000`、`STRIP_INTERVAL_MS = 4000`、`shouldAutoPlay(count: number, reduced: boolean, paused: boolean): boolean`
- photos.ts：`type HeroSlide = Photo & { kind: 'wide' | 'print'; decade?: string; credit?: string }`、`HERO_SLIDES: HeroSlide[]`（HERO_PHOTO は消す）
- types.ts：`HomeSlide = HomePhoto & { kind: 'wide' | 'print'; decade?: string; credit?: string }`、props の `heroPhoto` を `heroSlides: HomeSlide[]` に置き換え

- [ ] テスト：nextIndex(0,3)=1、(2,3)=0、(0,1)=0、(0,0)=0／shouldAutoPlay(1,false,false)=false、(3,true,false)=false、(3,false,true)=false、(3,false,false)=true
- [ ] テスト：HERO_SLIDES は7枚、先頭は「桜の季節の小金井キャンパス正門」、kind は wide/print が交互、print は OLD_PHOTOS の先頭3枚と同じ説明・年代・出典
- [ ] テスト：index は heroSlides を渡し、先頭の説明が上と同じ、print に decade・credit が付く
- [ ] 失敗を見る → 作る → 通す → commit

### Task 2: 一番上の写真を入れ替える

**Files:** Create `src/v0/home/motion.ts`／Modify `src/v0/home/Hero.tsx`・`src/v0/HomePage.tsx`・`src/hp/content.ts`・`__tests__/v0-rules.test.ts`

**Interfaces (Produces):** motion.ts：`usePrefersReducedMotion(): boolean`、`useAutoAdvance(count: number, intervalMs: number, running: boolean): [number, (i: number) => void]`（running のときだけ setInterval、後片付けで clearInterval）。content の `HOME.motionPause: '止める'`、`HOME.motionPlay: '動かす'`、`HOME.heroMotionLabel: '一番上の写真の入れ替え'`。

- [ ] テスト（ソースを読む）：Hero は heroSlides を使い HERO_INTERVAL_MS・shouldAutoPlay・useAutoAdvance を使う／aria-pressed のボタン／`scale-` を使わない／print は `object-contain` で紺の地／motion.ts に `prefers-reduced-motion: reduce` と clearInterval
- [ ] 失敗を見る → 作る → 通す → commit

### Task 3: 読み進めると欄が浮かび上がる

**Files:** Modify `src/v0/home/motion.ts`（`Reveal` 部品）・`src/v0/HomePage.tsx`・`__tests__/v0-rules.test.ts`

- [ ] テスト：HomePage の CSS で `.hp-motion .hp-reveal` が `prefers-reduced-motion: no-preference` の中にある／ルートに hp-motion を付けるのは IntersectionObserver があるときだけ／Join〜More の欄が Reveal に包まれている
- [ ] 失敗を見る → 作る → 通す → commit

### Task 4: 「あの頃の写真」を横に流れる帯にする

**Files:** Modify `src/v0/home/Campus.tsx`・`src/hp/content.ts`（`HOME.stripPrev: '前へ'`、`HOME.stripNext: '次へ'`、`HOME.stripMotionLabel: 'あの頃の写真の送り'`）・`__tests__/v0-rules.test.ts`

- [ ] テスト：昔の写真は `overflow-x-auto` と `snap-x` の帯、写真の幅は `w-[280px]`／`md:w-[320px]`、前へ・次へ・止めるボタン、STRIP_INTERVAL_MS、触ったら止める（onPointerDown・onFocus・onWheel）
- [ ] 失敗を見る → 作る → 通す → commit

### Task 5: 決まりの文書と確認
- [ ] `docs/design-rules.md` に動きの決まり（上の Global Constraints）を足す
- [ ] `npx jest`、`npx tsc --noEmit`、Web で画面を撮って確かめる
