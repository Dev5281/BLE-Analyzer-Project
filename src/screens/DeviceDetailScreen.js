import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator,
} from 'react-native';
import { colors, shared, font, spacing, radius } from '../theme';
import { connectToDevice, disconnectDevice, readCharacteristic, isDeviceConnected } from '../services/BLEService';
import { readDeviceInfo, readBatteryLevel, getServicesAndCharacteristics } from '../services/GATTReader';
import { base64ToString } from '../services/AdvertParser';
import useDeviceStore from '../store/deviceStore';

const TABS = ['Advertisement', 'Device Info', 'Services', 'Battery'];

export default function DeviceDetailScreen({ route }) {
  const { deviceId } = route.params;
  const {
    scannedDevices, advertisementMap,
    connectedDevice, setConnectedDevice,
    connectionStatus, setConnectionStatus,
    services, setServices,
    deviceInfo, setDeviceInfo,
    batteryLevel, setBatteryLevel,
  } = useDeviceStore();

  const device = scannedDevices[deviceId];
  const advert = advertisementMap[deviceId];

  const [activeTab, setActiveTab] = useState('Advertisement');
  const [loading, setLoading] = useState(false);
  const [charValues, setCharValues] = useState({});
  const [readingChar, setReadingChar] = useState(null);
  const [lastBatteryUpdate, setLastBatteryUpdate] = useState(null);

  // ── Connection ──────────────────────────────────────────

  const handleConnect = async () => {
    setLoading(true);
    setConnectionStatus('connecting');
    try {
      const connected = await connectToDevice(deviceId);
      setConnectedDevice(connected);
      const connectedState = await isDeviceConnected(deviceId);
      console.log('DeviceDetailScreen: manager reports isDeviceConnected=', connectedState);
      setConnectionStatus(connectedState ? 'connected' : 'disconnected');
      const [info, battery, svcList] = await Promise.all([
        readDeviceInfo(deviceId),
        readBatteryLevel(deviceId),
        getServicesAndCharacteristics(connected),
      ]);
      setDeviceInfo(info);
      if (battery !== null) {
        setBatteryLevel(battery);
        setLastBatteryUpdate(new Date().toLocaleTimeString());
      }
      setServices(svcList);
    } catch (e) {
      setConnectionStatus('error');
      console.error('Connect error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDisconnect = async () => {
    await disconnectDevice(deviceId);
    setConnectionStatus('disconnected');
    setConnectedDevice(null);
  };

  // ── Characteristic read ─────────────────────────────────

  const handleReadChar = async (serviceUUID, charUUID) => {
    setReadingChar(charUUID);
    try {
      const value = await readCharacteristic(connectedDevice.id, serviceUUID, charUUID);
      const str = base64ToString(value);
      const isPrintable = str && /^[\x20-\x7E]+$/.test(str);
      const decoded = isPrintable
        ? str
        : Buffer.from(value, 'base64').toString('hex').toUpperCase().match(/.{1,2}/g).join(' ');
      setCharValues(prev => ({ ...prev, [charUUID]: decoded }));
    } catch (e) {
      setCharValues(prev => ({ ...prev, [charUUID]: 'Error: ' + e.message }));
    } finally {
      setReadingChar(null);
    }
  };

  // ── Status helpers ──────────────────────────────────────

  const statusColor = {
    connected: colors.success,
    connecting: colors.yellow,
    disconnected: colors.textMuted,
    error: colors.error,
  }[connectionStatus] || colors.textMuted;

  const getRSSILabel = (rssi) => {
    if (rssi >= -60) return 'Excellent';
    if (rssi >= -70) return 'Good';
    if (rssi >= -80) return 'Fair';
    return 'Weak';
  };

  const getCharProps = (char) => {
    const props = [];
    if (char.isReadable) props.push('Read');
    if (char.isWritableWithResponse) props.push('Write');
    if (char.isWritableWithoutResponse) props.push('Write*');
    if (char.isNotifiable) props.push('Notify');
    if (char.isIndicatable) props.push('Indicate');
    return props;
  };

  // ── Render helpers ──────────────────────────────────────

  const InfoRow = ({ label, value }) =>
    value ? (
      <View style={shared.row}>
        <Text style={shared.label}>{label}</Text>
        <Text style={shared.value}>{value}</Text>
      </View>
    ) : null;

  // ── Tab content ─────────────────────────────────────────

  const renderAdvertisement = () => (
    <View>
      <View style={shared.card}>
        <Text style={shared.sectionTitle}>Signal</Text>
        <InfoRow label="RSSI" value={advert?.rssi ? `${advert.rssi} dBm (${getRSSILabel(advert.rssi)})` : null} />
        <InfoRow label="TX Power" value={advert?.txPowerLevel != null ? `${advert.txPowerLevel} dBm` : null} />
        <View style={styles.rssiBar}>
          <View style={[
            styles.rssiBarFill,
            {
              width: `${Math.max(0, Math.min(100, ((advert?.rssi + 100) / 60) * 100))}%`,
              backgroundColor: advert?.rssi >= -60 ? colors.success : advert?.rssi >= -70 ? colors.yellow : colors.error,
            },
          ]} />
        </View>
      </View>

      <View style={shared.card}>
        <Text style={shared.sectionTitle}>Identifiers</Text>
        <InfoRow label="Local Name" value={advert?.localName} />
        <InfoRow label="Connectable" value={device?.isConnectable ? 'Yes' : 'No'} />
        <InfoRow label="Company ID" value={advert?.manufacturerData?.companyId} />
        <InfoRow label="Manufacturer Raw" value={advert?.manufacturerData?.raw} />
      </View>

      <View style={shared.card}>
        <Text style={shared.sectionTitle}>Service UUIDs ({advert?.serviceUUIDs?.length || 0})</Text>
        {advert?.serviceUUIDs?.length > 0
          ? advert.serviceUUIDs.map((uuid, i) => (
              <Text key={i} style={[shared.mono, { paddingVertical: 3 }]}>⬡ {uuid}</Text>
            ))
          : <Text style={shared.naText}>No service UUIDs advertised</Text>
        }
      </View>

      <View style={shared.card}>
        <Text style={shared.sectionTitle}>Raw Advertisement</Text>
        {advert?.rawManufacturerData
          ? <Text style={shared.mono}>{advert.rawManufacturerData}</Text>
          : <Text style={shared.naText}>No raw data available</Text>
        }
      </View>
    </View>
  );

  const renderDeviceInfo = () => (
    <View style={shared.card}>
      <Text style={shared.sectionTitle}>Device Information Service</Text>
      {deviceInfo ? (
        <>
          <InfoRow label="Manufacturer" value={deviceInfo.manufacturer} />
          <InfoRow label="Model Number" value={deviceInfo.model} />
          <InfoRow label="Firmware" value={deviceInfo.firmware} />
          <InfoRow label="Hardware" value={deviceInfo.hardware} />
          <InfoRow label="Software" value={deviceInfo.software} />
          <InfoRow label="Serial Number" value={deviceInfo.serial} />
          {!Object.values(deviceInfo).some(Boolean) && (
            <Text style={shared.naText}>Device Information Service not available</Text>
          )}
        </>
      ) : (
        <Text style={shared.naText}>
          {connectionStatus === 'connected'
            ? 'Device Information Service (0x180A) not supported'
            : 'Connect to device to read device info'}
        </Text>
      )}
    </View>
  );

  const renderServices = () => (
    <View>
      {services.length === 0 ? (
        <View style={shared.card}>
          <Text style={shared.naText}>
            {connectionStatus === 'connected'
              ? 'No services discovered'
              : 'Connect to device to discover services'}
          </Text>
        </View>
      ) : (
        services.map(svc => (
          <View key={svc.uuid} style={shared.card}>
            <Text style={[shared.sectionTitle, { marginBottom: spacing.xs }]}>
              {getKnownServiceName(svc.uuid)}
            </Text>
            <Text style={[shared.mono, { marginBottom: spacing.md }]}>{svc.uuid}</Text>

            {svc.characteristics.map(char => (
              <View key={char.uuid} style={styles.charBlock}>
                <Text style={styles.charName}>{getKnownCharName(char.uuid)}</Text>
                <Text style={shared.mono}>{char.uuid}</Text>

                <View style={styles.propRow}>
                  {getCharProps(char).map(p => (
                    <View key={p} style={styles.propBadge}>
                      <Text style={styles.propText}>{p}</Text>
                    </View>
                  ))}
                </View>

                {char.isReadable && connectionStatus === 'connected' && (
                  <TouchableOpacity
                    style={styles.readBtn}
                    onPress={() => handleReadChar(svc.uuid, char.uuid)}
                    disabled={readingChar === char.uuid}
                  >
                    <Text style={styles.readBtnText}>
                      {readingChar === char.uuid ? 'Reading...' : 'Read'}
                    </Text>
                  </TouchableOpacity>
                )}

                {charValues[char.uuid] && (
                  <View style={styles.valueBox}>
                    <Text style={styles.valueText}>{charValues[char.uuid]}</Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        ))
      )}
    </View>
  );

  const renderBattery = () => (
    <View style={shared.card}>
      <Text style={shared.sectionTitle}>Battery Service (0x180F)</Text>
      {batteryLevel !== null ? (
        <>
          <View style={styles.batteryOuter}>
            <View style={[
              styles.batteryFill,
              {
                width: `${batteryLevel}%`,
                backgroundColor: batteryLevel > 30 ? colors.success : colors.error,
              },
            ]} />
            <Text style={styles.batteryLabel}>{batteryLevel}%</Text>
          </View>
          <InfoRow label="Last Updated" value={lastBatteryUpdate || '—'} />
        </>
      ) : (
        <Text style={shared.naText}>
          {connectionStatus === 'connected'
            ? 'Battery Service (0x180F) not supported by this device. Many devices use proprietary battery reporting instead of the standard GATT service.'
            : 'Connect to device to check battery status'}
        </Text>
      )}
    </View>
  );

  // ── Main render ─────────────────────────────────────────

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerName}>{device?.name || 'Unknown Device'}</Text>
        <Text style={styles.headerId}>{deviceId}</Text>
        <Text style={[styles.headerStatus, { color: statusColor }]}>● {connectionStatus}</Text>

        {loading ? (
          <ActivityIndicator color={colors.white} style={{ marginTop: spacing.md }} />
        ) : connectionStatus === 'connected' ? (
          <>
            <TouchableOpacity style={[shared.dangerBtn, { marginTop: spacing.sm }]} onPress={handleDisconnect}>
              <Text style={shared.primaryBtnText}>Disconnect</Text>
            </TouchableOpacity>
            <Text style={styles.noteText}>
              BLE GATT connections often do not appear in Android system Bluetooth settings.
            </Text>
          </>
        ) : (
          <TouchableOpacity style={[shared.primaryBtn, { backgroundColor: colors.white, marginTop: spacing.sm }]} onPress={handleConnect}>
            <Text style={[shared.primaryBtnText, { color: colors.primary }]}>Connect</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      <ScrollView style={styles.tabContent}>
        {activeTab === 'Advertisement' && renderAdvertisement()}
        {activeTab === 'Device Info'   && renderDeviceInfo()}
        {activeTab === 'Services'      && renderServices()}
        {activeTab === 'Battery'       && renderBattery()}
      </ScrollView>
    </View>
  );
}

// ── Known UUID labels ───────────────────────────────────

const getKnownServiceName = (uuid) => ({
  '0000180f-0000-1000-8000-00805f9b34fb': '🔋 Battery Service',
  '0000180a-0000-1000-8000-00805f9b34fb': 'ℹ️ Device Information',
  '00001800-0000-1000-8000-00805f9b34fb': '📡 Generic Access',
  '00001801-0000-1000-8000-00805f9b34fb': '⚙️ Generic Attribute',
}[uuid] || 'Unknown Service');

const getKnownCharName = (uuid) => ({
  '00002a19-0000-1000-8000-00805f9b34fb': 'Battery Level',
  '00002a29-0000-1000-8000-00805f9b34fb': 'Manufacturer Name',
  '00002a24-0000-1000-8000-00805f9b34fb': 'Model Number',
  '00002a26-0000-1000-8000-00805f9b34fb': 'Firmware Revision',
  '00002a27-0000-1000-8000-00805f9b34fb': 'Hardware Revision',
  '00002a28-0000-1000-8000-00805f9b34fb': 'Software Revision',
  '00002a25-0000-1000-8000-00805f9b34fb': 'Serial Number',
  '00002a00-0000-1000-8000-00805f9b34fb': 'Device Name',
  '00002a01-0000-1000-8000-00805f9b34fb': 'Appearance',
}[uuid] || 'Unknown Characteristic');

// ── Local styles ────────────────────────────────────────

const styles = StyleSheet.create({
  header: {
    backgroundColor: colors.primary,
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  headerName: { color: colors.white, fontSize: font.xl, fontWeight: '700' },
  headerId: { color: colors.primaryMuted, fontSize: font.sm, marginTop: 2 },
  headerStatus: { fontSize: font.md, fontWeight: '600', marginTop: spacing.sm },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1, paddingVertical: spacing.md,
    alignItems: 'center', borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { fontSize: font.sm, color: colors.textMuted, fontWeight: '500' },
  tabTextActive: { color: colors.primary, fontWeight: '700' },
  tabContent: { flex: 1, padding: spacing.lg },
  rssiBar: {
    height: 8, backgroundColor: colors.border,
    borderRadius: radius.sm, marginTop: spacing.sm, overflow: 'hidden',
  },
  rssiBarFill: { height: '100%', borderRadius: radius.sm },
  charBlock: {
    borderLeftWidth: 3, borderLeftColor: colors.primaryMuted,
    paddingLeft: spacing.md, paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  charName: { fontSize: font.md, fontWeight: '600', color: colors.textPrimary },
  propRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  propBadge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm,
  },
  propText: { fontSize: font.sm, color: colors.primary, fontWeight: '600' },
  readBtn: {
    backgroundColor: colors.primary, paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1, borderRadius: radius.sm,
    alignSelf: 'flex-start', marginTop: spacing.sm,
  },
  readBtnText: { color: colors.white, fontSize: font.sm, fontWeight: '600' },
  valueBox: {
    backgroundColor: colors.successLight, padding: spacing.sm,
    borderRadius: radius.sm, marginTop: spacing.xs,
  },
  valueText: { fontSize: font.md, color: colors.successDark, fontFamily: 'monospace' },
  batteryOuter: {
    height: 32, backgroundColor: colors.border, borderRadius: radius.sm,
    overflow: 'hidden', justifyContent: 'center', marginBottom: spacing.md,
  },
  batteryFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  batteryLabel: {
    fontSize: font.lg, fontWeight: '700',
    color: colors.white, paddingLeft: spacing.md, zIndex: 1,
  },
  noteText: {
    color: colors.primaryLight,
    marginTop: spacing.sm,
    fontSize: font.sm,
    lineHeight: 18,
  },
});