'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { 
  Upload, 
  Package, 
  Megaphone, 
  Calendar, 
  BarChart3, 
  Hash, 
  Shield, 
  MessageSquare, 
  Users, 
  Settings,
  LogOut,
  Check,
  Loader2
} from 'lucide-react';
import EmbedBuilder from '../components/EmbedBuilder';
import ModerationTools from '../components/ModerationTools';
import ServerStats from '../components/ServerStats';

const navigationItems = [
  { id: 'video-upload', label: 'Video Upload', icon: Upload },
  { id: 'bundler', label: 'Bundler', icon: Package },
  { id: 'announce', label: 'Announce', icon: Megaphone },
  { id: 'scheduled', label: 'Scheduled', icon: Calendar },
  { id: 'stats', label: 'Stats', icon: BarChart3 },
  { id: 'channels', label: 'Channels', icon: Hash },
  { id: 'moderation', label: 'Moderation', icon: Shield },
  { id: 'embeds', label: 'Embeds', icon: MessageSquare },
  { id: 'bulk-dm', label: 'Bulk DM', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Dashboard() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('announce');
  const [botStatus, setBotStatus] = useState('offline'); // offline, online
  const [serverInfo, setServerInfo] = useState({
    name: 'Loading...',
    id: '1396704538106531870',
    memberCount: 0
  });

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  // Check bot status and server info
  useEffect(() => {
    const checkBotStatus = async () => {
      try {
        // For now, we'll assume the bot is online if we can reach the dashboard
        // In a production setup, you'd want to check a public API endpoint
        setBotStatus('online');
        
        // Set server info (hardcoded for now since we know the server)
        setServerInfo({
          name: '𝔡𝔯𝔢𝔞𝔪𝔷☆',
          id: '1396704538106531870',
          memberCount: 995
        });
      } catch (error) {
        console.log('Bot status check failed');
        setBotStatus('offline');
      }
    };

    checkBotStatus();
    // Check every 30 seconds
    const interval = setInterval(checkBotStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500"></div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect to login
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">D</span>
            </div>
            <div>
              <h1 className="text-xl font-bold">Dreamz Dashboard</h1>
              <p className="text-sm text-gray-400">Discord Bot Admin Panel</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-400">Server:</span>
              <select className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-1 text-sm">
                <option value={serverInfo.id}>{serverInfo.name} ({serverInfo.memberCount} members)</option>
              </select>
              <Check className="w-4 h-4 text-green-500" />
            </div>
            
            <div className={`px-3 py-1 rounded-full text-xs font-medium ${
              botStatus === 'online' 
                ? 'bg-green-900 text-green-300' 
                : 'bg-red-900 text-red-300'
            }`}>
              Bot {botStatus === 'online' ? 'Online' : 'Offline'}
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
                <span className="text-xs font-bold">
                  {user.user_metadata?.full_name?.charAt(0) || user.email?.charAt(0) || 'U'}
                </span>
              </div>
              <span className="text-sm">
                {user.user_metadata?.full_name || user.email || 'User'}
              </span>
              <button
                onClick={signOut}
                className="p-1 hover:bg-gray-700 rounded"
                title="Sign out"
              >
                <LogOut className="w-4 h-4 text-gray-400 hover:text-white" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-gray-800 border-b border-gray-700 px-6 py-3">
        <div className="flex space-x-8">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                  activeTab === item.id
                    ? 'bg-pink-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-sm font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content */}
      <main className="p-6">
        {activeTab === 'announce' && <AnnouncementsTab />}
        {activeTab === 'embeds' && <EmbedsTab />}
        {activeTab === 'moderation' && <ModerationTab />}
        {activeTab === 'stats' && <StatsTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </main>
    </div>
  );
}

// Announcements Tab Component
function AnnouncementsTab() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [includeImage, setIncludeImage] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState('');
  const [scheduleAnnouncement, setScheduleAnnouncement] = useState(false);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Announcements</h2>
        <p className="text-gray-400">Create and manage announcements for your Discord server</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Announcement Content */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-pink-400 mb-2">Announcement Content</h3>
          <p className="text-sm text-gray-400 mb-4">Create your announcement message</p>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Announcement title"
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-2">Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your announcement message here..."
                rows={4}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none"
              />
            </div>
          </div>
        </div>

        {/* Optional Image */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-pink-400 mb-2">Optional Image</h3>
          <p className="text-sm text-gray-400 mb-4">Add an image to your announcement</p>
          
          <div className="flex items-center space-x-3">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeImage}
                onChange={(e) => setIncludeImage(e.target.checked)}
                className="w-4 h-4 text-pink-600 bg-gray-700 border-gray-600 rounded focus:ring-pink-500"
              />
              <span className="text-sm">Include image</span>
            </label>
          </div>
        </div>

        {/* Target Channel */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-pink-400 mb-2">Target Channel</h3>
          <p className="text-sm text-gray-400 mb-4">Select where to post the announcement</p>
          
          <select
            value={selectedChannel}
            onChange={(e) => setSelectedChannel(e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
          >
            <option value="">Select a channel</option>
            <option value="general"># general</option>
            <option value="announcements"># announcements</option>
            <option value="welcome"># welcome</option>
          </select>
        </div>

        {/* Publishing */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-pink-400 mb-2">Publishing</h3>
          <p className="text-sm text-gray-400 mb-4">Choose when to send the announcement</p>
          
          <div className="flex items-center space-x-3">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={scheduleAnnouncement}
                onChange={(e) => setScheduleAnnouncement(e.target.checked)}
                className="w-4 h-4 text-pink-600 bg-gray-700 border-gray-600 rounded focus:ring-pink-500"
              />
              <span className="text-sm">Schedule announcement</span>
            </label>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center space-x-4 mt-8">
        <button className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-8 py-3 rounded-lg font-medium hover:from-pink-600 hover:to-purple-700 transition-all">
          Post Now
        </button>
        <button className="bg-gray-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-600 transition-colors">
          Preview
        </button>
        <button className="bg-gray-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-600 transition-colors">
          Save Draft
        </button>
      </div>
    </div>
  );
}

// Embed Builder Tab
function EmbedsTab() {
  return <EmbedBuilder />;
}

function ModerationTab() {
  return <ModerationTools />;
}

function StatsTab() {
  return <ServerStats />;
}

function SettingsTab() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Settings</h2>
      <p className="text-gray-400">Bot settings coming soon...</p>
    </div>
  );
}
