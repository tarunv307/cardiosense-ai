import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'CardioSense AI',
  slug: 'tarun',
  owner: 'tarunsfxos-team',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'cardiosense',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  splash: {
    image: './assets/splash.png',
    backgroundColor: '#FBF7F4',
    resizeMode: 'contain',
  },
  extra: {
    eas: {
      projectId: 'bed24583-384f-4df2-b909-a4a58aec27ba',
    },
  },
  android: {
    package: process.env.ANDROID_PACKAGE_ID || 'com.cardiosense.ai',
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0E1A2B',
    },
    permissions: [
      'android.permission.BLUETOOTH',
      'android.permission.BLUETOOTH_ADMIN',
      'android.permission.BLUETOOTH_SCAN',
      'android.permission.BLUETOOTH_CONNECT',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.VIBRATE',
    ],
  },
  plugins: [
    'expo-dev-client',
    [
      'expo-build-properties',
      {
        android: {
          kotlinVersion: '1.9.24',
        },
      },
    ],
    [
      'react-native-ble-plx',
      {
        isBackgroundEnabled: false,
        modes: ['central'],
        bluetoothAlwaysPermission: 'CardioSense AI uses Bluetooth to stream ECG and motion data from your chest monitor.',
      },
    ],
  ],
});
