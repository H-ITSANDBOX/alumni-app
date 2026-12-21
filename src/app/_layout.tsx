import '../amplify';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerTintColor: '#1F3A93' }}>
      <Stack.Screen name="index" options={{ title: '同窓会アプリ' }} />
      <Stack.Screen name="about" options={{ title: '同窓会について' }} />
      <Stack.Screen name="subsidy" options={{ title: '集まりへの補助' }} />
      <Stack.Screen name="privacy" options={{ title: '個人情報の扱い' }} />
      <Stack.Screen name="contact" options={{ title: '問い合わせ' }} />
      <Stack.Screen name="notices/index" options={{ title: 'お知らせ' }} />
      <Stack.Screen name="notices/[id]" options={{ title: 'お知らせ' }} />
      <Stack.Screen name="join" options={{ title: '一緒に作りませんか' }} />
      <Stack.Screen name="admin/index" options={{ title: '管理画面' }} />
    </Stack>
  );
}
