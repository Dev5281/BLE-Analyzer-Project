import React, { useEffect, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { colors, shared, font, spacing, radius } from '../theme';
import { requestBLEPermissions, startScan, stopScan, waitForBluetooth } from '../services/BLEService';
import { buildAdvertisementSummary } from '../services/AdvertParser';
import useDeviceStore from '../store/deviceStore';

export default function ScannerScreen({ navigation }) {
  const [scanning, setScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState('Idle');
  const { scannedDevices, addOrUpdateDevice, setAdvertisement, clearDevices } = useDeviceStore();

  useEffect(() => {
    console.log('ScannerScreen mounted');
    return () => {
      stopScan();
      console.log('ScannerScreen unmounted - stopScan called');
    };
  }, []);

  const handleStopScan = () => {
    console.log('ScannerScreen: stopScan requested');
    stopScan();
    setScanning(false);
    setScanStatus('Scan stopped');
  };

  const handleScan = async () => {
    console.log('ScannerScreen: starting scan');
    const granted = await requestBLEPermissions();
    console.log('ScannerScreen: BLE permission granted?', granted);
    if (!granted) {
      Alert.alert('Permission Denied', 'Bluetooth permissions are required to scan.');
      setScanStatus('Permissions denied');
      return;
    }
    clearDevices();
    setScanning(true);
    setScanStatus('Waiting for Bluetooth');

    const sub = waitForBluetooth(() => {
      console.log('ScannerScreen: Bluetooth powered on - starting device scan');
      setScanStatus('Scanning for BLE devices');
      startScan(
        (device) => {
          addOrUpdateDevice(device);
          setAdvertisement(device.id, buildAdvertisementSummary(device));
        },
        (err) => {
          console.error('Scan error:', err);
          setScanStatus(`Scan failed: ${err.message}`);
          setScanning(false);
        }
      );
    });

    setTimeout(() => {
      console.log('ScannerScreen: stopping scan after timeout');
      stopScan();
      setScanning(false);
      setScanStatus('Scan completed');
      sub.remove?.();
    }, 10000);
  };

  const getRSSIColor = (rssi) => {
    if (rssi >= -60) return colors.success;
    if (rssi >= -70) return colors.yellow;
    if (rssi >= -80) return colors.warning;
    return colors.error;
  };

  const devices = Object.values(scannedDevices).sort((a, b) => b.rssi - a.rssi);

  return (
    <View style={shared.container}>

      <TouchableOpacity
        style={shared.primaryBtn}
        onPress={scanning ? handleStopScan : handleScan}
      >
        {scanning
          ? <ActivityIndicator color={colors.white} />
          : <Text style={shared.primaryBtnText}>Start Scan</Text>}
      </TouchableOpacity>

      <Text style={styles.count}>
        {scanning ? 'Scanning...' : `${devices.length} device(s) found`}
      </Text>
      <Text style={styles.statusText}>{scanStatus}</Text>

      <FlatList
        data={devices}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={shared.card}
            onPress={() => navigation.navigate('DeviceDetail', { deviceId: item.id })}
          >
            <Text style={styles.deviceName}>{item.name}</Text>
            <Text style={styles.deviceId}>{item.id}</Text>

            <View style={styles.tagRow}>
              <View style={[styles.tag, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.tagText, { color: colors.primary }]}>
                  RSSI: {item.rssi} dBm
                </Text>
              </View>
              <View style={[
                styles.tag,
                { backgroundColor: item.isConnectable ? colors.successLight : colors.errorLight },
              ]}>
                <Text style={[
                  styles.tagText,
                  { color: item.isConnectable ? colors.successDark : colors.errorDark },
                ]}>
                  {item.isConnectable ? '● Connectable' : '● Not connectable'}
                </Text>
              </View>
              <View style={[styles.rssiDot, { backgroundColor: getRSSIColor(item.rssi) }]} />
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          !scanning && (
            <View style={shared.emptyCenter}>
              <Text style={shared.emptyText}>No devices found</Text>
              <Text style={shared.emptySubText}>Press Start Scan to discover nearby BLE devices</Text>
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  count: { fontSize: font.sm, color: colors.textMuted, marginVertical: spacing.sm },
  statusText: { fontSize: font.sm, color: colors.textMuted, marginBottom: spacing.sm },
  deviceName: { fontSize: font.lg, fontWeight: '600', color: colors.textPrimary },
  deviceId: { fontSize: font.sm, color: colors.textMuted, marginTop: 2 },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  tag: { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm },
  tagText: { fontSize: font.sm, fontWeight: '500' },
  rssiDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 'auto' },
});