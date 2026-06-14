import { BleManager, State } from 'react-native-ble-plx';
import { PermissionsAndroid, Platform } from 'react-native';

const manager = new BleManager();

export const requestBLEPermissions = async () => {
  console.log('BLEService: requestBLEPermissions', Platform.OS, Platform.Version);
  if (Platform.OS === 'android') {
    if (Platform.Version >= 31) {
      const results = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
      ]);
      console.log('BLEService: android permission results', results);
      return Object.values(results).every(r => r === PermissionsAndroid.RESULTS.GRANTED);
    } else {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      console.log('BLEService: android location permission result', result);
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
  }
  console.log('BLEService: iOS permissions assumed granted');
  return true; // iOS handles permissions via Info.plist
};

export const waitForBluetooth = (callback) => {
  console.log('BLEService: waitForBluetooth start');
  const subscription = manager.onStateChange(state => {
    console.log('BLEService: bluetooth state changed', state);
    if (state === State.PoweredOn) {
      console.log('BLEService: bluetooth powered on, invoking callback');
      callback();
      subscription.remove();
    }
  }, true);
  return subscription;
};

export const startScan = (onDeviceFound, onError) => {
  console.log('BLEService: startScan called (allowDuplicates=true, scanMode=2)');
  manager.startDeviceScan(null, { allowDuplicates: true, scanMode: 2 }, (error, device) => {
    if (error) {
      console.error('BLEService: startDeviceScan error', error);
      onError(error);
      return;
    }
    if (device) {
      console.log('BLEService: device discovered', {
        id: device.id,
        name: device.name || device.localName,
        rssi: device.rssi,
        isConnectable: device.isConnectable,
      });
      onDeviceFound(device);
    }
  });
};

export const stopScan = () => {
  console.log('BLEService: stopScan called');
  manager.stopDeviceScan();
};

export const connectToDevice = async (deviceId) => {
  console.log('BLEService: connectToDevice', deviceId);
  const device = await manager.connectToDevice(deviceId);
  console.log('BLEService: device connected at manager layer', device.id);
  await device.discoverAllServicesAndCharacteristics();
  console.log('BLEService: discovered services and characteristics for', device.id);
  return device;
};

export const disconnectDevice = async (deviceId) => {
  console.log('BLEService: disconnectDevice', deviceId);
  await manager.cancelDeviceConnection(deviceId);
};

export const isDeviceConnected = async (deviceId) => {
  const connected = await manager.isDeviceConnected(deviceId);
  console.log('BLEService: isDeviceConnected', deviceId, connected);
  return connected;
};

export const readCharacteristic = async (deviceId, serviceUUID, charUUID) => {
  const char = await manager.readCharacteristicForDevice(deviceId, serviceUUID, charUUID);
  return char.value; // base64 encoded
};

export const monitorCharacteristic = (deviceId, serviceUUID, charUUID, onUpdate) => {
  return manager.monitorCharacteristicForDevice(deviceId, serviceUUID, charUUID, (error, char) => {
    if (error) { console.warn('Monitor error:', error); return; }
    if (char) onUpdate(char.value);
  });
};

export const getBleManager = () => manager;