import { render, screen } from '@testing-library/react-native';
import Home from '../src/app/index';
import { SITE } from '../src/site';

it('トップに同窓会名と Facebook へのリンクが出る', async () => {
  await render(<Home />);
  expect(screen.getByText(SITE.name)).toBeTruthy();
  expect(screen.getByRole('link', { name: 'Facebook' })).toBeTruthy();
});

it('インスタの URL が無いときはインスタのリンクを出さない', async () => {
  await render(<Home />);
  expect(SITE.instagramUrl).toBeNull();
  expect(screen.queryByRole('link', { name: 'Instagram' })).toBeNull();
});
