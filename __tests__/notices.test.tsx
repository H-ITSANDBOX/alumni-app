import { render, screen } from '@testing-library/react-native';
import NoticeList from '../src/app/notices/index';
import NoticeDetail from '../src/app/notices/[id]';
import { getNotice, listNotices, sortNewestFirst, type Notice } from '../src/notices';
import { formatDate } from '../src/format';

jest.mock('../src/notices', () => ({
  ...jest.requireActual('../src/notices'),
  listNotices: jest.fn(),
  getNotice: jest.fn(),
}));

let mockId = 'n1';
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: mockId }),
  // 共通の枠の帯のリンクは文字をそのまま渡すので、本物と同じく文字の部品で包む
  Link: ({ children }: { children: React.ReactNode }) => {
    const { Text } = jest.requireActual('react-native');
    return <Text>{children}</Text>;
  },
}));

const older: Notice = { id: 'n1', title: '古いお知らせ', body: '本文1', publishedAt: '2026-11-01T00:00:00.000Z' };
const newer: Notice = { id: 'n2', title: '新しいお知らせ', body: '本文2', publishedAt: '2026-12-01T00:00:00.000Z' };

beforeEach(() => {
  jest.mocked(listNotices).mockReset();
  jest.mocked(getNotice).mockReset();
  mockId = 'n1';
});

it('お知らせが新しい順に並ぶ', () => {
  expect(sortNewestFirst([older, newer]).map((n) => n.id)).toEqual(['n2', 'n1']);
});

it('一覧に題名と日付が出る', async () => {
  jest.mocked(listNotices).mockResolvedValue([newer, older]);
  await render(<NoticeList />);
  expect(await screen.findByText('新しいお知らせ')).toBeTruthy();
  expect(screen.getByText('2026年12月1日')).toBeTruthy();
});

it('0件のとき「まだお知らせはありません」と出る', async () => {
  jest.mocked(listNotices).mockResolvedValue([]);
  await render(<NoticeList />);
  expect(await screen.findByText('まだお知らせはありません')).toBeTruthy();
});

it('読み込みに失敗したら案内が出る', async () => {
  jest.mocked(listNotices).mockRejectedValue(new Error('network'));
  await render(<NoticeList />);
  expect(await screen.findByText('読み込めませんでした。時間をおいて開き直してください')).toBeTruthy();
});

it('本文の改行が保たれる', async () => {
  jest.mocked(getNotice).mockResolvedValue({ ...older, body: '1行目\n2行目' });
  await render(<NoticeDetail />);
  expect(await screen.findByText('1行目\n2行目')).toBeTruthy();
});

it('存在しない id の詳細は「お知らせが見つかりません」と出る', async () => {
  mockId = 'none';
  jest.mocked(getNotice).mockResolvedValue(null);
  await render(<NoticeDetail />);
  expect(await screen.findByText('お知らせが見つかりません')).toBeTruthy();
});

it('日付は日本時間で「2026年12月19日」の形になる', () => {
  // 日本時間では 12月19日 0時半
  expect(formatDate('2026-12-18T15:30:00.000Z')).toBe('2026年12月19日');
});
