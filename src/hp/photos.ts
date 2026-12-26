import type { ImageSourcePropType } from 'react-native';

// HP の写真。写真のルール：顔が分かる人が写っていないものだけ（キャンパス・町・建物・実験室・行事）
// 足すときは assets/hp/ に置き、require('../../assets/hp/<名前>.jpg') と説明をここに書く
export type Photo = { source: ImageSourcePropType; caption: string };

export const HERO_PHOTO: Photo | null = null;
export const SEASON_PHOTOS: Photo[] = [];
export const TIMELINE_PHOTOS: Photo[] = [];
