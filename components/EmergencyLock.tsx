'use client'

import { useEffect, useState } from 'react'

export default function EmergencyLock() {
  const [showContent, setShowContent] = useState(false)

  useEffect(() => {
    // Add a small delay for smooth animation
    setTimeout(() => setShowContent(true), 100)
  }, [])

  // EMERGENCY LOCK - Set to true to block all access
  const EMERGENCY_MODE = false

  if (!EMERGENCY_MODE) {
    return null // Don't show anything if emergency mode is off
  }

  // Block ALL pages - no exceptions
  // Only allow API routes (they start with /api)
  if (typeof window !== 'undefined') {
    const pathname = window.location.pathname
    // Allow API calls but block everything else
    if (pathname.startsWith('/api/')) {
      return null
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-red-900 via-gray-900 to-black flex items-center justify-center p-4">
      <div className={`max-w-2xl w-full bg-gray-900/90 backdrop-blur-lg rounded-2xl border-2 border-red-500 p-8 text-center transform transition-all duration-500 ${
        showContent ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
      }`}>
        {/* Lock Icon */}
        <div className="mb-6 flex justify-center">
          <div className="relative">
            <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center">
              <svg 
                className="w-12 h-12 text-red-400 animate-pulse" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" 
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Title */}
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
          🔒 Access Temporarily Restricted
        </h1>

        {/* Subtitle */}
        <p className="text-xl text-gray-300 mb-8">
          We're experiencing unusually high traffic
        </p>

        {/* Message */}
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-6 mb-6">
          <p className="text-gray-300 leading-relaxed">
            Our systems are temporarily under maintenance to ensure the best experience for all members. 
            We apologize for any inconvenience and will be back online shortly.
          </p>
        </div>

        {/* Status */}
        <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
          <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
          <span>Maintenance in progress</span>
        </div>

        {/* Contact */}
        <div className="mt-8 pt-6 border-t border-gray-700">
          <p className="text-sm text-gray-500">
            Need assistance? Contact us at{' '}
            <a href="mailto:support@example.com" className="text-purple-400 hover:text-purple-300 underline">
              support@example.com
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
