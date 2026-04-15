import React from 'react';
import { AppSettings, ConnectionStatus } from '../types';
import { Sliders, Volume2, VolumeX, Wifi, Bluetooth, Radio, Info, AlertTriangle } from 'lucide-react';

interface SettingsPanelProps {
  settings: AppSettings;
  updateSettings: (newSettings: Partial<AppSettings>) => void;
  connectBle: () => void;
  connectWifi: () => void;
  disconnect: () => void;
  status: ConnectionStatus;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ 
  settings, 
  updateSettings,
  connectBle,
  connectWifi,
  disconnect,
  status
}) => {
  const isHttps = window.location.protocol === 'https:';

  const handleConnectionToggle = (mode: 'ble' | 'wifi') => {
    updateSettings({ connectionMode: mode });
  };

  const handleConnect = () => {
    if (status === ConnectionStatus.CONNECTED) {
      disconnect();
    } else {
      if (settings.connectionMode === 'ble') connectBle();
      else connectWifi();
    }
  };

  return (
    <div className="px-4 pb-24 space-y-8">
      {/* Connection Card */}
      <section className="glass-panel p-6 rounded-3xl space-y-6">
        <div className="flex items-center gap-2 text-luxury-accent mb-2">
          <Radio size={20} />
          <h2 className="text-sm font-bold uppercase tracking-widest">Device Connection</h2>
        </div>

        <div className="grid grid-cols-2 gap-3 p-1 bg-luxury-800 rounded-xl">
          <button
            onClick={() => handleConnectionToggle('ble')}
            className={`flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold uppercase transition-all ${
              settings.connectionMode === 'ble' 
                ? 'bg-luxury-700 text-white shadow-lg' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Bluetooth size={16} />
            Bluetooth
          </button>
          <button
            onClick={() => handleConnectionToggle('wifi')}
            className={`flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold uppercase transition-all ${
              settings.connectionMode === 'wifi' 
                ? 'bg-luxury-700 text-white shadow-lg' 
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <Wifi size={16} />
            WiFi
          </button>
        </div>

        {settings.connectionMode === 'wifi' && (
          <div className="space-y-3">
            <label className="text-xs text-gray-400 ml-1">ESP32 IP Address</label>
            <input 
              type="text" 
              value={settings.wifiIp}
              onChange={(e) => updateSettings({ wifiIp: e.target.value })}
              onBlur={(e) => updateSettings({ wifiIp: e.target.value.trim() })}
              placeholder="192.168.4.1"
              className="w-full bg-luxury-900 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-luxury-accent transition-colors"
            />
            <div className="flex items-start gap-2 p-3 bg-blue-500/10 rounded-lg text-[10px] text-blue-400">
              <Info size={12} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold mb-1">WiFi Setup:</p>
                <p>1. Connect your phone to the same WiFi as ESP32</p>
                <p>2. Check ESP32 OLED display for IP address</p>
                <p>3. Enter the IP above and tap Connect</p>
              </div>
            </div>
            {isHttps && (
              <div className="flex items-start gap-2 p-2 bg-yellow-500/10 rounded-lg text-[10px] text-yellow-500">
                <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                <p>
                  HTTPS detected. WebSocket connections to local devices may fail. 
                  Try using the app over HTTP or use Bluetooth instead.
                </p>
              </div>
            )}
          </div>
        )}

        {settings.connectionMode === 'ble' && (
          <div className="flex items-start gap-2 p-3 bg-blue-500/10 rounded-lg text-[10px] text-blue-400">
            <Info size={12} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold mb-1">Bluetooth Setup:</p>
              <p>1. Enable Bluetooth on your phone</p>
              <p>2. Make sure ESP32 is powered on</p>
              <p>3. Tap Connect and select "ESP32_HeartRate"</p>
            </div>
          </div>
        )}

        {/* Connection Status Indicator */}
        {status !== ConnectionStatus.DISCONNECTED && status !== ConnectionStatus.ERROR && (
          <div className={`flex items-center justify-center gap-2 p-3 rounded-xl text-xs font-medium ${
            status === ConnectionStatus.CONNECTED 
              ? 'bg-green-500/10 text-green-400' 
              : 'bg-blue-500/10 text-blue-400'
          }`}>
            {status === ConnectionStatus.SCANNING && (
              <>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                <span>Scanning for devices...</span>
              </>
            )}
            {status === ConnectionStatus.CONNECTING && (
              <>
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
                <span>Connecting to device...</span>
              </>
            )}
            {status === ConnectionStatus.CONNECTED && (
              <>
                <div className="w-2 h-2 bg-green-400 rounded-full" />
                <span>Connected - Receiving data</span>
              </>
            )}
          </div>
        )}

        <button
          onClick={handleConnect}
          disabled={status === ConnectionStatus.CONNECTING || status === ConnectionStatus.SCANNING}
          className={`w-full py-4 rounded-xl font-bold uppercase tracking-wider text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
            status === ConnectionStatus.CONNECTED
              ? 'bg-luxury-danger/10 text-luxury-danger hover:bg-luxury-danger/20'
              : 'bg-luxury-accent text-luxury-900 hover:bg-cyan-400'
          }`}
        >
          {status === ConnectionStatus.CONNECTED 
            ? 'Disconnect' 
            : status === ConnectionStatus.CONNECTING || status === ConnectionStatus.SCANNING
              ? 'Connecting...'
              : 'Connect Device'}
        </button>
      </section>

      {/* Thresholds */}
      <section className="glass-panel p-6 rounded-3xl space-y-6">
        <div className="flex items-center gap-2 text-luxury-accent mb-2">
          <Sliders size={20} />
          <h2 className="text-sm font-bold uppercase tracking-widest">Safety Thresholds</h2>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-gray-400">
              <span>Minimum BPM Alert</span>
              <span className="text-white font-mono">{settings.minThreshold} BPM</span>
            </div>
            <input 
              type="range" 
              min="30" 
              max="100" 
              value={settings.minThreshold}
              onChange={(e) => updateSettings({ minThreshold: parseInt(e.target.value) })}
              className="w-full h-1 bg-white/40 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-luxury-accent"
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-gray-400">
              <span>Maximum BPM Alert</span>
              <span className="text-white font-mono">{settings.maxThreshold} BPM</span>
            </div>
            <input 
              type="range" 
              min="100" 
              max="220" 
              value={settings.maxThreshold}
              onChange={(e) => updateSettings({ maxThreshold: parseInt(e.target.value) })}
              className="w-full h-1 bg-white/40 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-luxury-danger"
            />
          </div>
        </div>
      </section>

      {/* App Prefs */}
      <section className="glass-panel p-6 rounded-3xl space-y-4">
         <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-gray-300">
              {settings.soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
              <span className="text-sm font-medium">Alert Sounds</span>
            </div>
            <button 
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                settings.soundEnabled ? 'bg-luxury-accent' : 'bg-luxury-800'
              }`}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-300 ${
                settings.soundEnabled ? 'left-7' : 'left-1'
              }`} />
            </button>
         </div>
         
         {settings.soundEnabled && (
            <div className="space-y-2 pt-2">
              <div className="flex justify-between text-xs text-gray-400">
                <span>Volume</span>
                <span>{Math.round(settings.volume * 100)}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.1"
                value={settings.volume}
                onChange={(e) => updateSettings({ volume: parseFloat(e.target.value) })}
                className="w-full h-1 bg-white/40 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
              />
            </div>
         )}

         <div className="h-px bg-white/5 my-2" />

         <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-gray-300">
              <Info size={20} />
              <div className="flex flex-col">
                <span className="text-sm font-medium">Demo Mode</span>
                <span className="text-[10px] text-gray-500">Simulate sensor data</span>
              </div>
            </div>
            <button 
              onClick={() => updateSettings({ demoMode: !settings.demoMode })}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                settings.demoMode ? 'bg-purple-500' : 'bg-luxury-800'
              }`}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform duration-300 ${
                settings.demoMode ? 'left-7' : 'left-1'
              }`} />
            </button>
         </div>
      </section>
    </div>
  );
};