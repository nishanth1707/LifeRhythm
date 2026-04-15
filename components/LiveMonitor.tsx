import React from 'react';
import { HeartRateReading, AlertState } from '../types';
import { HeartGraph } from './HeartGraph';
import { Heart, AlertTriangle } from 'lucide-react';

interface LiveMonitorProps {
  currentReading: HeartRateReading | null;
  history: HeartRateReading[];
  alertState: AlertState;
  thresholds: { min: number; max: number };
}

export const LiveMonitor: React.FC<LiveMonitorProps> = ({ 
  currentReading, 
  history, 
  alertState,
  thresholds 
}) => {
  const bpm = currentReading?.bpm || '--';
  const isBeating = currentReading && currentReading.bpm > 0;
  
  // Calculate animation duration based on BPM (60 / BPM)
  const beatDuration = typeof bpm === 'number' && bpm > 0 ? 60 / bpm : 0;
  const animationStyle = isBeating ? {
    animation: `heartbeat ${beatDuration}s infinite`
  } : {};

  return (
    <div className="space-y-6 pb-20">
      {/* Alert Banner */}
      {alertState.active && (
        <div className="animate-pulse bg-luxury-danger/20 border border-luxury-danger text-luxury-danger p-4 rounded-2xl flex items-center gap-3 mx-6">
          <AlertTriangle className="shrink-0" />
          <div>
            <p className="font-bold text-sm uppercase tracking-wider">Warning</p>
            <p className="text-xs">{alertState.message}</p>
          </div>
        </div>
      )}

      {/* Main Circular Display */}
      <div className="flex flex-col items-center justify-center py-8 relative">
        {/* Outer Glow Ring */}
        <div className={`absolute w-72 h-72 rounded-full blur-3xl opacity-20 transition-colors duration-1000
          ${alertState.active ? 'bg-luxury-danger' : 'bg-luxury-accent'}`} 
        />
        
        <div className="relative z-10 flex flex-col items-center">
          <Heart 
            size={64} 
            className={`mb-4 transition-colors duration-300 ${
              alertState.active ? 'text-luxury-danger fill-luxury-danger' : 'text-luxury-accent fill-luxury-accent/20'
            }`}
            style={animationStyle}
          />
          
          <div className="flex items-baseline gap-2">
            <span className="text-8xl font-thin tracking-tighter text-white">
              {bpm}
            </span>
            <span className="text-xl text-gray-400 font-light uppercase tracking-widest">BPM</span>
          </div>

          <div className={`mt-4 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase border
            ${alertState.active 
              ? 'border-luxury-danger text-luxury-danger bg-luxury-danger/10' 
              : 'border-luxury-success text-luxury-success bg-luxury-success/10'
            }`}>
            {alertState.active ? 'Abnormal Rhythm' : 'Normal Rhythm'}
          </div>
        </div>
      </div>

      {/* Graph */}
      <div className="glass-panel mx-4 p-4 rounded-3xl shadow-xl">
        <div className="flex justify-between items-center mb-4 px-2">
          <h3 className="text-sm text-gray-400 font-medium uppercase tracking-wider">Real-time Trend</h3>
          <div className="flex gap-4 text-[10px] text-gray-500">
             <span>Min: {thresholds.min}</span>
             <span>Max: {thresholds.max}</span>
          </div>
        </div>
        <div className="h-48 w-full">
          <HeartGraph data={history} thresholds={thresholds} />
        </div>
      </div>
    </div>
  );
};