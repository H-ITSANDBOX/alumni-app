import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Page } from '../src/components/ui';
import Join from '../src/app/join';

// iPhone の見出しは半透明で、中身が裏に回り込む。見出しの分だけ中身を下げないと、上の入力欄が隠れて押せない
it('画面の共通部品は、見出しの分だけ中身を下げる', async () => {
  await render(
    <Page>
      <Text>中身</Text>
    </Page>,
  );
  expect(screen.getByTestId('page').props.contentInsetAdjustmentBehavior).toBe('automatic');
});

it('共通部品を使わない画面も、見出しの分だけ中身を下げる', async () => {
  await render(<Join />);
  expect(screen.getByTestId('page').props.contentInsetAdjustmentBehavior).toBe('automatic');
});
