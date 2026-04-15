// services/bluetoothService.ts
// Uses @capacitor-community/bluetooth-le
import { BleClient, numbersToDataView, numberToUUID } from '@capacitor-community/bluetooth-le';

// ESP32 Heart Rate Service UUIDs (customize these based on your ESP32 code)
const HEART_RATE_SERVICE = '0000180d-0000-1000-8000-00805f9b34fb';
const HEART_RATE_MEASUREMENT = '00002a37-0000-1000-8000-00805f9b34fb';

let connectedDeviceId: string | null = null;

export async function initBluetooth() {
  try {
    await BleClient.initialize({ androidNeverForLocation: true });
    console.log('Bluetooth initialized');
    return true;
  } catch (e) {
    console.error('Bluetooth initialize failed', e);
    return false;
  }
}

export async function scanAndConnect(onBpmReceived: (bpm: number) => void): Promise<boolean> {
  try {
    // Initialize Bluetooth first
    const initialized = await initBluetooth();
    if (!initialized) {
      throw new Error('Bluetooth initialization failed. Please enable Bluetooth and try again.');
    }
    
    console.log('Starting BLE scan for heart rate devices...');
    
    // Request device with heart rate service
    const device = await BleClient.requestDevice({
      services: [HEART_RATE_SERVICE],
      optionalServices: [HEART_RATE_SERVICE],
      namePrefix: 'ESP32'
    });
    
    if (!device || !device.deviceId) {
      throw new Error('No device selected');
    }
    
    console.log('Device found:', device.name || device.deviceId);
    connectedDeviceId = device.deviceId;
    
    // Connect to device with timeout
    console.log('Connecting to device...');
    await BleClient.connect(device.deviceId, (deviceId) => {
      console.log(`Device ${deviceId} disconnected`);
      connectedDeviceId = null;
    });
    
    console.log('Connected successfully');
    
    // Small delay to ensure connection is stable
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Start notifications for heart rate
    console.log('Starting heart rate notifications...');
    await BleClient.startNotifications(
      device.deviceId,
      HEART_RATE_SERVICE,
      HEART_RATE_MEASUREMENT,
      (value) => {
        try {
          // Parse heart rate value
          const dataView = value;
          const flags = dataView.getUint8(0);
          let bpm: number;
          
          if (flags & 0x01) {
            // Heart Rate Value Format is UINT16
            bpm = dataView.getUint16(1, true);
          } else {
            // Heart Rate Value Format is UINT8
            bpm = dataView.getUint8(1);
          }
          
          // Validate BPM range
          if (bpm > 0 && bpm < 255) {
            console.log('Heart rate received:', bpm);
            onBpmReceived(bpm);
          }
        } catch (parseError) {
          console.error('Error parsing heart rate data:', parseError);
        }
      }
    );
    
    console.log('Notifications started successfully');
    return true;
    
  } catch (error: any) {
    console.error('BLE connection error:', error);
    connectedDeviceId = null;
    
    // Provide more specific error messages
    if (error.message?.includes('User cancelled')) {
      throw new Error('Device selection cancelled');
    } else if (error.message?.includes('not enabled')) {
      throw new Error('Bluetooth is not enabled. Please enable Bluetooth and try again.');
    } else if (error.message?.includes('permission')) {
      throw new Error('Bluetooth permission denied. Enable in Settings > Apps > LifeRhythm > Permissions.');
    } else if (error.message?.includes('No device')) {
      throw new Error('No device selected. Please try again.');
    } else {
      throw new Error(error.message || 'Failed to connect to device. Make sure the ESP32 is powered on and nearby.');
    }
  }
}

export async function disconnect() {
  if (connectedDeviceId) {
    try {
      await BleClient.disconnect(connectedDeviceId);
      console.log('Disconnected from device');
    } catch (e) {
      console.warn('Disconnect error:', e);
    }
    connectedDeviceId = null;
  }
}

export function isConnected(): boolean {
  return connectedDeviceId !== null;
}
