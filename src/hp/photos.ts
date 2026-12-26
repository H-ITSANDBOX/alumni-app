import type { ImageSourcePropType } from 'react-native';

// HP の写真。写真のルール：顔が分かる人が写っていないものだけ（キャンパス・町・建物・実験室・行事）
// 足すときは assets/hp/ に置き、require('../../assets/hp/<名前>.jpg') と説明をここに書く
// 2026-12-26 会長の写真から。桜と正門の1枚は顔が写っているため使わない
export type Photo = { source: ImageSourcePropType; caption: string };

// 一番上の写真は 2026-12-26 に会長の希望で「冬の夕方の校舎」へ変更（門柱と袴の1枚は季節の写真へ）
export const HERO_PHOTO: Photo | null = {
  source: require('../../assets/hp/building-winter.jpg'),
  caption: '冬の夕方の校舎',
};

export const SEASON_PHOTOS: Photo[] = [
  { source: require('../../assets/hp/gate-hakama.jpg'), caption: '卒業式の朝、袴姿で小金井キャンパスの正門へ' },
  { source: require('../../assets/hp/shop-dandelion.jpg'), caption: '手作りハンバーグの「だんでぃらいおん」' },
  { source: require('../../assets/hp/shop-seika.jpg'), caption: '昼どきの中華料理「清華」' },
  { source: require('../../assets/hp/flags-department.jpg'), caption: '経営工学科同窓会と計測同窓会の幟' },
  { source: require('../../assets/hp/flag-alumni.jpg'), caption: '金の房がついた工学部同窓会の旗' },
];

export const TIMELINE_PHOTOS: Photo[] = [];
