import { fetchAuthSession } from 'aws-amplify/auth';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../amplify/data/resource';

// データの裏側とやりとりする共通の部品。画面からは直接使わず、notices.ts や members.ts などの関数を使う
let client: ReturnType<typeof generateClient<Schema>> | null = null;
export function getClient() {
  client ??= generateClient<Schema>();
  return client;
}

export function throwIfErrors(errors: readonly unknown[] | undefined) {
  if (errors && errors.length > 0) {
    throw new Error(JSON.stringify(errors));
  }
}

// 読み方を選ぶ。admins の人はログインすると別の役割になり、ゲスト用の読み方では読めないため、
// ログイン中はログインの証明（userPool）で読む
export function readAuthMode(signedIn: boolean): 'userPool' | 'identityPool' {
  return signedIn ? 'userPool' : 'identityPool';
}

export async function currentReadAuthMode() {
  try {
    const { tokens } = await fetchAuthSession();
    return readAuthMode(Boolean(tokens?.accessToken));
  } catch {
    return readAuthMode(false);
  }
}
