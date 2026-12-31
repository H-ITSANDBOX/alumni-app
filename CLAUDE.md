# 同窓会アプリ（alumni-app）

法政大学 理工学部経営システム工学科 ＆ 工学部経営工学科 同窓会のアプリ。
**同窓生が AI と一緒に、自分たちで作って遊ぶ** のがテーマ。作業する人の多くはプログラムを書かない。

## 話し方

- **必ず日本語で答える。** 相手はプログラムを書かない同窓生のことが多い。
- 専門用語は、初めて出たときに一言で説明する（例：「ブランチ（作業用の枝分かれ。本番に影響しない場所）」）。
- 何をしたか、次に相手がやることを、短く番号付きで書く。
- 動かして確かめていないことを「動きます」と言わない。

## 構成

- 画面：Expo（React Native）＋ expo-router。画面は `src/app/`、それ以外は `src/`。Expo の詳しい作法は `AGENTS.md` を読む。
- 裏側：Amplify Gen 2（`amplify/`）。お知らせのデータは `Notice`（誰でも読める、書けるのは admins だけ）。卒業生の登録は `Member`（個人情報。本人と admins だけが読める。ほかの会員には `listPublicMembers` で名前・卒業年・ゼミだけを出す）。
- 読み書きは、お知らせ `src/notices.ts`・会員 `src/members.ts`・HP の文章 `src/siteText.ts`・問い合わせ `src/inquiries.ts`、登録とログインは `src/auth.ts` の関数だけを使う。
- 掲示板・近況の「誰が読める・書ける・消せる」の判定は `amplify/functions/shared/board-logic.ts`（画面からは `src/board.ts`）。
- 裏側の権限を変えたら、`scripts/check-auth.ts` に確かめる項目を足す。
- HP のトップ：見た目は v0 で作った DOM の部品 `src/v0/HomePage.tsx`（1行目 `'use dom'`、決まりは `__tests__/v0-rules.test.ts`）。データは `src/app/index.tsx` が読んで渡す（約束は `src/v0/types.ts`）。色・年表の読み取り・写真の一覧は `src/hp/`。画面の撮影は `scripts/screenshots.sh`。
- 見た目と文章の決まり（色・線・文言・置き場所・誰が直すか）は `docs/design-rules.md`。画面や文章を直す前に読む。
- テスト：`npm test`（Jest）。画面の確認：`npm run web`（パソコンのブラウザ）または `npx expo start`（スマホの Expo Go で QR を読む）。
- 設計：`docs/superpowers/specs/`。参加の手順：`docs/参加の手順.md`。

## 守ること

1. **作業はブランチを切って行い、プルリクエスト（変更の提案）で出す。** `main` に直接 push しない。
2. **自分の試し場所（sandbox）だけを使う。** AWS の profile は `alumni-sb-member` だけ。本番（alumni-prod）には触らない。
3. **sandbox の名前（identifier）は、自分の SSO のユーザー名にする。** 他の人と同じ名前にしない。
   - 作る：`$env:ALUMNI_OWNER='<ユーザー名>'; npx ampx sandbox --identifier <ユーザー名> --profile alumni-sb-member`
   - 消す：`npx ampx sandbox delete --identifier <ユーザー名> --profile alumni-sb-member`
4. **秘密情報（パスワード、鍵、トークン、個人の連絡先）をコード・コミット・ログに書かない。** このリポジトリは公開されている。
5. 機能を足したら、テストを書いて `npm test` を通してから、プルリクエストを出す。
6. 実在の同窓生の個人情報をテストデータに使わない。ダミーだけを使う。
7. UI の文言・説明文は日本語。

## 迷ったら

- 本番や他の人の sandbox に関わりそうな操作、費用がかかりそうな操作は、実行せずに相手に確認する。
- 分からないことは推測で進めず、相手に聞くか、`docs/` を読む。
