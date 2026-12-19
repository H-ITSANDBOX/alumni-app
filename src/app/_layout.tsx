import '../amplify';
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerTintColor: '#1F3A93' }}>
      <Stack.Screen name="index" options={{ title: '同窓会アプリ' }} />
      <Stack.Screen name="notices/index" options={{ title: 'お知らせ' }} />
      <Stack.Screen name="notices/[id]" options={{ title: 'お知らせ' }} />
      <Stack.Screen name="join" options={{ title: '一緒に作りませんか' }} />
      <Stack.Screen name="admin/index" options={{ title: '管理画面' }} />
    </Stack>
  );
}
