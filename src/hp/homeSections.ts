import { Image, type ImageSourcePropType } from 'react-native';
import type { HomePageProps } from '../v0/types';

// トップのどの欄を出すか。中身が無い欄は出さない（休眠が目立たないように）
export function homeSections(p: Pick<HomePageProps, 'timeline' | 'seasonPhotos' | 'oldPhotos' | 'instagramUrl'>) {
  return {
    timeline: p.timeline.length > 0,
    seasonPhotos: p.seasonPhotos.length > 0,
    oldPhotos: p.oldPhotos.length > 0,
    instagram: p.instagramUrl !== null,
  };
}

// 一番上の登録ボタンが画面から外れたら、ログインしていない人にだけ下の登録の帯を出す
export function showStickyBar(heroButtonVisible: boolean, signedIn: boolean): boolean {
  return !heroButtonVisible && !signedIn;
}

// 写真の置き場所を、埋め込みの部品（DOM）に渡せる文字にする
// 未確認：ストアに出すアプリ（特に Android の配布版）では uri が URL にならず、webview で出ないかもしれない
export function photoSrc(source: ImageSourcePropType | string): string {
  if (typeof source === 'string') return source;
  if (source && typeof source === 'object' && 'uri' in source && typeof source.uri === 'string') return source.uri;
  return Image.resolveAssetSource(source as never)?.uri ?? '';
}
