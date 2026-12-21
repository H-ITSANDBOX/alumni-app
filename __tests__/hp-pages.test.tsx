import { render, screen } from '@testing-library/react-native';
import About from '../src/app/about';
import Privacy from '../src/app/privacy';
import Subsidy from '../src/app/subsidy';
import { SITE } from '../src/site';
import { getSiteText } from '../src/siteText';

jest.mock('../src/siteText', () => ({ getSiteText: jest.fn() }));
beforeEach(() => jest.mocked(getSiteText).mockImplementation(async (key) => `${key} の本文`));

it('同窓会についてに、紹介と外のページへのリンクが出る', async () => {
  await render(<About />);
  expect(await screen.findByText('about の本文')).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Facebook' })).toBeTruthy();
  expect(screen.getByRole('link', { name: '一緒に作りませんか' })).toBeTruthy();
});

it('アドレスが分からないものは、リンクを出さない', async () => {
  await render(<About />);
  await screen.findByText('about の本文');
  expect([SITE.instagramUrl, SITE.deptUrl, SITE.rikeiAlumniUrl]).toEqual([null, null, null]);
  for (const name of ['Instagram', '学科のホームページ', '理系同窓会のホームページ']) {
    expect(screen.queryByRole('link', { name })).toBeNull();
  }
});

it('集まりへの補助に、案内と問い合わせへのリンクが出る', async () => {
  await render(<Subsidy />);
  expect(await screen.findByText('subsidy の本文')).toBeTruthy();
  expect(screen.getByRole('link', { name: '問い合わせ' })).toBeTruthy();
});

it('個人情報の扱いに、本文が出る', async () => {
  await render(<Privacy />);
  expect(await screen.findByText('privacy の本文')).toBeTruthy();
});
