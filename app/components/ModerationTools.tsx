'use client';

import { useState } from 'react';
import { Shield, Ban, UserX, VolumeX, AlertTriangle, Trash2, Clock, Lock, Unlock } from 'lucide-react';

export default function ModerationTools() {
  const [selectedAction, setSelectedAction] = useState('ban');
  const [targetUser, setTargetUser] = useState('');
  const [reason, setReason] = useState('');
  const [duration, setDuration] = useState('');
  const [messageCount, setMessageCount] = useState(10);
  const [slowmodeDelay, setSlowmodeDelay] = useState(5);
  const [isLoading, setIsLoading] = useState(false);

  const moderationActions = [
    { id: 'ban', label: 'Ban User', icon: Ban, color: 'text-red-500' },
    { id: 'kick', label: 'Kick User', icon: UserX, color: 'text-orange-500' },
    { id: 'mute', label: 'Mute User', icon: VolumeX, color: 'text-yellow-500' },
    { id: 'warn', label: 'Warn User', icon: AlertTriangle, color: 'text-yellow-500' },
    { id: 'purge', label: 'Purge Messages', icon: Trash2, color: 'text-purple-500' },
    { id: 'slowmode', label: 'Set Slowmode', icon: Clock, color: 'text-blue-500' },
    { id: 'lock', label: 'Lock Channel', icon: Lock, color: 'text-red-500' },
    { id: 'unlock', label: 'Unlock Channel', icon: Unlock, color: 'text-green-500' },
  ];

  const handleModerationAction = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/discord/moderate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: selectedAction,
          targetUser,
          reason,
          duration,
          messageCount,
          slowmodeDelay,
        }),
      });

      if (response.ok) {
        alert('Moderation action completed successfully!');
        // Reset form
        setTargetUser('');
        setReason('');
        setDuration('');
        setMessageCount(10);
        setSlowmodeDelay(5);
      } else {
        alert('Failed to perform moderation action. Please try again.');
      }
    } catch (error) {
      console.error('Error performing moderation action:', error);
      alert('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Moderation Tools</h2>
        <p className="text-gray-400">Manage your Discord server with powerful moderation tools</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Action Selection */}
        <div className="lg:col-span-1">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h3 className="text-lg font-semibold text-pink-400 mb-4">Moderation Actions</h3>
            <div className="space-y-2">
              {moderationActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.id}
                    onClick={() => setSelectedAction(action.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                      selectedAction === action.id
                        ? 'bg-pink-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${action.color}`} />
                    <span className="font-medium">{action.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Action Configuration */}
        <div className="lg:col-span-2">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h3 className="text-lg font-semibold text-pink-400 mb-4">
              {moderationActions.find(a => a.id === selectedAction)?.label} Configuration
            </h3>
            
            <div className="space-y-4">
              {/* Target User (for ban, kick, mute, warn) */}
              {(selectedAction === 'ban' || selectedAction === 'kick' || selectedAction === 'mute' || selectedAction === 'warn') && (
                <div>
                  <label className="block text-sm font-medium mb-2">Target User</label>
                  <input
                    type="text"
                    value={targetUser}
                    onChange={(e) => setTargetUser(e.target.value)}
                    placeholder="User ID or @mention"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              )}

              {/* Message Count (for purge) */}
              {selectedAction === 'purge' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Number of Messages</label>
                  <input
                    type="number"
                    value={messageCount}
                    onChange={(e) => setMessageCount(parseInt(e.target.value) || 0)}
                    min="1"
                    max="100"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              )}

              {/* Slowmode Delay (for slowmode) */}
              {selectedAction === 'slowmode' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Slowmode Delay (seconds)</label>
                  <input
                    type="number"
                    value={slowmodeDelay}
                    onChange={(e) => setSlowmodeDelay(parseInt(e.target.value) || 0)}
                    min="0"
                    max="21600"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              )}

              {/* Duration (for mute) */}
              {selectedAction === 'mute' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Duration</label>
                  <input
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g., 1h, 30m, 1d"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              )}

              {/* Reason (for ban, kick, mute, warn) */}
              {(selectedAction === 'ban' || selectedAction === 'kick' || selectedAction === 'mute' || selectedAction === 'warn') && (
                <div>
                  <label className="block text-sm font-medium mb-2">Reason</label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Reason for this action..."
                    rows={3}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none"
                  />
                </div>
              )}
            </div>

            {/* Action Button */}
            <div className="mt-6">
              <button
                onClick={handleModerationAction}
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white px-6 py-3 rounded-lg font-medium hover:from-pink-600 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    <span>Execute {moderationActions.find(a => a.id === selectedAction)?.label}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
