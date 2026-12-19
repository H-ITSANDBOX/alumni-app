import { Duration, Stack, type StackProps, TimeZone } from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { RetentionDays } from 'aws-cdk-lib/aws-logs';
import { Schedule, ScheduleExpression } from 'aws-cdk-lib/aws-scheduler';
import { LambdaInvoke } from 'aws-cdk-lib/aws-scheduler-targets';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subs from 'aws-cdk-lib/aws-sns-subscriptions';
import type { Construct } from 'constructs';
import * as path from 'node:path';

// 使われていない sandbox を毎朝9時（日本時間）に調べ、あれば会長にメールで知らせる
export class SandboxWatchStack extends Stack {
  constructor(scope: Construct, id: string, props: StackProps & { alertEmail: string }) {
    super(scope, id, props);

    const topic = new sns.Topic(this, 'IdleTopic', { topicName: 'alumni-sandbox-idle' });
    topic.addSubscription(new subs.EmailSubscription(props.alertEmail));

    const fn = new NodejsFunction(this, 'Checker', {
      entry: path.join(__dirname, '../lambda/handler.ts'),
      runtime: Runtime.NODEJS_22_X,
      timeout: Duration.minutes(1),
      logRetention: RetentionDays.ONE_MONTH,
      environment: { TOPIC_ARN: topic.topicArn, IDLE_DAYS: '14' },
    });
    topic.grantPublish(fn);
    fn.addToRolePolicy(
      new iam.PolicyStatement({ actions: ['cloudformation:ListStacks', 'cloudformation:DescribeStacks'], resources: ['*'] }),
    );

    new Schedule(this, 'Daily', {
      schedule: ScheduleExpression.cron({ minute: '0', hour: '9', timeZone: TimeZone.ASIA_TOKYO }),
      target: new LambdaInvoke(fn),
    });
  }
}
