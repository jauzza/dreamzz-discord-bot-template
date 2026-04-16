import { NextRequest, NextResponse } from 'next/server'
import { verificationStorage } from '@/lib/verification-storage'

export async function POST(request: NextRequest) {
  try {
    // Clean up expired verification codes
    const cleanedCount = await verificationStorage.cleanupExpiredCodes()
    
    console.log(`🧹 Cleaned up ${cleanedCount} expired verification codes`)
    
    return NextResponse.json({
      success: true,
      cleanedCount,
      message: `Cleaned up ${cleanedCount} expired verification codes`
    })
  } catch (error) {
    console.error('Error cleaning up expired codes:', error)
    return NextResponse.json(
      { error: 'Failed to cleanup expired codes' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Get statistics about verification codes
    const stats = await verificationStorage.getStats()
    
    return NextResponse.json({
      success: true,
      stats
    })
  } catch (error) {
    console.error('Error getting verification stats:', error)
    return NextResponse.json(
      { error: 'Failed to get verification stats' },
      { status: 500 }
    )
  }
}