import { render, screen } from '@testing-library/react-native';
import Home from '../src/app/index';
import { listNotices } from '../src/notices';
import { SITE } from '../src/site';
import { getSiteText } from '../src/siteText';

jest.mock('../src/notices', () => ({ ...jest.requireActual('../src/notices'), listNotices: jest.fn() }));
jest.mock('../src/siteText', () => ({ getSiteText: jest.fn() }));

const notice = (n: number) => ({ id: `n${n}`, title: `お知らせ${n}番`, body: '本文', publishedAt: `2026-12-0${n}T00:00:00.000Z` });

beforeEach(() => {
  jest.mocked(listNotices).mockResolvedValue([4, 3, 2, 1].map(notice));
  jest.mocked(getSiteText).mockResolvedValue('卒業生は全員が会員です');
});

it('トップに同窓会名・紹介・各ページへの入り口が出る', async () => {
  await render(<Home />);
  expect(screen.getByText(SITE.name)).toBeTruthy();
  expect(await screen.findByText('卒業生は全員が会員です')).toBeTruthy();
  expect(getSiteText).toHaveBeenCalledWith('intro');
  for (const name of ['登録する', '同窓会について', '集まりへの補助', 'お知らせ', 'ログイン', '問い合わせ', '個人情報の扱い']) {
    expect(screen.getByRole('link', { name })).toBeTruthy();
  }
});

it('お知らせは新しい3件だけ出る', async () => {
  await render(<Home />);
  expect(await screen.findByText('お知らせ4番')).toBeTruthy();
  expect(screen.getByText('お知らせ2番')).toBeTruthy();
  expect(screen.queryByText('お知らせ1番')).toBeNull();
});

it('お知らせを読めなくても、ほかの入り口は出る', async () => {
  jest.mocked(listNotices).mockRejectedValue(new Error('通信できない'));
  await render(<Home />);
  expect(await screen.findByText('いまはお知らせを読み込めません')).toBeTruthy();
  expect(screen.getByRole('link', { name: '登録する' })).toBeTruthy();
});

it('「入会」という言葉を使わない', async () => {
  await render(<Home />);
  await screen.findByText('お知らせ4番');
  expect(screen.queryByText(/入会/)).toBeNull();
});
