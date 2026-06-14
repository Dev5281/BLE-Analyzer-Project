import { Buffer } from 'buffer';

// Decode base64 manufacturer data → company ID + raw bytes
export const parseManufacturerData = (base64) => {
  if (!base64) return null;
  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length < 2) return null;
  const companyId = buffer.readUInt16LE(0);
  const data = buffer.slice(2).toString('hex').toUpperCase();
  return { companyId: `0x${companyId.toString(16).toUpperCase().padStart(4, '0')}`, raw: data };
};

// Decode base64 service data
export const parseServiceData = (serviceData) => {
  if (!serviceData) return {};
  const result = {};
  Object.entries(serviceData).forEach(([uuid, base64]) => {
    const buffer = Buffer.from(base64, 'base64');
    result[uuid] = buffer.toString('hex').toUpperCase();
  });
  return result;
};

// Convert base64 to readable string (for device name, etc.)
export const base64ToString = (base64) => {
  if (!base64) return null;
  return Buffer.from(base64, 'base64').toString('utf-8');
};

// Convert base64 to decimal number (for battery level)
export const base64ToDecimal = (base64) => {
  if (!base64) return null;
  const buffer = Buffer.from(base64, 'base64');
  return buffer[0];
};

export const buildAdvertisementSummary = (device) => ({
  localName: device.localName || null,
  manufacturerData: parseManufacturerData(device.manufacturerData),
  serviceUUIDs: device.serviceUUIDs || [],
  serviceData: parseServiceData(device.serviceData),
  txPowerLevel: device.txPowerLevel || null,
  rssi: device.rssi || null,
  rawManufacturerData: device.manufacturerData || null,
});