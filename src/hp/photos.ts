import type { ImageSourcePropType } from 'react-native';

// HP の写真。写真のルール：顔が分かる人が写っていないものだけ（キャンパス・町・建物・実験室・行事）
// 足すときは assets/hp/ に置き、require('../../assets/hp/<名前>.jpg') と説明をここに書く
// 2026-12-26 会長の写真から。桜と正門の1枚（campus-sakura）は顔が写っているため、顔をぼかしてから使う（元の写真はリポジトリに入れない）
export type Photo = { source: ImageSourcePropType; caption: string };

export const SEASON_PHOTOS: Photo[] = [
  { source: require('../../assets/hp/building-winter.jpg'), caption: '冬の夕方の校舎' },
  { source: require('../../assets/hp/gate-hakama.jpg'), caption: '卒業式の朝、袴姿で小金井キャンパスの正門へ' },
  { source: require('../../assets/hp/shop-dandelion.jpg'), caption: '手作りハンバーグの「だんでぃらいおん」' },
  { source: require('../../assets/hp/shop-seika.jpg'), caption: '昼どきの中華料理「清華」' },
  { source: require('../../assets/hp/flags-department.jpg'), caption: '経営工学科同窓会と計測同窓会の幟' },
  { source: require('../../assets/hp/flag-alumni.jpg'), caption: '金の房がついた工学部同窓会の旗' },
  { source: require('../../assets/hp/now-crossing.jpg'), caption: 'キャンパス近くの交差点とジョナサン' },
];

export const TIMELINE_PHOTOS: Photo[] = [];

// 昔の写真：印刷された本のページを撮ったもの。下の説明の帯は切り落としてある。会長が出典を示して載せてよいと確認した
// 並びは古い順。年代・説明・出典は画面に出すので、写真を足すときは3つとも書く
export type OldPhoto = Photo & { decade: string; credit: string };

const old = (source: ImageSourcePropType, decade: string, caption: string): OldPhoto => ({
  source,
  decade,
  caption,
  credit: '『経営工学科の半世紀』',
});

export const OLD_PHOTOS: OldPhoto[] = [
  old(require('../../assets/hp/old-01.jpg'), '1964年', '麻布から移転した当時の全景'),
  old(require('../../assets/hp/old-02.jpg'), '1980年代', '1980年代の全景。大学院棟（左下）や池が残る'),
  old(require('../../assets/hp/old-03.jpg'), '2000年代', '2000年代の全景。南館・西館が建つ'),
  old(require('../../assets/hp/old-04.jpg'), '建て替え前', '西館引越し前の経営工学科事務室（研究棟1階）'),
  old(require('../../assets/hp/old-05.jpg'), '建て替え前', '実験棟（地下2階に経営工学科実験室があった）'),
  old(require('../../assets/hp/old-06.jpg'), '建て替え前', '講堂'),
  old(require('../../assets/hp/old-07.jpg'), '建て替え前', '道場・第2教室棟・講堂・学生ラウンジ（B1）'),
  old(require('../../assets/hp/old-08.jpg'), '建て替え前', '池が埋められた跡地の広場。テラスの一部が残る'),
  old(require('../../assets/hp/old-09.jpg'), '建て替え前', 'この入口の奥に学生受付窓口がある（事務棟）'),
  old(require('../../assets/hp/old-10.jpg'), '建て替え前', '研究棟屋上より西方を望む'),
  old(require('../../assets/hp/old-11.jpg'), '建て替え前', '研究棟と教室棟との渡り廊下とブリッジ'),
  old(require('../../assets/hp/old-12.jpg'), '建て替え前', 'ドライエリアと教室棟'),
  old(require('../../assets/hp/old-13.jpg'), '建て替え前', '学生ホール入口と掲示板'),
  old(require('../../assets/hp/old-14.jpg'), '建て替え前', '学生ホール正面に掲げられた額'),
];

// 一番上で入れ替える写真（2027-01-01 会長の希望）。今の写真と昔の写真を交互に出す
// wide：画面いっぱいに広げる（幅1200ピクセル以上の写真だけ）。print：昔の写真は小さいので引き伸ばさず、紺の地に焼いた写真のように置く
export type HeroSlide = Photo & { kind: 'wide' | 'print'; decade?: string; credit?: string };

const wide = (source: ImageSourcePropType, caption: string): HeroSlide => ({ source, caption, kind: 'wide' });
const print = (p: OldPhoto): HeroSlide => ({ ...p, kind: 'print' });

export const HERO_SLIDES: HeroSlide[] = [
  wide(require('../../assets/hp/campus-sakura.jpg'), '桜の季節の小金井キャンパス正門'),
  print(OLD_PHOTOS[0]),
  wide(require('../../assets/hp/gate-hakama.jpg'), '卒業式の朝、袴姿で小金井キャンパスの正門へ'),
  print(OLD_PHOTOS[1]),
  wide(require('../../assets/hp/now-crossing.jpg'), 'キャンパス近くの交差点とジョナサン'),
  print(OLD_PHOTOS[2]),
  wide(require('../../assets/hp/flag-alumni.jpg'), '金の房がついた工学部同窓会の旗'),
];
