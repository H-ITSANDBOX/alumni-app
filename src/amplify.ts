import '@aws-amplify/react-native';
import { Amplify } from 'aws-amplify';
// amplify_outputs.json は裏側の接続先。リポジトリには入れない（sandbox や本番の組み立てで作られる）
import outputs from '../amplify_outputs.json';

Amplify.configure(outputs);
