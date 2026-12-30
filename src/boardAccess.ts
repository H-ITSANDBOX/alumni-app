import { canUseBoard } from '../amplify/functions/shared/board-logic';
import { getSession } from './auth';
import { getMyMember } from './members';

// 掲示板を使う人。ownYear は自分の登録の卒業年（会長は、登録が無いこともある）
export type BoardViewer = { isAdmin: boolean; ownYear: number | null };
export type BoardAccess = { kind: 'signedOut' | 'waiting' } | { kind: 'ok'; viewer: BoardViewer };

// 読み書きできるかは裏側が決める。ここでは、使えない人に理由を出し、自分の卒業年を知るために確かめる。
// forceRefresh を true にすると、承認された直後でも正しく出る
export async function loadBoardAccess(forceRefresh: boolean): Promise<BoardAccess> {
  const { signedIn, groups } = await getSession(forceRefresh);
  if (!signedIn) return { kind: 'signedOut' };
  const isAdmin = groups.includes('admins');
  if (!isAdmin && !groups.includes('members')) return { kind: 'waiting' };
  const member = await getMyMember();
  if (!canUseBoard(groups, member)) return { kind: 'waiting' };
  return { kind: 'ok', viewer: { isAdmin, ownYear: member?.gradYear ?? null } };
}
