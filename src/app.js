import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from './theme';

import ScannerScreen      from './screens/ScannerScreen';
import DeviceDetailScreen from './screens/DeviceDetailScreen';
import MonitorScreen      from './screens/MonitorScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.white,
          headerTitleStyle: { fontWeight: '700' },
        }}
      >
        <Stack.Screen name="Scanner"      component={ScannerScreen}      options={{ title: 'BLE Scanner' }} />
        <Stack.Screen name="DeviceDetail" component={DeviceDetailScreen} options={{ title: 'Device Detail', headerShown: false }} />
        <Stack.Screen name="Monitor"      component={MonitorScreen}      options={{ title: 'Live Monitor' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}