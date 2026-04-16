'use client';

import { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Copy, 
  Download, 
  Upload, 
  Eye, 
  Palette,
  Bold,
  Italic,
  Link,
  Image as ImageIcon
} from 'lucide-react';

interface EmbedField {
  name: string;
  value: string;
  inline: boolean;
}

interface EmbedData {
  title?: string;
  description?: string;
  color?: string;
  url?: string;
  thumbnail?: string;
  image?: string;
  footer?: string;
  timestamp?: boolean;
  fields: EmbedField[];
}

const defaultEmbed: EmbedData = {
  title: '',
  description: '',
  color: '#8B5CF6',
  url: '',
  thumbnail: '',
  image: '',
  footer: '',
  timestamp: false,
  fields: []
};

const colorPresets = [
  '#8B5CF6', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE'
];

const embedPresets = [
  {
    name: 'Dreamzz Subscription Guide',
    embed: {
      title: '🎯 How to Subscribe to dreamzz',
      description: 'Welcome to our **exclusive digital community**! Here\'s how to get your premium access:',
      color: '#8B5CF6',
      fields: [
        {
          name: '🌐 **Step 1: Visit Our Website**',
          value: '[**Click here to subscribe**](https://dreamzz.lol/)\n• Choose between Monthly or Lifetime plans\n• Complete your payment securely',
          inline: false
        },
        {
          name: '🔑 **Step 2: Get Your Verification Code**',
          value: '• After payment, you\'ll receive a unique verification code\n• This code is valid for **24 hours only**\n• Keep it safe - you\'ll need it for the next step!',
          inline: false
        },
        {
          name: '✅ **Step 3: Verify in Discord**',
          value: '• Use `/verify [your-code]` in any channel\n• Your premium role will be assigned instantly\n• Access to exclusive channels unlocked!',
          inline: false
        },
        {
          name: '🎁 **What You Get:**',
          value: '• Access to **premium Discord channels**\n• Exclusive digital content and drops\n• Weekly content requests via `/request`\n• Join **1,000+ premium members**',
          inline: false
        }
      ],
      footer: 'Join our exclusive digital community • dreamzz.lol',
      timestamp: true
    }
  }
];

