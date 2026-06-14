import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { colors, shared, font, spacing, radius } from '../theme';
import { monitorCharacteristic } from '../services/BLEService';
import { base64ToDecimal } from '../services/AdvertParser';
import { BATTERY_SERVICE, BATTERY_LEVEL } from '../constants/UUIDs';
import useDeviceStore from '../store/deviceStore';

const MAX_LOGS = 40;

export default function MonitorScreen() {
  const { connectedDevice, connectionStatus, batteryLevel, setBatteryLevel } = useDeviceStore();
  const [rssiHistory, setRssiHistory] = useState([]);
  const [currentRSSI, setCurrentRSSI] = useState(null);
  const [logs, setLogs] = useState([]);
  const rssiInterval = useRef(null);
  const batterySubscription = useRef(null);

  const log = (message, type = 'info') =>
    setLogs(prev => [
      { id: Date.now().toString(), time: new Date().toLocaleTimeString(), message, type },
      ...prev,
    ].slice(0, MAX_LOGS));

  useEffect(() => {
    log(`Connection status → ${connectionStatus}`,
      connectionStatus === 'connected' ? 'success' : 'warning');
  }, [connectionStatus]);

  useEffect(() => {
    if (!connectedDevice || connectionStatus !== 'connected') return;
    log(`Monitoring started for ${connectedDevice.name || connectedDevice.id}`, 'success');

    // Poll RSSI every 2s
    rssiInterval.current = setInterval(async () => {
      try {
        const d = await connectedDevice.readRSSI();
        setCurrentRSSI(d.rssi);
        setRssiHistory(prev => [...prev.slice(-19), { time: new Date().toLocaleTimeString(), value: d.rssi }]);
        log(`RSSI: ${d.rssi} dBm`);
      } catch (e) {
        log(`RSSI read error: ${e.message}`, 'error');
      }
    }, 2000);

    // Monitor battery notifications
    try {
      batterySubscription.current = monitorCharacteristic(
        connectedDevice.id, BATTERY_SERVICE, BATTERY_LEVEL,
        (value) => {
          const lvl = base64ToDecimal(value);
          setBatteryLevel(lvl);
          log(`Battery update → ${lvl}%`, 'success');
        }
      );
      log('Battery notifications subscribed', 'success');
    } catch {
      log('Battery Service not available on this device', 'warning');
    }

    return () => {
      clearInterval(rssiInterval.current);
      batterySubscription.current?.remove();
      log('Monitoring stopped', 'warning');
    };
  }, [connectedDevice, connectionStatus]);

  const getRSSIColor = (rssi) => {
    if (!rssi) return colors.textMuted;
    if (rssi >= -60) return colors.success;
    if (rssi >= -70) return colors.yellow;
    if (rssi >= -80) return colors.warning;
    return colors.error;
  };

  const logColor = {
    info: colors.primary, success: colors.success,
    warning: colors.warning, error: colors.error,
  };

  if (!connectedDevice) {
    return (
      <View style={shared.emptyCenter}>
        <Text style={shared.emptyText}>No device connected</Text>
        <Text style={shared.emptySubText}>Go to Scanner → tap a device → Connect</Text>
      </View>
    );
  }

  return (
    <ScrollView style={shared.container}>

      {/* Stat cards */}
      <View style={styles.row}>
        <View style={[shared.card, styles.statCard]}>
          <Text style={styles.statLabel}>RSSI</Text>
          <Text style={[styles.statValue, { color: getRSSIColor(currentRSSI) }]}>
            {currentRSSI ? `${currentRSSI}` : '—'}
          </Text>
          {currentRSSI && <Text style={styles.statUnit}>dBm</Text>}
        </View>

        <View style={[shared.card, styles.statCard]}>
          <Text style={styles.statLabel}>Battery</Text>
          <Text style={[styles.statValue, { color: batteryLevel !== null ? colors.success : colors.textMuted }]}>
            {batteryLevel !== null ? `${batteryLevel}` : 'N/A'}
          </Text>
          {batteryLevel !== null && <Text style={styles.statUnit}>%</Text>}
        </View>

        <View style={[shared.card, styles.statCard]}>
          <Text style={styles.statLabel}>Status</Text>
          <Text style={[styles.statValue, {
            color: connectionStatus === 'connected' ? colors.success : colors.warning,
            fontSize: font.md,
          }]}>
            {connectionStatus}
          </Text>
        </View>
      </View>

      {/* RSSI Bar Graph */}
      {rssiHistory.length > 0 && (
        <View style={shared.card}>
          <Text style={shared.sectionTitle}>RSSI History</Text>
          <View style={styles.graph}>
            {rssiHistory.map((p, i) => {
              const pct = Math.max(5, Math.min(100, ((p.value + 100) / 60) * 100));
              return (
                <View key={i} style={styles.bar}>
                  <View style={[styles.barFill, { height: `${pct}%`, backgroundColor: getRSSIColor(p.value) }]} />
                  <Text style={styles.barVal}>{p.value}</Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.graphMeta}>
            Latest: {rssiHistory[rssiHistory.length - 1]?.time}
          </Text>
        </View>
      )}

      {/* Event Log */}
      <View style={shared.card}>
        <Text style={shared.sectionTitle}>Event Log</Text>
        {logs.map(entry => (
          <View key={entry.id} style={styles.logRow}>
            <Text style={styles.logTime}>{entry.time}</Text>
            <Text style={[styles.logDot, { color: logColor[entry.type] }]}>●</Text>
            <Text style={styles.logMsg}>{entry.message}</Text>
          </View>
        ))}
        {logs.length === 0 && <Text style={shared.naText}>Waiting for events…</Text>}
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: spacing.lg },
  statLabel: { fontSize: font.sm, color: colors.textMuted, fontWeight: '600', marginBottom: 4 },
  statValue: { fontSize: font.xxl, fontWeight: '700' },
  statUnit: { fontSize: font.sm, color: colors.textMuted },
  graph: {
    flexDirection: 'row', alignItems: 'flex-end',
    height: 80, gap: 3, marginBottom: spacing.xs,
  },
  bar: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  barFill: { width: '100%', borderRadius: 3, minHeight: 4 },
  barVal: { fontSize: 7, color: colors.textMuted, marginTop: 2 },
  graphMeta: { fontSize: font.sm, color: colors.textMuted, textAlign: 'right' },
  logRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: colors.border,
  },
  logTime: { fontSize: font.sm, color: colors.textMuted, width: 72 },
  logDot: { fontSize: 10, marginRight: spacing.sm, marginTop: 1 },
  logMsg: { fontSize: font.sm, color: colors.textPrimary, flex: 1 },
});