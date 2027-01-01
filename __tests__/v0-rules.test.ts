import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { HOME } from '../src/hp/content';

// v0 で作ったトップページの部品が、取り込みの決まりを守っているか
// 入口（HomePage.tsx）と、欄ごとのファイル（home/）をまとめて調べる
const read = (path: string) => readFileSync(join(__dirname, '../src/v0', path), 'utf8');
const entry = read('HomePage.tsx');
const parts = readdirSync(join(__dirname, '../src/v0/home'))
  .filter((name) => name.endsWith('.tsx'))
  .map((name) => read(join('home', name)));
const src = [entry, ...parts].join('\n');

// コメントを除いて、かな・漢字・全角の記号がある行を返す
function japaneseLines(source: string) {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  return code.split('\n').filter((line) => /[ぁ-んァ-ヶ一-龠\u3000-\u303f\uff00-\uffef]/.test(line));
}

describe('v0 の部品の決まり', () => {
  it('1行目が use dom', () => {
    expect(entry.split(/\r?\n/)[0]).toMatch(/^['"]use dom['"];?$/);
  });

  it('use dom は入口だけに書く', () => {
    for (const part of parts) expect(part).not.toMatch(/['"]use dom['"]/);
  });

  it('トップの部品の中に日本語の文章を書かない（content.ts から読む）', () => {
    expect(japaneseLines(src)).toEqual([]);
  });

  it.each(['components/PublicPage.tsx', 'components/MemberNav.tsx', 'memberNav.ts'])(
    '%s にも日本語の文言を書かない（content.ts から読む）',
    (path) => {
      expect(japaneseLines(readFileSync(join(__dirname, '../src', path), 'utf8'))).toEqual([]);
    },
  );

  it('Next.js・shadcn・アイコン集を使わない', () => {
    expect(src).not.toMatch(/from ['"]next\//);
    expect(src).not.toMatch(/@\/components\/ui/);
    expect(src).not.toMatch(/lucide-react/);
  });

  it('絵文字を使わない', () => {
    expect(src).not.toMatch(/\p{Extended_Pictographic}/u);
  });

  it('色が移り変わるグラデーションを使わない（方眼紙の線の模様だけは許す）', () => {
    expect(src).not.toMatch(/bg-gradient|radial-gradient/);
    const linear = src.match(/linear-gradient\([^;]*?\)\s*(?=,|;|\n)/g) ?? [];
    for (const g of linear) expect(g).toMatch(/transparent/);
  });

  it('HomePage を既定で書き出す', () => {
    expect(entry).toMatch(/export default function HomePage/);
  });

  it('お知らせを並べ替えない（並べ替えはアプリ側で済んでいる）', () => {
    expect(src).not.toMatch(/\.sort\(/);
  });

  it('v0 の見本の画像を使わない', () => {
    expect(src).not.toMatch(/\/images\/|placeholder/);
  });

  // 2026-12-26 別の目での確認（50代の卒業生・アートディレクター）を受けて
  it('作り物のデータの図（管理図）を出さない', () => {
    expect(src).not.toMatch(/UCL|管理図/);
  });

  it('流れ図の記号の名前の注釈を出さない（文言の置き場も見る）', () => {
    const copy = readFileSync(join(__dirname, '../src/hp/content.ts'), 'utf8');
    for (const text of [src, copy]) expect(text).not.toMatch(/端子：|定義済み処理：|処理：/);
  });

  it('一番上の白い枠の下に、要点の表（改訂・名称・対象など）を置かない', () => {
    expect(src).not.toMatch(/改訂|heroFacts|<dl/);
  });

  it('掲示板の「登録して掲示板を使う」も登録へ進む（一番上・下の帯と合わせて3か所）', () => {
    expect(src.match(/go\('\/register'\)/g)).toHaveLength(3);
  });

  it('管理画面で書いた改行を、紹介・いまの動き・AI の文章でそのまま出す', () => {
    for (const key of ['intro', 'now', 'aiStory']) {
      expect(src).toMatch(new RegExp('whitespace-pre-line[^>]*>\\{' + key + '\\}'));
    }
  });

  it('欄を出すか・下の帯を出すかは、テストした関数（src/hp/homeSections.ts）で決める', () => {
    expect(src).toMatch(/homeSections\(props\)/);
    expect(src).toMatch(/showStickyBar\(heroButtonVisible, signedIn\)/);
    expect(src).not.toMatch(/\{(seasonPhotos|timeline)\.length > 0 \?/);
  });

  it("ページの外側の箱でスクロールする（body が overflow: hidden のため。指で動かせないのを直した）", () => {
    expect(src).toMatch(/className="hp-root[^"]*\bh-dvh\b/);
    expect(src).toMatch(/className="hp-root[^"]*\boverflow-y-auto\b/);
    expect(src).not.toMatch(/className="hp-root[^"]*min-h-screen/);
  });

  it('募集中の枠と写真を送る画面へのリンクを作らない', () => {
    for (const word of ['/photos/send', '/gatherings', '募集中']) expect(src).not.toContain(word);
  });

  it('昔の写真は homeSections で出すかを決める', () => {
    expect(entry).toMatch(/show\.oldPhotos/);
  });

  it('欄は決めた順に並べる', () => {
    const order = ['Hero', 'Join', 'Notices', 'BoardIntro', 'Campus', 'AiStory', 'Sns', 'History', 'More', 'Footer', 'StickyBar'];
    const at = order.map((name) => entry.indexOf('<' + name + ' '));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
});

// 2027-01-01 会長の希望「動的に絵の入れ替えとか動くページにしたい」
describe('トップの動き', () => {
  const hero = read('home/Hero.tsx');
  const motion = read('home/motion.tsx');

  it('一番上は写真の一覧を6秒ごとに入れ替え、動かすかはテストした関数で決める', () => {
    expect(hero).toMatch(/heroSlides/);
    expect(hero).toMatch(/useAutoAdvance\([^)]*HERO_INTERVAL_MS/);
    expect(hero).toMatch(/shouldAutoPlay\(/);
    expect(hero).not.toMatch(/heroPhoto\b/);
  });

  it('一番上には止める・動かすのボタンがある（押したかを読み上げに伝える）', () => {
    expect(hero).toMatch(/aria-pressed/);
    expect(hero).toMatch(/HOME\.motionPause/);
    expect(hero).toMatch(/HOME\.motionPlay/);
    expect(hero).toMatch(/min-h-\[44px\]/);
  });

  it('写真をズームしない。昔の写真は引き伸ばさない（object-contain で置く）', () => {
    expect(src).not.toMatch(/\bscale-/);
    expect(hero).toMatch(/object-contain/);
  });

  it('端末の「動きを減らす」設定を読み、タイマーは後片付けで止める', () => {
    expect(motion).toMatch(/prefers-reduced-motion: reduce/);
    expect(motion).toMatch(/clearInterval/);
  });
});

describe('読み進めると欄が浮かび上がる', () => {
  it('浮かび上がりは、動きを減らす設定でなく、ルートに hp-motion が付いたときだけ効く', () => {
    const css = entry.slice(entry.indexOf('prefers-reduced-motion: no-preference'));
    expect(css).toMatch(/\.hp-motion \.hp-reveal/);
  });

  it('hp-motion は、画面に入ったかを調べられる（IntersectionObserver がある）ときだけ付ける', () => {
    expect(entry).toMatch(/hp-motion/);
    expect(entry).toMatch(/typeof IntersectionObserver/);
  });

  it('下へ飛んだとき、飛ばした上の欄も出す（透明のまま残さない）', () => {
    const motion = read('home/motion.tsx');
    expect(motion).toMatch(/querySelectorAll\('\.hp-reveal'\)/);
  });

  it('お申し込みの流れから「もっと見る」までの欄を Reveal で包む', () => {
    for (const name of ['Join', 'Notices', 'BoardIntro', 'Campus', 'AiStory', 'Sns', 'History', 'More']) {
      expect(entry).toMatch(new RegExp('<Reveal>\\s*(\\{[^<]*)?<' + name + ' '));
    }
  });
});

describe('あの頃の写真の帯', () => {
  const campus = read('home/Campus.tsx');

  it('横に送る帯で、写真は引き伸ばさない幅（スマホ280・PC320）', () => {
    expect(campus).toMatch(/overflow-x-auto/);
    expect(campus).toMatch(/snap-x/);
    expect(campus).toMatch(/w-\[280px\]/);
    expect(campus).toMatch(/md:w-\[320px\]/);
  });

  it('4秒ごとに送り、前へ・次へ・止めるのボタンがある', () => {
    expect(campus).toMatch(/STRIP_INTERVAL_MS/);
    expect(campus).toMatch(/shouldAutoPlay\(/);
    for (const key of ['stripPrev', 'stripNext', 'motionPause', 'motionPlay', 'stripMotionLabel']) {
      expect(campus).toMatch(new RegExp('HOME\\.' + key));
    }
    expect(campus).toMatch(/aria-pressed/);
  });

  it('指・マウスのホイール・キーボードで触ったら、自動送りをやめる', () => {
    for (const ev of ['onPointerDown', 'onWheel', 'onFocus']) expect(campus).toMatch(new RegExp(ev));
  });
});