export default function EmbedBuilder() {
  const [embed, setEmbed] = useState<EmbedData>(defaultEmbed);
  const [jsonInput, setJsonInput] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  // Generate JSON representation
  useEffect(() => {
    const jsonData = {
      title: embed.title || undefined,
      description: embed.description || undefined,
      color: embed.color ? parseInt(embed.color.replace('#', ''), 16) : undefined,
      url: embed.url || undefined,
      thumbnail: embed.thumbnail ? { url: embed.thumbnail } : undefined,
      image: embed.image ? { url: embed.image } : undefined,
      footer: embed.footer ? { text: embed.footer } : undefined,
      timestamp: embed.timestamp ? new Date().toISOString() : undefined,
      fields: embed.fields.filter(field => field.name || field.value)
    };

    // Remove undefined values
    const cleanJson = Object.fromEntries(
      Object.entries(jsonData).filter(([_, value]) => value !== undefined)
    );

    setJsonInput(JSON.stringify(cleanJson, null, 2));
  }, [embed]);

  const updateEmbed = (updates: Partial<EmbedData>) => {
    setEmbed(prev => ({ ...prev, ...updates }));
  };

  const addField = () => {
    updateEmbed({
      fields: [...embed.fields, { name: '', value: '', inline: false }]
    });
  };

  const updateField = (index: number, updates: Partial<EmbedField>) => {
    const newFields = [...embed.fields];
    newFields[index] = { ...newFields[index], ...updates };
    updateEmbed({ fields: newFields });
  };

  const removeField = (index: number) => {
    const newFields = embed.fields.filter((_, i) => i !== index);
    updateEmbed({ fields: newFields });
  };

  const loadFromJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      
      // Convert color back to hex
      if (parsed.color) {
        parsed.color = '#' + parsed.color.toString(16).padStart(6, '0');
      }
      
      // Handle thumbnail and image objects
      if (parsed.thumbnail?.url) {
        parsed.thumbnail = parsed.thumbnail.url;
      }
      if (parsed.image?.url) {
        parsed.image = parsed.image.url;
      }
      
      // Handle footer object
      if (parsed.footer?.text) {
        parsed.footer = parsed.footer.text;
      }
      
      // Handle timestamp
      if (parsed.timestamp) {
        parsed.timestamp = true;
      }
      
      setEmbed(prev => ({ ...prev, ...parsed }));
    } catch (error) {
      alert('Invalid JSON format');
    }
  };

  const copyJson = () => {
    navigator.clipboard.writeText(jsonInput);
  };

  const sendEmbed = async () => {
    try {
      // Get the bot API URL from environment or use default
      const botApiUrl = process.env.NEXT_PUBLIC_BOT_API_URL || 'http://localhost:3001';
      
      const response = await fetch(`${botApiUrl}/api/send-embed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId: '1396704538626359358', // Default channel ID
          embed: {
            title: embed.title || undefined,
            description: embed.description || undefined,
            color: embed.color ? parseInt(embed.color.replace('#', ''), 16) : undefined,
            url: embed.url || undefined,
            thumbnail: embed.thumbnail ? { url: embed.thumbnail } : undefined,
            image: embed.image ? { url: embed.image } : undefined,
            footer: embed.footer ? { text: embed.footer } : undefined,
            timestamp: embed.timestamp ? new Date().toISOString() : undefined,
            fields: embed.fields?.filter(field => field.name || field.value) || []
          }
        })
      });
      
      if (response.ok) {
        alert('Embed sent successfully!');
      } else {
        const error = await response.json();
        alert(`Failed to send embed: ${error.error}`);
      }
    } catch (error) {
      alert('Error sending embed. Make sure the bot is running on Cybrancee.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Embed Builder</h2>
          <p className="text-gray-400">Create beautiful Discord embeds with live preview</p>
        </div>
        
        <div className="flex space-x-2">
          <button
            onClick={() => setShowJson(!showJson)}
            className="bg-gray-700 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center space-x-2"
          >
            <Copy className="w-4 h-4" />
            <span>{showJson ? 'Hide' : 'Show'} JSON</span>
          </button>
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className="bg-gray-700 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center space-x-2"
          >
            <Eye className="w-4 h-4" />
            <span>{previewMode ? 'Edit' : 'Preview'}</span>
          </button>
        </div>
      </div>

      {/* Presets */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-pink-400 mb-4">Quick Presets</h3>
        <div className="flex flex-wrap gap-2">
          {embedPresets.map((preset, index) => (
            <button
              key={index}
              onClick={() => setEmbed(preset.embed)}
              className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-4 py-2 rounded-lg hover:from-pink-600 hover:to-purple-700 transition-all text-sm font-medium"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Editor */}
        {!previewMode && (
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <h3 className="text-lg font-semibold text-pink-400 mb-4">Basic Information</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Title</label>
                  <input
                    type="text"
                    value={embed.title || ''}
                    onChange={(e) => updateEmbed({ title: e.target.value })}
                    placeholder="Embed title"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Description</label>
                  <textarea
                    value={embed.description || ''}
                    onChange={(e) => updateEmbed({ description: e.target.value })}
                    placeholder="Embed description"
                    rows={3}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">URL</label>
                  <input
                    type="url"
                    value={embed.url || ''}
                    onChange={(e) => updateEmbed({ url: e.target.value })}
                    placeholder="https://example.com"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              </div>
            </div>

            {/* Color & Images */}
            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <h3 className="text-lg font-semibold text-pink-400 mb-4">Color & Images</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Color</label>
                  <div className="flex items-center space-x-3">
                    <input
                      type="color"
                      value={embed.color || '#8B5CF6'}
                      onChange={(e) => updateEmbed({ color: e.target.value })}
                      className="w-12 h-10 rounded border border-gray-600 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={embed.color || '#8B5CF6'}
                      onChange={(e) => updateEmbed({ color: e.target.value })}
                      placeholder="#8B5CF6"
                      className="flex-1 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                  
                  <div className="flex flex-wrap gap-2 mt-2">
                    {colorPresets.map((color) => (
                      <button
                        key={color}
                        onClick={() => updateEmbed({ color })}
                        className="w-6 h-6 rounded border-2 border-gray-600 hover:border-white"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Thumbnail URL</label>
                  <input
                    type="url"
                    value={embed.thumbnail || ''}
                    onChange={(e) => updateEmbed({ thumbnail: e.target.value })}
                    placeholder="https://example.com/image.png"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium mb-2">Image URL</label>
                  <input
                    type="url"
                    value={embed.image || ''}
                    onChange={(e) => updateEmbed({ image: e.target.value })}
                    placeholder="https://example.com/image.png"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              </div>
            </div>

            {/* Fields */}
            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-pink-400">Fields</h3>
                <button
                  onClick={addField}
                  className="bg-pink-600 text-white px-3 py-1 rounded-lg hover:bg-pink-700 transition-colors flex items-center space-x-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Field</span>
                </button>
              </div>
              
              <div className="space-y-4">
                {embed.fields.map((field, index) => (
                  <div key={index} className="bg-gray-700 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium">Field {index + 1}</span>
                      <button
                        onClick={() => removeField(index)}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={field.name}
                        onChange={(e) => updateField(index, { name: e.target.value })}
                        placeholder="Field name"
                        className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                      />
                      <textarea
                        value={field.value}
                        onChange={(e) => updateField(index, { value: e.target.value })}
                        placeholder="Field value"
                        rows={2}
                        className="w-full bg-gray-600 border border-gray-500 rounded px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none"
                      />
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={field.inline}
                          onChange={(e) => updateField(index, { inline: e.target.checked })}
                          className="w-4 h-4 text-pink-600 bg-gray-600 border-gray-500 rounded focus:ring-pink-500"
                        />
                        <span className="text-sm">Inline</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <h3 className="text-lg font-semibold text-pink-400 mb-4">Footer</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Footer Text</label>
                  <input
                    type="text"
                    value={embed.footer || ''}
                    onChange={(e) => updateEmbed({ footer: e.target.value })}
                    placeholder="Footer text"
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
                
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={embed.timestamp}
                    onChange={(e) => updateEmbed({ timestamp: e.target.checked })}
                    className="w-4 h-4 text-pink-600 bg-gray-700 border-gray-600 rounded focus:ring-pink-500"
                  />
                  <span className="text-sm">Include timestamp</span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Preview */}
        <div className="space-y-6">
          <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
            <h3 className="text-lg font-semibold text-pink-400 mb-4">Live Preview</h3>
            
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-600">
              <div 
                className="rounded-lg p-4 border-l-4"
                style={{ 
                  borderLeftColor: embed.color || '#8B5CF6',
                  backgroundColor: '#1a1a1a'
                }}
              >
                {embed.title && (
                  <h3 className="text-lg font-semibold text-white mb-2">
                    {embed.url ? (
                      <a href={embed.url} className="hover:underline" target="_blank" rel="noopener noreferrer">
                        {embed.title}
                      </a>
                    ) : (
                      embed.title
                    )}
                  </h3>
                )}
                
                {embed.description && (
                  <p className="text-gray-300 mb-3 whitespace-pre-wrap">{embed.description}</p>
                )}
                
                {embed.fields.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {embed.fields.map((field, index) => {
                      if (!field.name && !field.value) return null;
                      return (
                        <div key={index} className={field.inline ? 'inline-block w-1/2 pr-2' : 'block'}>
                          <div className="font-semibold text-white">{field.name}</div>
                          <div className="text-gray-300 whitespace-pre-wrap">{field.value}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
                
                {embed.thumbnail && (
                  <div className="mb-3">
                    <img 
                      src={embed.thumbnail} 
                      alt="Thumbnail" 
                      className="max-w-32 max-h-32 rounded"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                
                {embed.image && (
                  <div className="mb-3">
                    <img 
                      src={embed.image} 
                      alt="Image" 
                      className="max-w-full rounded"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}
                
                {(embed.footer || embed.timestamp) && (
                  <div className="text-xs text-gray-400 mt-3 pt-2 border-t border-gray-700">
                    {embed.footer && <div>{embed.footer}</div>}
                    {embed.timestamp && <div>{new Date().toLocaleString()}</div>}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* JSON Editor */}
          {showJson && (
            <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-pink-400">JSON Code</h3>
                <div className="flex space-x-2">
                  <button
                    onClick={copyJson}
                    className="bg-gray-700 text-white px-3 py-1 rounded-lg hover:bg-gray-600 transition-colors flex items-center space-x-1"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Copy</span>
                  </button>
                  <button
                    onClick={loadFromJson}
                    className="bg-pink-600 text-white px-3 py-1 rounded-lg hover:bg-pink-700 transition-colors"
                  >
                    Load
                  </button>
                </div>
              </div>
              
              <textarea
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                rows={10}
                className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none"
                placeholder="Paste your JSON here..."
              />
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center space-x-4">
        <button
          onClick={sendEmbed}
          className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-8 py-3 rounded-lg font-medium hover:from-pink-600 hover:to-purple-700 transition-all"
        >
          Send Embed
        </button>
        <button
          onClick={() => setEmbed(defaultEmbed)}
          className="bg-gray-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-600 transition-colors"
        >
          Reset
        </button>
      </div>
    </div>
  );
}
