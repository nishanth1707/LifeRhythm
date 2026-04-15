import React from 'react';
import { HeartRateReading } from '../types';
import { Download, Clock, TrendingUp, Activity } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

interface HistoryListProps {
  history: HeartRateReading[];
}

export const HistoryList: React.FC<HistoryListProps> = ({ history }) => {
  const handleExport = async () => {
    if (history.length === 0) return;

    const csvHeader = "Timestamp,BPM,Status\n";
    const csvRows = history.map(row => 
      `${new Date(row.timestamp).toISOString()},${row.bpm},${row.status}`
    ).join("\n");

    const csvContent = csvHeader + csvRows;
    const fileName = `life_rhythm_${new Date().toISOString().slice(0,10)}.csv`;

    // Use Capacitor Filesystem + Share on native platforms
    if (Capacitor.isNativePlatform()) {
      try {
        // Write file to cache directory
        const result = await Filesystem.writeFile({
          path: fileName,
          data: csvContent,
          directory: Directory.Cache,
          encoding: Encoding.UTF8
        });

        // Share the file
        await Share.share({
          title: 'Heart Rate Data Export',
          text: 'Life Rhythm heart rate data',
          url: result.uri,
          dialogTitle: 'Export CSV Data'
        });

        console.log('CSV exported successfully');
      } catch (err) {
        console.error("Export failed:", err);
        alert("Export failed. Please check app permissions and try again.");
      }
    } else {
      // Web fallback - standard download
      const BOM = "\uFEFF"; 
      const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      
      try {
        link.click();
      } catch (err) {
        console.warn("Standard download failed", err);
        window.open(url, '_blank');
      }
      
      setTimeout(() => {
        if (document.body.contains(link)) {
          document.body.removeChild(link);
        }
        URL.revokeObjectURL(url);
      }, 500);
    }
  };

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500 px-6 text-center">
        <Activity size={48} className="mb-4 opacity-20" />
        <p>No data recorded yet.</p>
        <p className="text-sm mt-2">Connect a device or enable Demo Mode to start tracking.</p>
      </div>
    );
  }

  const avgBpm = Math.round(history.reduce((acc, curr) => acc + curr.bpm, 0) / history.length);
  const maxBpm = Math.max(...history.map(r => r.bpm));

  return (
    <div className="px-4 space-y-6 pb-24">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-panel p-4 rounded-2xl">
          <div className="flex items-center gap-2 text-gray-400 mb-2">
            <TrendingUp size={16} />
            <span className="text-xs uppercase tracking-wider">Average</span>
          </div>
          <span className="text-2xl font-bold text-white">{avgBpm} <span className="text-sm font-normal text-gray-500">BPM</span></span>
        </div>
        <div className="glass-panel p-4 rounded-2xl">
          <div className="flex items-center gap-2 text-gray-400 mb-2">
            <Activity size={16} />
            <span className="text-xs uppercase tracking-wider">Peak</span>
          </div>
          <span className="text-2xl font-bold text-white">{maxBpm} <span className="text-sm font-normal text-gray-500">BPM</span></span>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold tracking-wide text-white">Recent Readings</h2>
        <button 
          onClick={handleExport}
          className="flex items-center gap-2 bg-luxury-800 hover:bg-luxury-700 text-luxury-accent px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors border border-white/5"
        >
          <Download size={14} />
          CSV Export
        </button>
      </div>

      <div className="space-y-3">
        {[...history].reverse().map((reading, idx) => (
          <div 
            key={reading.timestamp} 
            className="glass-panel p-4 rounded-xl flex justify-between items-center animate-[fadeIn_0.3s_ease-out]"
            style={{ animationDelay: `${idx * 0.05}s` }}
          >
            <div className="flex items-center gap-4">
              <div className={`p-2 rounded-lg ${
                reading.status === 'normal' ? 'bg-luxury-success/10' : 'bg-luxury-danger/10'
              }`}>
                <Activity size={16} className={reading.status === 'normal' ? 'text-luxury-success' : 'text-luxury-danger'} />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-bold">{reading.bpm}</span>
                <span className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">BPM</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2 text-gray-500 text-xs">
              <Clock size={12} />
              {new Date(reading.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};