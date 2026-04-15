export interface HeartRateReading {
  timestamp: number;
  bpm: number;
  status: 'normal' | 'high' | 'low';
}

export interface AppSettings {
  minThreshold: number;
  maxThreshold: number;
  soundEnabled: boolean;
  volume: number;
  demoMode: boolean;
  connectionMode: 'ble' | 'wifi';
  wifiIp: string;
}

export enum ConnectionStatus {
  DISCONNECTED = 'disconnected',
  SCANNING = 'scanning',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  ERROR = 'error',
}

export interface AlertState {
  active: boolean;
  type: 'high' | 'low' | null;
  message: string;
}
