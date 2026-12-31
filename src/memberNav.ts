import type { BoardAccess } from './boardAccess';
import { MEMBER_NAV } from './hp/content';

// 下のメニューに出す項目。承認されていない人には何も出さず、管理画面は会長だけに出す
export function memberNavItems(access: BoardAccess): typeof MEMBER_NAV {
  if (access.kind !== 'ok') return [];
  return MEMBER_NAV.filter((item) => item.key !== 'admin' || access.viewer.isAdmin);
}
