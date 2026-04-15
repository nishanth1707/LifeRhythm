/* services/wifiService.ts */

let wsConnection: WebSocket | null = null;
let reconnectTimer: any = null;

export async function connectWiFi(
  ip: string, 
  onBpmReceived: (bpm: number) => void,
  onStatusChange: (status: 'connecting' | 'connected' | 'disconnected' | 'error') => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      // Disconnect any existing connection first
      if (wsConnection) {
        console.log('Closing existing WebSocket connection...');
        wsConnection.close();
        wsConnection = null;
      }
      
      // Clean up IP address
      let cleanIp = ip
        .replace('ws://', '')
        .replace('wss://', '')
        .replace('http://', '')
        .replace('https://', '')
        .trim();
      
      // Remove port if included
      if (cleanIp.includes(':')) {
        cleanIp = cleanIp.split(':')[0];
      }
      
      // Validate IP address format
      const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
      if (!cleanIp || !ipPattern.test(cleanIp)) {
        reject(new Error('Invalid IP address format. Example: 192.168.4.1'));
        return;
      }
      
      // Validate IP octets
      const octets = cleanIp.split('.');
      if (octets.some(octet => parseInt(octet) > 255)) {
        reject(new Error('Invalid IP address. Each number must be 0-255.'));
        return;
      }
      
      // Use ws:// for local connections (ESP32 doesn't support WSS)
      const wsUrl = `ws://${cleanIp}:81`;
      console.log('Connecting to WebSocket:', wsUrl);
      
      onStatusChange('connecting');
      
      try {
        wsConnection = new WebSocket(wsUrl);
      } catch (wsError) {
        console.error('WebSocket creation failed:', wsError);
        reject(new Error('Failed to create WebSocket connection. Check your network.'));
        return;
      }
      
      const connectionTimeout = setTimeout(() => {
        if (wsConnection && wsConnection.readyState !== WebSocket.OPEN) {
          console.log('Connection timeout - closing WebSocket');
          wsConnection.close();
          wsConnection = null;
          onStatusChange('error');
          reject(new Error('Connection timeout. Make sure ESP32 is on and connected to WiFi.'));
        }
      }, 10000);
      
      wsConnection.onopen = () => {
        clearTimeout(connectionTimeout);
        console.log('✓ WebSocket connected successfully');
        onStatusChange('connected');
        resolve();
      };
      
      wsConnection.onmessage = (event) => {
        try {
          console.log('Received data:', event.data);
          
          // Try parsing as JSON first
          try {
            const data = JSON.parse(event.data);
            const bpm = data.bpm || data.heartRate || data.hr;
            if (bpm && !isNaN(Number(bpm)) && Number(bpm) > 0) {
              onBpmReceived(Number(bpm));
            }
          } catch (jsonError) {
            // If not JSON, try parsing as plain number
            const bpm = Number(event.data);
            if (!isNaN(bpm) && bpm > 0) {
              onBpmReceived(bpm);
            }
          }
        } catch (e) {
          console.error('Error processing message:', e);
        }
      };
      
      wsConnection.onerror = (error) => {
        clearTimeout(connectionTimeout);
        console.error('WebSocket error:', error);
        onStatusChange('error');
        
        // Provide more specific error message
        let errorMsg = 'Connection failed. ';
        if (cleanIp.startsWith('192.168.4.')) {
          errorMsg += 'Make sure you are connected to the ESP32 WiFi network.';
        } else {
          errorMsg += 'Make sure ESP32 and phone are on the same WiFi network.';
        }
        
        reject(new Error(errorMsg));
      };
      
      wsConnection.onclose = (event) => {
        clearTimeout(connectionTimeout);
        console.log('WebSocket closed. Code:', event.code, 'Reason:', event.reason);
        onStatusChange('disconnected');
        wsConnection = null;
        
        // Only reject if we haven't resolved yet (connection never opened)
        if (event.code !== 1000 && event.code !== 1001) {
          reject(new Error('Connection closed unexpectedly. Check ESP32 power and WiFi.'));
        }
      };
      
    } catch (error: any) {
      console.error('WiFi connection error:', error);
      onStatusChange('error');
      reject(new Error(error.message || 'Failed to connect via WiFi'));
    }
  });
}

export function disconnectWiFi() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  
  if (wsConnection) {
    wsConnection.close();
    wsConnection = null;
  }
}

export function isWiFiConnected(): boolean {
  return wsConnection !== null && wsConnection.readyState === WebSocket.OPEN;
}

// Legacy functions for backward compatibility
export async function fetchHeartRate(ip: string, path='/heartbeat') {
  try {
    const url = ip.startsWith('http') ? `${ip}${path}` : `http://${ip}${path}`;
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) throw new Error('Network response not OK');
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      return data.hr ?? data.heartRate ?? data.value ?? data;
    } else {
      const text = await res.text();
      const n = parseInt(text.replace(/[^0-9]/g, ''), 10);
      return Number.isFinite(n) ? n : text;
    }
  } catch (e) {
    console.error('fetchHeartRate error', e);
    throw e;
  }
}

export async function testPing(ip: string) {
  try {
    const url = ip.startsWith('http') ? `${ip}/ping` : `http://${ip}/ping`;
    const res = await fetch(url);
    return res.ok;
  } catch (e) { return false; }
}
