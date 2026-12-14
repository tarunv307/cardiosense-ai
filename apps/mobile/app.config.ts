import type { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'CardioSense AI',
  slug: 'cardiosense-ai',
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
      'react-native-ble-plx',
      {
        isBackgroundEnabled: false,
        modes: ['central'],
        bluetoothAlwaysPermission: 'CardioSense AI uses Bluetooth to stream ECG and motion data from your chest monitor.',
      },
    ],
  ],
});
