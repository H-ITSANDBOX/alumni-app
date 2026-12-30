import { getSession } from '../src/auth';
import { loadBoardAccess } from '../src/boardAccess';
import { thisYear } from '../src/boardYears';
import { getMyMember, type MyMember } from '../src/members';

jest.mock('../src/auth', () => ({ getSession: jest.fn() }));
jest.mock('../src/members', () => ({ getMyMember: jest.fn() }));

const as = (groups: string[], member: Partial<MyMember> | null, signedIn = true) => {
  jest.mocked(getSession).mockResolvedValue({ signedIn, email: null, groups });
  jest.mocked(getMyMember).mockResolvedValue(member as MyMember | null);
};
beforeEach(() => jest.resetAllMocks());

it('承認された会員は、自分の卒業年と一緒に使える', async () => {
  as(['members'], { status: 'approved', gradYear: 2008 });
  expect(await loadBoardAccess(true)).toEqual({ kind: 'ok', viewer: { isAdmin: false, ownYear: 2008 } });
  expect(getSession).toHaveBeenCalledWith(true);
});

it('会長は、登録が無くても使える', async () => {
  as(['admins'], null);
  expect(await loadBoardAccess(true)).toEqual({ kind: 'ok', viewer: { isAdmin: true, ownYear: null } });
});

it('ログインしていない人、承認待ちの人は使えない', async () => {
  as([], null, false);
  expect(await loadBoardAccess(true)).toEqual({ kind: 'signedOut' });
  as([], { status: 'pending', gradYear: 2008 });
  expect(await loadBoardAccess(true)).toEqual({ kind: 'waiting' });
});

it('会員のグループが残っていても、承認待ちに戻った人は使えない', async () => {
  as(['members'], { status: 'pending', gradYear: 2008 });
  expect(await loadBoardAccess(true)).toEqual({ kind: 'waiting' });
});

it('今年は日本時間で決める', () => {
  expect(thisYear(new Date('2026-12-31T14:59:59.000Z'))).toBe(2026);
  expect(thisYear(new Date('2026-12-31T15:00:00.000Z'))).toBe(2027);
});
