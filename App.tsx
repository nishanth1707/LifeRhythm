import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { LiveMonitor } from './components/LiveMonitor';
import { HistoryList } from './components/HistoryList';
import { SettingsPanel } from './components/SettingsPanel';
import { AiInsights } from './components/AiInsights';
import { HeartRateReading, AppSettings, ConnectionStatus, AlertState } from './types';
import { audioService } from './services/audioService';

const STORAGE_KEY_SETTINGS = 'life_rhythm_settings';
const STORAGE_KEY_HISTORY = 'life_rhythm_history';

const DEFAULT_SETTINGS: AppSettings = {
  minThreshold: 50,
  maxThreshold: 120,
  soundEnabled: true,
  volume: 0.5,
  demoMode: false,
  connectionMode: 'ble',
  wifiIp: '192.168.4.1',
};

// Standard Service Alias for maximum compatibility
const HR_SERVICE_ALIAS = 'heart_rate';
const HR_CHARACTERISTIC_UUID = '00002a37-0000-1000-8000-00805f9b34fb';

export default function App() {
  // State
  const [activeTab, setActiveTab] = useState('monitor');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(ConnectionStatus.DISCONNECTED);
  const [currentReading, setCurrentReading] = useState<HeartRateReading | null>(null);
  const [history, setHistory] = useState<HeartRateReading[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [alertState, setAlertState] = useState<AlertState>({ active: false, type: null, message: '' });
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Refs for persistent logic
  const demoInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const bleDeviceRef = useRef<any>(null);
  const bleServerRef = useRef<any>(null);
  const wakeLockRef = useRef<any>(null);

  // Load persistent data
  useEffect(() => {
    const savedSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
    const savedHistory = localStorage.getItem(STORAGE_KEY_HISTORY);
    if (savedSettings) setSettings(JSON.parse(savedSettings));
    if (savedHistory) setHistory(JSON.parse(savedHistory));
  }, []);

  // Save settings on change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  }, [settings]);

  // Save history on change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
  }, [history]);

  // Wake Lock Implementation for 24/7 Monitoring
  useEffect(() => {
    const requestWakeLock = async () => {
      try {
        // Cast navigator to any because wakeLock types might be missing in some envs
        if ('wakeLock' in navigator) {
          wakeLockRef.current = await (navigator as any).wakeLock.request('screen');
          console.log('Screen Wake Lock acquired - App will run in background');
          
          wakeLockRef.current.addEventListener('release', () => {
            console.log('Screen Wake Lock released');
          });
        }
      } catch (err: any) {
        // Gracefully handle policy denial
        if (err.name === 'NotAllowedError' || err.message?.includes('permissions policy')) {
           console.warn('Screen Wake Lock denied by permission policy. Background monitoring may be limited.');
        } else {
           console.warn('Wake Lock request failed:', err);
        }
      }
    };

    // Request on mount
    requestWakeLock();

    // Re-acquire if visibility changes (e.g. user switches tabs and comes back)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !wakeLockRef.current) {
        requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Handle Alert Logic
  useEffect(() => {
    if (!currentReading) {
      setAlertState({ active: false, type: null, message: '' });
      return;
    }

    let newAlert: AlertState = { active: false, type: null, message: '' };

    if (currentReading.bpm < settings.minThreshold) {
      newAlert = {
        active: true,
        type: 'low',
        message: `Heart rate too low (<${settings.minThreshold} BPM)`
      };
    } else if (currentReading.bpm > settings.maxThreshold) {
      newAlert = {
        active: true,
        type: 'high',
        message: `Heart rate too high (>${settings.maxThreshold} BPM)`
      };
    }

    setAlertState(newAlert);

    if (newAlert.active && settings.soundEnabled) {
      audioService.playAlert(settings.volume);
    }

  }, [currentReading, settings.minThreshold, settings.maxThreshold, settings.soundEnabled, settings.volume]);

  // Process incoming BPM
  const handleNewBpm = useCallback((bpm: number) => {
    const reading: HeartRateReading = {
      timestamp: Date.now(),
      bpm,
      status: (bpm >= settings.minThreshold && bpm <= settings.maxThreshold) ? 'normal' : (bpm > settings.maxThreshold ? 'high' : 'low')
    };
    
    setCurrentReading(reading);
    setHistory(prev => [...prev.slice(-49), reading]); // Keep last 50
  }, [settings.minThreshold, settings.maxThreshold]);


  // Demo Mode Logic
  useEffect(() => {
    if (settings.demoMode) {
      if (connectionStatus !== ConnectionStatus.CONNECTED) {
        setConnectionStatus(ConnectionStatus.CONNECTED);
      }

      let tick = 0;
      demoInterval.current = setInterval(() => {
        // Demo Cycle: 40 seconds total loop
        const cycle = tick % 40;
        let baseBpm = 75;

        if (cycle >= 10 && cycle < 20) {
          // Simulate High BPM (approx 135)
          baseBpm = 135 + Math.sin(tick) * 5;
        } else if (cycle >= 30 && cycle < 40) {
          // Simulate Low BPM (approx 45)
          baseBpm = 45 + Math.sin(tick) * 3;
        } else {
          // Normal Resting (approx 75)
          baseBpm = 75 + Math.sin(tick * 0.5) * 10;
        }

        // Add random sensor noise
        const noise = (Math.random() - 0.5) * 4;
        const bpm = Math.round(baseBpm + noise);
        
        handleNewBpm(bpm);
        tick++;
      }, 1000);
    } else {
      if (demoInterval.current) clearInterval(demoInterval.current);
      // Only disconnect if we are in a "fake" connected state from demo mode
      if (connectionStatus === ConnectionStatus.CONNECTED && !bleDeviceRef.current && !wsRef.current) {
         setConnectionStatus(ConnectionStatus.DISCONNECTED);
         setCurrentReading(null);
      }
    }

    return () => {
      if (demoInterval.current) clearInterval(demoInterval.current);
    };
  }, [settings.demoMode, handleNewBpm]);

  // BLE Connection using Capacitor plugin
  const connectBle = async () => {
    try {
      setErrorMessage('');
      setConnectionStatus(ConnectionStatus.SCANNING);
      
      console.log('Starting Bluetooth connection...');
      const { scanAndConnect } = await import('./services/bluetoothService');
      
      await scanAndConnect((bpm: number) => {
        handleNewBpm(bpm);
      });
      
      console.log('Bluetooth connected successfully');
      setConnectionStatus(ConnectionStatus.CONNECTED);
      if (settings.demoMode) setSettings(s => ({...s, demoMode: false}));
      
    } catch (error: any) {
      console.error("BLE Error:", error);
      
      // Extract meaningful error message
      let msg = error.message || "Bluetooth connection failed.";
      
      // Don't show error for user cancellation
      if (msg.includes('cancelled') || msg.includes('User cancelled')) {
        setConnectionStatus(ConnectionStatus.DISCONNECTED);
        return;
      }
      
      setErrorMessage(msg);
      setConnectionStatus(ConnectionStatus.ERROR);
      
      // Auto-clear error after 5 seconds
      setTimeout(() => {
        setConnectionStatus(ConnectionStatus.DISCONNECTED);
        setErrorMessage('');
      }, 5000);
    }
  };

  // WiFi Connection (WebSocket)
  const connectWifi = async () => {
    try {
      setErrorMessage('');
      
      console.log('Starting WiFi connection to:', settings.wifiIp);
      const { connectWiFi } = await import('./services/wifiService');
      
      await connectWiFi(
        settings.wifiIp,
        (bpm: number) => {
          handleNewBpm(bpm);
        },
        (status) => {
          console.log('WiFi status changed:', status);
          switch (status) {
            case 'connecting':
              setConnectionStatus(ConnectionStatus.CONNECTING);
              break;
            case 'connected':
              setConnectionStatus(ConnectionStatus.CONNECTED);
              if (settings.demoMode) setSettings(s => ({...s, demoMode: false}));
              break;
            case 'disconnected':
              setConnectionStatus(ConnectionStatus.DISCONNECTED);
              break;
            case 'error':
              setConnectionStatus(ConnectionStatus.ERROR);
              break;
          }
        }
      );
      
      console.log('WiFi connected successfully');
      
    } catch (error: any) {
      console.error("WiFi Error:", error);
      
      // Extract meaningful error message
      let msg = error.message || "WiFi connection failed.";
      
      setErrorMessage(msg);
      setConnectionStatus(ConnectionStatus.ERROR);
      
      // Auto-clear error after 5 seconds
      setTimeout(() => {
        setConnectionStatus(ConnectionStatus.DISCONNECTED);
        setErrorMessage('');
      }, 5000);
    }
  };

  const disconnect = async () => {
    try {
      if (settings.connectionMode === 'ble') {
        const { disconnect: bleDisconnect } = await import('./services/bluetoothService');
        await bleDisconnect();
      } else if (settings.connectionMode === 'wifi') {
        const { disconnectWiFi } = await import('./services/wifiService');
        disconnectWiFi();
      }
    } catch (e) {
      console.warn('Disconnect error:', e);
    }
    
    bleDeviceRef.current = null;
    wsRef.current = null;
    setConnectionStatus(ConnectionStatus.DISCONNECTED);
    setCurrentReading(null);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen bg-luxury-900 text-white selection:bg-luxury-accent selection:text-luxury-900">
      <div className="max-w-md mx-auto min-h-screen bg-luxury-950 shadow-2xl relative">
        <Header 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          connectionStatus={connectionStatus} 
        />

        {errorMessage && (
           <div className="mx-4 mb-4 p-3 bg-luxury-danger/20 border border-luxury-danger/50 rounded-xl text-xs text-luxury-danger font-medium text-center animate-pulse">
             {errorMessage}
           </div>
        )}

        <main className="fade-in">
          {activeTab === 'monitor' && (
            <LiveMonitor 
              currentReading={currentReading}
              history={history}
              alertState={alertState}
              thresholds={{ min: settings.minThreshold, max: settings.maxThreshold }}
            />
          )}

          {activeTab === 'history' && (
            <HistoryList history={history} />
          )}

          {activeTab === 'insights' && (
            <AiInsights history={history} />
          )}

          {activeTab === 'settings' && (
            <SettingsPanel 
              settings={settings}
              updateSettings={(newS) => setSettings(s => ({...s, ...newS}))}
              connectBle={connectBle}
              connectWifi={connectWifi}
              disconnect={disconnect}
              status={connectionStatus}
            />
          )}
        </main>
      </div>
    </div>
  );
}