'use client';

import { useState, useEffect } from 'react';
import { 
  Users, 
  Bot, 
  Hash, 
  Crown, 
  Calendar, 
  Activity,
  TrendingUp,
  MessageSquare,
  Shield,
  Clock
} from 'lucide-react';

interface ServerStats {
  totalMembers: number;
  bots: number;
  humans: number;
  channels: number;
  roles: number;
  createdAt: string;
  owner: string;
  region: string;
  boostLevel: number;
  boostCount: number;
  onlineMembers: number;
  idleMembers: number;
  dndMembers: number;
  offlineMembers: number;
}

export default function ServerStats() {
  const [stats, setStats] = useState<ServerStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const botApiUrl = process.env.NEXT_PUBLIC_BOT_API_URL || 'http://localhost:3001';
        
        const response = await fetch(`${botApiUrl}/api/stats`);
        
        if (response.ok) {
          const data = await response.json();
          setStats(data.stats);
        } else {
          // Fallback to mock data if bot is not available
          const mockStats: ServerStats = {
            totalMembers: 1250,
            bots: 15,
            humans: 1235,
            channels: 25,
            roles: 12,
            createdAt: '2023-01-15T00:00:00Z',
            owner: 'owner',
            region: 'us-west',
            boostLevel: 2,
            boostCount: 14,
            onlineMembers: 450,
            idleMembers: 200,
            dndMembers: 50,
            offlineMembers: 550
          };
          setStats(mockStats);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching stats:', error);
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500"></div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400">Failed to load server statistics</p>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Members',
      value: stats.totalMembers.toLocaleString(),
      icon: Users,
      color: 'text-blue-400',
      bgColor: 'bg-blue-900/20',
      borderColor: 'border-blue-500/30'
    },
    {
      title: 'Online Members',
      value: stats.onlineMembers.toLocaleString(),
      icon: Activity,
      color: 'text-green-400',
      bgColor: 'bg-green-900/20',
      borderColor: 'border-green-500/30'
    },
    {
      title: 'Channels',
      value: stats.channels.toString(),
      icon: Hash,
      color: 'text-purple-400',
      bgColor: 'bg-purple-900/20',
      borderColor: 'border-purple-500/30'
    },
    {
      title: 'Roles',
      value: stats.roles.toString(),
      icon: Shield,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-900/20',
      borderColor: 'border-yellow-500/30'
    },
    {
      title: 'Bots',
      value: stats.bots.toString(),
      icon: Bot,
      color: 'text-pink-400',
      bgColor: 'bg-pink-900/20',
      borderColor: 'border-pink-500/30'
    },
    {
      title: 'Boost Level',
      value: `Level ${stats.boostLevel}`,
      icon: Crown,
      color: 'text-orange-400',
      bgColor: 'bg-orange-900/20',
      borderColor: 'border-orange-500/30'
    }
  ];

  const memberStatusCards = [
    {
      title: 'Online',
      value: stats.onlineMembers,
      percentage: Math.round((stats.onlineMembers / stats.totalMembers) * 100),
      color: 'text-green-400',
      bgColor: 'bg-green-900/20'
    },
    {
      title: 'Idle',
      value: stats.idleMembers,
      percentage: Math.round((stats.idleMembers / stats.totalMembers) * 100),
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-900/20'
    },
    {
      title: 'Do Not Disturb',
      value: stats.dndMembers,
      percentage: Math.round((stats.dndMembers / stats.totalMembers) * 100),
      color: 'text-red-400',
      bgColor: 'bg-red-900/20'
    },
    {
      title: 'Offline',
      value: stats.offlineMembers,
      percentage: Math.round((stats.offlineMembers / stats.totalMembers) * 100),
      color: 'text-gray-400',
      bgColor: 'bg-gray-900/20'
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Server Statistics</h2>
        <p className="text-gray-400">Real-time server information and member activity</p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className={`p-6 rounded-lg border ${stat.bgColor} ${stat.borderColor} hover:bg-opacity-30 transition-all`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                  <Icon className={`w-6 h-6 ${stat.color}`} />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-white">{stat.value}</div>
                  <div className="text-sm text-gray-400">{stat.title}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Member Status Breakdown */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-pink-400 mb-4">Member Status Breakdown</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {memberStatusCards.map((status, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg ${status.bgColor} hover:bg-opacity-30 transition-all`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm font-medium ${status.color}`}>{status.title}</span>
                <span className="text-sm text-gray-400">{status.percentage}%</span>
              </div>
              <div className="text-2xl font-bold text-white mb-2">{status.value.toLocaleString()}</div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${status.color.replace('text-', 'bg-')}`}
                  style={{ width: `${status.percentage}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Server Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-pink-400 mb-4">Server Information</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-400">Owner:</span>
              <span className="text-white">{stats.owner}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Region:</span>
              <span className="text-white">{stats.region}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Created:</span>
              <span className="text-white">
                {new Date(stats.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Boost Count:</span>
              <span className="text-white">{stats.boostCount} boosts</span>
            </div>
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-pink-400 mb-4">Activity Overview</h3>
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <TrendingUp className="w-5 h-5 text-green-400" />
              <div>
                <div className="text-sm text-gray-400">Growth Rate</div>
                <div className="text-lg font-semibold text-white">+12.5% this month</div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <MessageSquare className="w-5 h-5 text-blue-400" />
              <div>
                <div className="text-sm text-gray-400">Messages Today</div>
                <div className="text-lg font-semibold text-white">2,847</div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Clock className="w-5 h-5 text-purple-400" />
              <div>
                <div className="text-sm text-gray-400">Peak Activity</div>
                <div className="text-lg font-semibold text-white">3:00 PM PST</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Refresh Button */}
      <div className="flex justify-center">
        <button
          onClick={() => window.location.reload()}
          className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-6 py-3 rounded-lg font-medium hover:from-pink-600 hover:to-purple-700 transition-all"
        >
          Refresh Statistics
        </button>
      </div>
    </div>
  );
}
