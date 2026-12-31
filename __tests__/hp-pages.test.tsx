import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ui } from '../src/components/ui';
import { readFileSync } from 'fs';
import { join } from 'path';
import About from '../src/app/about';
import Install from '../src/app/install';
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
  // 本文の下と、共通の枠の下の帯の2か所
  expect(screen.getAllByRole('link', { name: '問い合わせ' })).toHaveLength(2);
});

it('個人情報の扱いに、本文が出る', async () => {
  await render(<Privacy />);
  expect(await screen.findByText('privacy の本文')).toBeTruthy();
});

it('ホーム画面に置く方法を iPhone と Android に分けて案内する', async () => {
  await render(<Install />);
  for (const word of [/iPhone/, /Safari/, /ホーム画面に追加/, /Android/, /Chrome/]) {
    expect(screen.getAllByText(word).length).toBeGreaterThan(0);
  }
});

describe('ホーム画面に置くための設定', () => {
  const pub = (name: string) => join(__dirname, '../public', name);
  const manifest = JSON.parse(readFileSync(pub('manifest.json'), 'utf8'));

  it('manifest の名前・色・開き方', () => {
    expect(manifest.name).toBe(SITE.name);
    expect(manifest.short_name).toBe(SITE.shortName);
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBe('#1F3A93');
    expect(manifest.background_color).toBe('#FFFFFF');
    expect(manifest.start_url).toBe('/');
    expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(['192x192', '512x512']);
  });

  it('アイコンの画像がそろっている', () => {
    for (const name of ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) {
      expect(readFileSync(pub(name)).subarray(1, 4).toString()).toBe('PNG');
    }
  });

  it('HTML のひな形に manifest・iPhone 用アイコン・色が入っている', () => {
    const html = readFileSync(pub('index.html'), 'utf8');
    expect(html).toContain('rel="manifest" href="/manifest.json"');
    expect(html).toContain('rel="apple-touch-icon" href="/apple-touch-icon.png"');
    expect(html).toContain('name="theme-color" content="#1F3A93"');
    expect(html).toContain('<html lang="ja">');
  });
});

it('LINE・Facebook の中で開いた場合の案内は、本文と同じ大きさで読める', async () => {
  await render(<Install />);
  const style = StyleSheet.flatten(screen.getByText(/ブラウザで開く/).props.style);
  expect(style.fontSize).toBe(ui.body.fontSize);
  expect(style.color).toBe(ui.body.color);
});
