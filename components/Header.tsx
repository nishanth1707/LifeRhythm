import React from 'react';
import { Heart, Settings, Activity, FileText, Zap } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  connectionStatus: string;
}

export const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab, connectionStatus }) => {
  const navItems = [
    { id: 'monitor', icon: Activity, label: 'Live' },
    { id: 'history', icon: FileText, label: 'History' },
    { id: 'insights', icon: Zap, label: 'Insights' },
    { id: 'settings', icon: Settings, label: 'Settings' },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'bg-luxury-success shadow-[0_0_10px_#00ff9d]';
      case 'connecting': return 'bg-yellow-500 animate-pulse';
      case 'scanning': return 'bg-blue-500 animate-pulse';
      case 'error': return 'bg-luxury-danger';
      default: return 'bg-gray-500';
    }
  };

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-white/5 pb-4 pt-4 px-6 rounded-b-3xl mb-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-luxury-danger to-purple-600 p-2 rounded-xl">
            <Heart className="text-white fill-white" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-wider bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
              LIFE RHYTHM
            </h1>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span className={`w-2 h-2 rounded-full ${getStatusColor(connectionStatus)}`} />
              <span className="uppercase tracking-widest">{connectionStatus}</span>
            </div>
          </div>
        </div>
      </div>

      <nav className="flex justify-between items-center bg-luxury-800/50 p-1.5 rounded-2xl">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`flex flex-col items-center justify-center w-full py-3 rounded-xl transition-all duration-300 ${
              activeTab === item.id
                ? 'bg-luxury-700 text-luxury-accent shadow-lg'
                : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            <item.icon size={20} className={activeTab === item.id ? 'mb-1' : ''} />
            {activeTab === item.id && (
              <span className="text-[10px] font-medium tracking-wide">{item.label}</span>
            )}
          </button>
        ))}
      </nav>
    </header>
  );
};