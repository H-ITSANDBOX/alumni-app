import '../amplify';
import { Stack } from 'expo-router';
import { COLORS } from '../hp/theme';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerTintColor: COLORS.navy }}>
      <Stack.Screen name="index" options={{ title: '同窓会アプリ', headerShown: false }} />
      <Stack.Screen name="about" options={{ title: '同窓会について' }} />
      <Stack.Screen name="subsidy" options={{ title: '集まりへの補助' }} />
      <Stack.Screen name="privacy" options={{ title: '個人情報の扱い' }} />
      <Stack.Screen name="contact" options={{ title: '問い合わせ' }} />
      <Stack.Screen name="register" options={{ title: '登録する' }} />
      <Stack.Screen name="login" options={{ title: 'ログイン' }} />
      <Stack.Screen name="forgot" options={{ title: 'パスワードを忘れた方' }} />
      <Stack.Screen name="me" options={{ title: '自分の情報' }} />
      <Stack.Screen name="members" options={{ title: '会員の一覧' }} />
      <Stack.Screen name="board" options={{ title: '卒業年の掲示板' }} />
      <Stack.Screen name="board-year" options={{ title: '卒業年の掲示板' }} />
      <Stack.Screen name="board-write" options={{ title: '掲示板に書く' }} />
      <Stack.Screen name="notices/index" options={{ title: 'お知らせ' }} />
      <Stack.Screen name="notices/[id]" options={{ title: 'お知らせ' }} />
      <Stack.Screen name="install" options={{ title: 'ホーム画面に置く' }} />
      <Stack.Screen name="join" options={{ title: '一緒に作りませんか' }} />
      <Stack.Screen name="admin/index" options={{ title: '管理画面' }} />
    </Stack>
  );
}
