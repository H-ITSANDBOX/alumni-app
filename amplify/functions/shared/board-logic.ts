// 掲示板・近況・週1回のメールの判定。AWS を呼ばない（テストで確かめるため、SDK を import しない）
import { byYearThenName, toPublicMembers, type PublicMember } from './member-logic';

export const NOTE_MAX = 200;
export const POST_MAX = 1000;
export const DELETED_TEXT = 'この書き込みは消されました';

export type BoardMember = {
  id: string;
  name: string;
  gradYear: number;
  seminar: string;
  isPublic: boolean;
  status?: string | null;
  email?: string;
  boardMail?: boolean | null;
  note?: string | null;
  noteUpdatedAt?: string | null;
};

export type PostRow = {
  id: string;
  gradYear: number;
  authorId: string | null;
  parentId: string | null;
  body: string | null;
  deleted: boolean | null;
  createdAt: string;
};

export type ThreadPost = {
  id: string;
  authorName: string;
  authorGradYear: number | null;
  authorSeminar: string;
  body: string;
  deleted: boolean;
  createdAt: string;
  mine: boolean;
};

export type Thread = ThreadPost & { replies: ThreadPost[] };

// グループに残っていても、いま承認済みでなければ使えない
export function canUseBoard(groups: string[], me: BoardMember | null): boolean {
  return groups.includes('admins') || (groups.includes('members') && me?.status === 'approved');
}

// 会員は自分の卒業年だけ（頼まれた年は無視する）。会長は年を選べて、選ばなければ自分の年
export function boardYearToRead(groups: string[], me: BoardMember | null, requested: number | null): number | null {
  if (!canUseBoard(groups, me)) return null;
  if (groups.includes('admins') && requested !== null) return requested;
  return me?.gradYear ?? null;
}

// 会長も、書けるのは自分の登録の卒業年だけ
export function boardYearToWrite(groups: string[], me: BoardMember | null): number | null {
  return canUseBoard(groups, me) ? (me?.gradYear ?? null) : null;
}

// 絵文字も1字に数える
export function checkText(text: string, max: number): 'empty' | 'tooLong' | null {
  const length = [...text.trim()].length;
  if (length === 0) return 'empty';
  return length > max ? 'tooLong' : null;
}

// 返事は1段まで。parent が null なら返事ではない書き込み
export function validatePost(
  body: string,
  parent: PostRow | null,
  year: number,
): 'empty' | 'tooLong' | 'badParent' | null {
  const textError = checkText(body, POST_MAX);
  if (textError) return textError;
  if (parent && (parent.parentId || parent.deleted || parent.gradYear !== year)) return 'badParent';
  return null;
}

export function canDeletePost(post: PostRow, sub: string, groups: string[]): boolean {
  return !post.deleted && (groups.includes('admins') || post.authorId === sub);
}

// 名前などは今の登録から出す。消された書き込みは、誰が書いたかも出さない
function toThreadPost(post: PostRow, members: Map<string, BoardMember>, sub: string): ThreadPost {
  const deleted = !!post.deleted;
  const author = deleted || !post.authorId ? undefined : members.get(post.authorId);
  return {
    id: post.id,
    authorName: author?.name ?? '',
    authorGradYear: author?.gradYear ?? null,
    authorSeminar: author?.seminar ?? '',
    body: deleted ? DELETED_TEXT : (post.body ?? ''),
    deleted,
    createdAt: post.createdAt,
    mine: !deleted && post.authorId === sub,
  };
}

// posts は1つの卒業年の書き込みと返事。親が入っていない返事は出さない
export function toThreads(posts: PostRow[], members: BoardMember[], sub: string): Thread[] {
  const byId = new Map(members.map((m) => [m.id, m]));
  const oldestFirst = [...posts].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return oldestFirst
    .filter((p) => !p.parentId)
    .reverse()
    .map((top) => ({
      ...toThreadPost(top, byId, sub),
      replies: oldestFirst.filter((p) => p.parentId === top.id).map((p) => toThreadPost(p, byId, sub)),
    }));
}

// 会員には同じ卒業年の人、会長には全部の年。どちらも承認済みで公開の人だけ
export function notesForViewer(
  members: BoardMember[],
  viewer: BoardMember | null,
  groups: string[],
): Map<string, { note: string; noteUpdatedAt: string }> {
  const notes = new Map<string, { note: string; noteUpdatedAt: string }>();
  if (!canUseBoard(groups, viewer)) return notes;
  const isAdmin = groups.includes('admins');
  for (const m of members) {
    if (m.status !== 'approved' || !m.isPublic || !m.note?.trim()) continue;
    if (!isAdmin && m.gradYear !== viewer?.gradYear) continue;
    notes.set(m.id, { note: m.note, noteUpdatedAt: m.noteUpdatedAt ?? '' });
  }
  return notes;
}

// 会員の一覧に、見てよい人の近況だけを足す
export function toPublicMembersWithNotes(
  members: BoardMember[],
  viewer: BoardMember | null,
  groups: string[],
): (PublicMember & { note?: string; noteUpdatedAt?: string })[] {
  const notes = notesForViewer(members, viewer, groups);
  return members
    .flatMap((m) => toPublicMembers([m]).map((p) => ({ ...p, ...notes.get(m.id) })))
    .sort(byYearThenName);
}

// since より後の、自分の卒業年の自分以外の書き込みがある人に送る
export function weeklyRecipients(
  members: BoardMember[],
  posts: PostRow[],
  since: string,
): { email: string; gradYear: number; count: number }[] {
  const fresh = posts.filter((p) => !p.deleted && p.createdAt > since);
  return members.flatMap((m) => {
    if (m.status !== 'approved' || m.boardMail === false || !m.email) return [];
    const count = fresh.filter((p) => p.gradYear === m.gradYear && p.authorId !== m.id).length;
    return count > 0 ? [{ email: m.email, gradYear: m.gradYear, count }] : [];
  });
}
