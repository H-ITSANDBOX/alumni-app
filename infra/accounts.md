# AWS の構成の記録

2026-12-19 に作成。秘密情報（パスワード・鍵）は書かない。

## アカウント

| 名前 | ID | 役割 |
|---|---|---|
| itsandboxhosei | 555111848813 | 管理用（Organizations・Identity Center・請求のまとめ）。このプロジェクトのリソースは置かない。既存の ITSANDBOX の仕組みはそのまま |
| alumni-prod | 080272959228 | 本番。Amplify Hosting と本番の裏側。参加者は入れない |
| alumni-sandbox | 455968674137 | 参加者の試し場所（Amplify sandbox） |

- 新しい2つのアカウントのメールアドレスは、会長が管理する受信箱の別名（アカウントごとに別）。公開リポジトリなので具体的なアドレスは書かない。引き継ぎのときに直接伝える。
- 作成時のタグ：`Project=alumni-hub`、`ManagedBy=claude-code`。
- アカウントの削除は、作成から90日たたないとできない。

## 入り方（IAM Identity Center、us-east-1）

- 入口：`https://d-90663cfc8b.awsapps.com/start`
- インスタンス：`arn:aws:sso:::instance/ssoins-7223efc83d1cf9cb`、ID ストア `d-90663cfc8b`

| 許可セット | 中身 | 持続時間 |
|---|---|---|
| AlumniAdmin | AdministratorAccess | 1時間 |
| AlumniDev | AmplifyBackendDeployFullAccess ＋ ReadOnlyAccess | 8時間 |
| AlumniMember | AmplifyBackendDeployFullAccess ＋ ReadOnlyAccess（alumni-sandbox にだけ割り当てる） | 8時間 |

| ユーザー | 割り当て |
|---|---|
| kaicho | 555111848813：AlumniAdmin・AlumniDev ／ alumni-prod：AlumniAdmin・AlumniDev ／ alumni-sandbox：AlumniAdmin・AlumniMember |

手元の profile（`C:\Users\hozak\.aws\config`、`sso_session = alumni`）：

| profile | アカウント | 許可セット |
|---|---|---|
| alumni-admin / alumni-dev | 555111848813 | AlumniAdmin / AlumniDev |
| alumni-prod-admin / alumni-prod-dev | alumni-prod | AlumniAdmin / AlumniDev |
| alumni-sb-admin / alumni-sb-member | alumni-sandbox | AlumniAdmin / AlumniMember |

サインイン：`aws sso login --profile alumni-admin`（1回で全 profile が使える）

## CDK の準備（bootstrap）

- alumni-prod・alumni-sandbox の ap-northeast-1 で実行済み（`npx cdk bootstrap aws://<ID>/ap-northeast-1 --tags Project=alumni-hub --tags ManagedBy=claude-code`）。

## 予算

| アカウント | 名前 | 月額 | 知らせ |
|---|---|---|---|
| alumni-prod | alumni-prod-monthly | 20ドル | 実績80%・100%で会長のメール |
| alumni-sandbox | alumni-sandbox-monthly | 30ドル | 実績80%・100%で会長のメール |

- 既存の「StudentGroup-Monthly-Budget」（管理アカウント、月50ドル、組織全体）は、80%・100%で会長のほか `stu.hosei.ac.jp` の4件にも届く。新しいアカウントの費用も含まれる。設定は変えていない。

## コスト配分タグ

- 管理アカウントで `Owner`・`Project` を有効化済み（2026-12-19）。Cost Explorer で参加者ごと・プロジェクトごとの費用を見られる（反映まで最大24時間）。

## 本番の公開（Amplify Hosting）

- alumni-prod の ap-northeast-1 に、**今までの Amplify Hosting** のアプリ `alumni-app`（アプリ ID `d3fq3f0emc8ff5`）を置く。GitHub の `H-ITSANDBOX/alumni-app` の `main` を自動で組み立てる（2026-12-19）。
- 本番の URL：https://main.d3fq3f0emc8ff5.amplifyapp.com
- **新しい「Amplify Gen 3」（2026-11-30 公開の別の製品）は使わない。** Gen 3 はリポジトリの `amplify.yml` を読まず、ログインとデータの裏側（Amplify Gen 2）も組み立てない。Amplify の画面が Gen 3 になっていたら、https://ap-northeast-1.console.aws.amazon.com/amplify/apps から入る。
- サービスロール：`AmplifySSRLoggingRole-…`（AmplifyBackendDeployFullAccess 付き。画面が作成）。
- ページの振り分け：拡張子のないアドレスはすべて `/index.html` を返す（200）。`/notices` などを直接開いても正常に表示される。
- 本番の管理者：会長の1人（admins グループ）。増やすときは Cognito の画面でユーザーを作り、admins に入れる。
