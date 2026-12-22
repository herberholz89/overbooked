// Jest only. With Reanimated's Jest resolver, worklets run their web build, which has no UI runtime to
// hand Gesture Handler. Gesture callbacks here run on the JS side anyway (runOnJS), so give it a stand-in.
jest.mock('react-native-worklets', () => ({
  ...jest.requireActual('react-native-worklets'),
  getUIRuntimeHolder: () => ({}),
}));
