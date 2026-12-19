import { App, Tags } from 'aws-cdk-lib';
import { SandboxWatchStack } from '../lib/stack';

// 知らせ先のメールは公開リポジトリに書かない。デプロイ時に環境変数 ALUMNI_ALERT_EMAIL で渡す
const alertEmail = process.env.ALUMNI_ALERT_EMAIL;
if (!alertEmail) {
  throw new Error('環境変数 ALUMNI_ALERT_EMAIL（知らせ先のメール）を設定してから実行してください');
}

const app = new App();
const stack = new SandboxWatchStack(app, 'AlumniSandboxWatch', {
  env: { account: '455968674137', region: 'ap-northeast-1' },
  alertEmail,
});
Tags.of(stack).add('Project', 'alumni-hub');
Tags.of(stack).add('ManagedBy', 'claude-code');
