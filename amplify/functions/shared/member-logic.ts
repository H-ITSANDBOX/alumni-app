// 会員まわりの判定。AWS を呼ばない（テストで確かめるため、SDK を import しない）
export type MemberRow = {
  name: string;
  gradYear: number;
  seminar: string;
  isPublic: boolean;
  status?: string | null;
};

export type PublicMember = { name: string; gradYear: number; seminar: string };

// 会員の一覧に出すもの。連絡先やメールが混ざらないよう、出す3つだけを取り出す
export function toPublicMembers(rows: MemberRow[]): PublicMember[] {
  return rows
    .filter((r) => r.status === 'approved' && r.isPublic)
    .map(({ name, gradYear, seminar }) => ({ name, gradYear, seminar }))
    .sort(byYearThenName);
}

// 一覧の並び順：卒業年の新しい順、同じ年は名前順
export function byYearThenName(a: PublicMember, b: PublicMember): number {
  return b.gradYear - a.gradYear || a.name.localeCompare(b.name, 'ja');
}

// Amplify の owner は「sub::ユーザー名」か「sub」の形
export function usernameFromOwner(owner: string): string {
  return owner.split('::').pop() ?? owner;
}

// 会長（admins）が自分を消すと管理者がいなくなるので、消せないようにする
export function canDeleteRegistration(groups: string[]): boolean {
  return !groups.includes('admins');
}

// グループに残っていても、いま承認済みでなければ見せない
export function canSeeMemberList(groups: string[], status: string | null | undefined): boolean {
  return groups.includes('admins') || (groups.includes('members') && status === 'approved');
}

type Identity = { name: string; gradYear: number; seminar: string };

// 会長が確かめたのは名前・卒業年・ゼミ。承認のあとで変わったら、承認待ちに戻す
export function needsReapproval(before: Identity & { status?: string | null }, after: Identity): boolean {
  return (
    before.status === 'approved' &&
    (before.name !== after.name || before.gradYear !== after.gradYear || before.seminar !== after.seminar)
  );
}
