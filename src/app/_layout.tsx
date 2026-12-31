import '../amplify';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { ensureWebFonts, headerLine, webFont } from '../components/webStyle';
import { COLORS } from '../hp/theme';

export default function RootLayout() {
  useEffect(ensureWebFonts, []);
  return (
    <Stack
      screenOptions={{
        // ログイン後の画面の見出し。白地・紺の太字・下の線
        headerTintColor: COLORS.navy,
        headerStyle: { backgroundColor: COLORS.white, ...headerLine },
        headerTitleStyle: { ...webFont, color: COLORS.navy, fontWeight: 'bold' },
      }}
    >
      <Stack.Screen name="index" options={{ title: '同窓会アプリ', headerShown: false }} />
      <Stack.Screen name="about" options={{ title: '同窓会について', headerShown: false }} />
      <Stack.Screen name="subsidy" options={{ title: '集まりへの補助', headerShown: false }} />
      <Stack.Screen name="privacy" options={{ title: '個人情報の扱い', headerShown: false }} />
      <Stack.Screen name="contact" options={{ title: '問い合わせ', headerShown: false }} />
      <Stack.Screen name="register" options={{ title: '登録する', headerShown: false }} />
      <Stack.Screen name="login" options={{ title: 'ログイン', headerShown: false }} />
      <Stack.Screen name="forgot" options={{ title: 'パスワードを忘れた方', headerShown: false }} />
      <Stack.Screen name="me" options={{ title: '自分の情報' }} />
      <Stack.Screen name="members" options={{ title: '会員の一覧' }} />
      <Stack.Screen name="board" options={{ title: '卒業年の掲示板' }} />
      <Stack.Screen name="board-year" options={{ title: '卒業年の掲示板' }} />
      <Stack.Screen name="board-write" options={{ title: '掲示板に書く' }} />
      <Stack.Screen name="notices/index" options={{ title: 'お知らせ', headerShown: false }} />
      <Stack.Screen name="notices/[id]" options={{ title: 'お知らせ', headerShown: false }} />
      <Stack.Screen name="install" options={{ title: 'ホーム画面に置く', headerShown: false }} />
      <Stack.Screen name="join" options={{ title: '一緒に作りませんか', headerShown: false }} />
      <Stack.Screen name="admin/index" options={{ title: '管理画面' }} />
    </Stack>
  );
}
