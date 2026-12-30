import { useSyncExternalStore } from 'react';
import type { BoardThread } from './board';

// 掲示板の書きかけと、読む画面と書く画面のあいだで渡すもの。画面を行き来しても消えないよう、画面の外に置く。
// 端末には保存しない（閉じる・読み込み直す・ログアウトすると消える）
export type ReplyTarget = Omit<BoardThread, 'replies'>;
export type Sent = { parentId?: string };

const NEW = 'new';
const drafts = new Map<string, string>();
let replyTarget: ReplyTarget | null = null;
let sent: Sent | null = null;
let sentAt = 0;
const sentListeners = new Set<() => void>();
const draftListeners = new Set<() => void>();

function subscribe(listeners: Set<() => void>, listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// parentId を付けると、その書き込みへの返事の書きかけ
export const getDraft = (parentId?: string): string => drafts.get(parentId ?? NEW) ?? '';

export function setDraft(body: string, parentId?: string): void {
  if (body.trim()) drafts.set(parentId ?? NEW, body);
  else drafts.delete(parentId ?? NEW);
  draftListeners.forEach((f) => f());
}

// 書きかけがあるかどうか。変わると、使っている画面も描き直される
export function useHasDraft(parentId?: string): boolean {
  return useSyncExternalStore(
    (f) => subscribe(draftListeners, f),
    () => drafts.has(parentId ?? NEW),
    () => false,
  );
}

// 返事をする相手の書き込み。本文を URL に出さないため、ここで渡す
export function setReplyTarget(post: ReplyTarget): void {
  replyTarget = post;
}
export const getReplyTarget = (id: string): ReplyTarget | null => (replyTarget?.id === id ? replyTarget : null);

// 送れたことを、読む画面に知らせる
export function markSent(parentId?: string): void {
  setDraft('', parentId);
  sent = { parentId };
  sentAt = Date.now();
  sentListeners.forEach((f) => f());
}
// 最後に送れた時刻。入口の数を読み直すかどうかに使う
export const lastSentAt = (): number => sentAt;
export function takeSent(): Sent | null {
  const taken = sent;
  sent = null;
  return taken;
}
export const onSent = (listener: () => void): (() => void) => subscribe(sentListeners, listener);

// 同じ端末を使う次の人に見えないよう、ログアウトのときに消す
export function clearBoardDraft(): void {
  drafts.clear();
  replyTarget = null;
  sent = null;
  draftListeners.forEach((f) => f());
}
