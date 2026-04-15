import React from 'react';
import { AreaChart, Area, YAxis, XAxis, ResponsiveContainer, ReferenceLine } from 'recharts';
import { HeartRateReading } from '../types';

interface HeartGraphProps {
  data: HeartRateReading[];
  thresholds: { min: number; max: number };
}

export const HeartGraph: React.FC<HeartGraphProps> = ({ data, thresholds }) => {
  // Filter last 30 points for better visualization
  const displayData = data.slice(-30).map((d, i) => ({ ...d, index: i }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={displayData}>
        <defs>
          <linearGradient id="colorBpm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.3}/>
            <stop offset="95%" stopColor="#00f0ff" stopOpacity={0}/>
          </linearGradient>
        </defs>
        <XAxis dataKey="index" hide />
        <YAxis 
          domain={[40, 180]} 
          hide 
        />
        <ReferenceLine y={thresholds.max} stroke="#ff2e5b" strokeDasharray="3 3" opacity={0.5} />
        <ReferenceLine y={thresholds.min} stroke="#ff2e5b" strokeDasharray="3 3" opacity={0.5} />
        
        <Area 
          type="monotone" 
          dataKey="bpm" 
          stroke="#00f0ff" 
          strokeWidth={3}
          fillOpacity={1} 
          fill="url(#colorBpm)" 
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};