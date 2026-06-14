import { create } from 'zustand';

const useDeviceStore = create((set, get) => ({
  scannedDevices: {},
  connectedDevice: null,
  connectionStatus: 'disconnected', // disconnected | connecting | connected | error
  services: [],
  deviceInfo: null,
  batteryLevel: null,
  advertisementMap: {},

  addOrUpdateDevice: (device) => set(state => ({
    scannedDevices: {
      ...state.scannedDevices,
      [device.id]: {
        id: device.id,
        name: device.name || device.localName || 'Unknown',
        rssi: device.rssi,
        isConnectable: device.isConnectable,
        rawDevice: device,
        lastSeen: Date.now(),
      },
    },
  })),

  setAdvertisement: (deviceId, data) => set(state => ({
    advertisementMap: { ...state.advertisementMap, [deviceId]: data },
  })),

  setConnectedDevice: (device) => set({ connectedDevice: device }),

  setConnectionStatus: (status) => set({ connectionStatus: status }),

  setServices: (services) => set({ services }),

  setDeviceInfo: (info) => set({ deviceInfo: info }),

  setBatteryLevel: (level) => set({ batteryLevel: level }),

  clearDevices: () => set({ scannedDevices: {} }),

  reset: () => set({
    connectedDevice: null,
    connectionStatus: 'disconnected',
    services: [],
    deviceInfo: null,
    batteryLevel: null,
  }),
}));

export default useDeviceStore;