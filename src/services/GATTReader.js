import { readCharacteristic } from './BLEService';
import { base64ToString, base64ToDecimal } from './AdvertParser';
import {
  DEVICE_INFO_SERVICE, BATTERY_SERVICE,
  MANUFACTURER_NAME, MODEL_NUMBER, FIRMWARE_REVISION,
  HARDWARE_REVISION, SOFTWARE_REVISION, SERIAL_NUMBER,
  BATTERY_LEVEL,
} from '../constants/UUIDs';

const safeRead = async (deviceId, service, char) => {
  try {
    const val = await readCharacteristic(deviceId, service, char);
    return base64ToString(val);
  } catch {
    return null;
  }
};

export const readDeviceInfo = async (deviceId) => {
  const [manufacturer, model, firmware, hardware, software, serial] = await Promise.all([
    safeRead(deviceId, DEVICE_INFO_SERVICE, MANUFACTURER_NAME),
    safeRead(deviceId, DEVICE_INFO_SERVICE, MODEL_NUMBER),
    safeRead(deviceId, DEVICE_INFO_SERVICE, FIRMWARE_REVISION),
    safeRead(deviceId, DEVICE_INFO_SERVICE, HARDWARE_REVISION),
    safeRead(deviceId, DEVICE_INFO_SERVICE, SOFTWARE_REVISION),
    safeRead(deviceId, DEVICE_INFO_SERVICE, SERIAL_NUMBER),
  ]);
  return { manufacturer, model, firmware, hardware, software, serial };
};

export const readBatteryLevel = async (deviceId) => {
  try {
    const val = await readCharacteristic(deviceId, BATTERY_SERVICE, BATTERY_LEVEL);
    return base64ToDecimal(val); // returns 0-100
  } catch {
    return null; // device doesn't support Battery Service
  }
};

export const getServicesAndCharacteristics = async (device) => {
  const services = await device.services();
  const result = [];
  for (const service of services) {
    const characteristics = await service.characteristics();
    result.push({
      uuid: service.uuid,
      isPrimary: service.isPrimary,
      characteristics: characteristics.map(c => ({
        uuid: c.uuid,
        isReadable: c.isReadable,
        isWritableWithResponse: c.isWritableWithResponse,
        isWritableWithoutResponse: c.isWritableWithoutResponse,
        isNotifiable: c.isNotifiable,
        isIndicatable: c.isIndicatable,
      })),
    });
  }
  return result;
};