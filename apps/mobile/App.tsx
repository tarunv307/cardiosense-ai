import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MobileProvider } from './src/context/MobileContext';
import { SplashScreen } from './src/screens/SplashScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { ElectrodePlacementScreen } from './src/screens/ElectrodePlacementScreen';
import { GoogleSignInScreen } from './src/screens/GoogleSignInScreen';
import { DeviceScanScreen } from './src/screens/DeviceScanScreen';
import { BlePairingScreen } from './src/screens/BlePairingScreen';
import { DeviceStatusScreen } from './src/screens/DeviceStatusScreen';
import { HomeDashboardScreen } from './src/screens/HomeDashboardScreen';
import { LiveEcgScreen } from './src/screens/LiveEcgScreen';
import { HealthInsightsScreen } from './src/screens/HealthInsightsScreen';
import { FallAlertScreen } from './src/screens/FallAlertScreen';
import { SosConfirmationScreen } from './src/screens/SosConfirmationScreen';
import { ReportsScreen } from './src/screens/ReportsScreen';
import { CaretakerManagementScreen } from './src/screens/CaretakerManagementScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { COLORS } from './src/theme/colors';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.ink,
        tabBarActiveTintColor: COLORS.ink,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: { backgroundColor: COLORS.surface },
      }}
    >
      <Tab.Screen name="Home" component={HomeDashboardScreen} />
      <Tab.Screen name="Live ECG" component={LiveEcgScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <MobileProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Splash"
          screenOptions={{ headerStyle: { backgroundColor: COLORS.surface }, headerTintColor: COLORS.ink }}
        >
          <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
          <Stack.Screen name="ElectrodePlacement" component={ElectrodePlacementScreen} options={{ title: 'Electrodes' }} />
          <Stack.Screen name="GoogleSignIn" component={GoogleSignInScreen} options={{ title: 'Sign In' }} />
          <Stack.Screen name="DeviceScan" component={DeviceScanScreen} options={{ title: 'BLE Scan' }} />
          <Stack.Screen name="BlePairing" component={BlePairingScreen} options={{ title: 'BLE Pairing' }} />
          <Stack.Screen name="DeviceStatus" component={DeviceStatusScreen} options={{ title: 'Device Status' }} />
          <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen name="HealthInsights" component={HealthInsightsScreen} options={{ title: 'Health Insights' }} />
          <Stack.Screen name="FallAlert" component={FallAlertScreen} options={{ headerShown: false }} />
          <Stack.Screen name="SosConfirmation" component={SosConfirmationScreen} options={{ title: 'SOS Status' }} />
          <Stack.Screen name="CaretakerManagement" component={CaretakerManagementScreen} options={{ title: 'Caretakers' }} />
          <Stack.Screen name="Settings" component={SettingsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </MobileProvider>
  );
}
