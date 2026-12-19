// テストの中にはスマホの保存領域が無いので、公式のモックに差し替える
// （Amplify は require(...).default を読むので default でも出す）
jest.mock('@react-native-async-storage/async-storage', () => {
  const mock = require('@react-native-async-storage/async-storage/jest/async-storage-mock');
  return { __esModule: true, default: mock.default ?? mock };
});

// 通信状態の確認（NetInfo）もテストの中には無いので、公式のモックに差し替える
jest.mock('@react-native-community/netinfo', () =>
  require('@react-native-community/netinfo/jest/netinfo-mock.js'),
);
