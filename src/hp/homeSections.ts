import { Image, type ImageSourcePropType } from 'react-native';
import type { HomePageProps } from '../v0/types';

// トップのどの欄を出すか。中身が無い欄は出さない（休眠が目立たないように）
export function homeSections(p: Pick<HomePageProps, 'timeline' | 'seasonPhotos' | 'instagramUrl'>) {
  return { timeline: p.timeline.length > 0, seasonPhotos: p.seasonPhotos.length > 0, instagram: p.instagramUrl !== null };
}

// 迎えの登録ボタンが見えなくなるあたり（y が 360 を超えた）から、ログインしていない人にだけ下の帯を出す
export function showRegisterBar(scrollY: number, signedIn: boolean): boolean {
  return scrollY > 360 && !signedIn;
}

// 写真の置き場所を、埋め込みの部品（DOM）に渡せる文字にする
export function photoSrc(source: ImageSourcePropType | string): string {
  if (typeof source === 'string') return source;
  if (source && typeof source === 'object' && 'uri' in source && typeof source.uri === 'string') return source.uri;
  return Image.resolveAssetSource(source as never)?.uri ?? '';
}
