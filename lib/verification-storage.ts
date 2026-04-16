import { createServerSupabaseClient } from './supabase'

export interface VerificationCode {
  id: string
  code: string
  plan: 'weekly' | 'monthly' | 'lifetime'
  session_id: string
  created_at: string
  expires_at: string
  used: boolean
  used_at?: string
  used_by?: string
  used_in_guild?: string
}

export class VerificationStorage {
  private supabase = createServerSupabaseClient()

  /**
   * Generate a unique verification code
   */
  private generateCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let result = ''
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return result
  }

  /**
   * Create a new verification code for a payment session
   */
  async createCode(sessionId: string, plan: 'weekly' | 'monthly' | 'lifetime'): Promise<string> {
    try {
      // Generate a unique code
      let code: string
      let isUnique = false
      let attempts = 0
      const maxAttempts = 10

      while (!isUnique && attempts < maxAttempts) {
        code = this.generateCode()
        
        // Check if code already exists
        const { data: existing } = await this.supabase
          .from('verification_codes')
          .select('code')
          .eq('code', code)
          .single()

        if (!existing) {
          isUnique = true
        } else {
          attempts++
        }
      }

      if (!isUnique) {
        throw new Error('Failed to generate unique verification code')
      }

      // Set expiration (24 hours from now)
      const expiresAt = new Date()
      expiresAt.setHours(expiresAt.getHours() + 24)

      // Insert the verification code
      const { data, error } = await this.supabase
        .from('verification_codes')
        .insert({
          code: code!,
          plan,
          session_id: sessionId,
          expires_at: expiresAt.toISOString(),
          used: false
        })
        .select()
        .single()

      if (error) {
        console.error('Error creating verification code:', error)
        throw new Error('Failed to create verification code')
      }

      return code!
    } catch (error) {
      console.error('Error in createCode:', error)
      throw error
    }
  }

  /**
   * Get verification code by session ID
   */
  async getCodeBySession(sessionId: string): Promise<VerificationCode | null> {
    try {
      const { data, error } = await this.supabase
        .from('verification_codes')
        .select('*')
        .eq('session_id', sessionId)
        .eq('used', false)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // No rows returned
          return null
        }
        throw error
      }

      return data
    } catch (error) {
      console.error('Error getting verification code:', error)
      return null
    }
  }

  /**
   * Verify and consume a verification code
   */
  async verifyCode(code: string): Promise<VerificationCode | null> {
    try {
      const { data, error } = await this.supabase
        .from('verification_codes')
        .select('*')
        .eq('code', code)
        .eq('used', false)
        .single()

      if (error || !data) {
        return null
      }

      // Check if code is expired
      const now = new Date()
      const expiresAt = new Date(data.expires_at)
      
      if (now > expiresAt) {
        return null
      }

      return data
    } catch (error) {
      console.error('Error verifying code:', error)
      return null
    }
  }

  /**
   * Mark a verification code as used
   */
  async markCodeAsUsed(codeId: string, userId: string, guildId: string): Promise<boolean> {
    try {
      const { error } = await this.supabase
        .from('verification_codes')
        .update({
          used: true,
          used_at: new Date().toISOString(),
          used_by: userId,
          used_in_guild: guildId
        })
        .eq('id', codeId)

      if (error) {
        console.error('Error marking code as used:', error)
        return false
      }

      return true
    } catch (error) {
      console.error('Error in markCodeAsUsed:', error)
      return false
    }
  }

  /**
   * Clean up expired verification codes
   */
  async cleanupExpiredCodes(): Promise<number> {
    try {
      const now = new Date().toISOString()
      
      const { data, error } = await this.supabase
        .from('verification_codes')
        .delete()
        .lt('expires_at', now)
        .select('id')

      if (error) {
        console.error('Error cleaning up expired codes:', error)
        return 0
      }

      return data?.length || 0
    } catch (error) {
      console.error('Error in cleanupExpiredCodes:', error)
      return 0
    }
  }

  /**
   * Get statistics about verification codes
   */
  async getStats(): Promise<{
    total: number
    used: number
    unused: number
    expired: number
  }> {
    try {
      const now = new Date().toISOString()
      
      const { data: total, error: totalError } = await this.supabase
        .from('verification_codes')
        .select('id', { count: 'exact' })

      const { data: used, error: usedError } = await this.supabase
        .from('verification_codes')
        .select('id', { count: 'exact' })
        .eq('used', true)

      const { data: expired, error: expiredError } = await this.supabase
        .from('verification_codes')
        .select('id', { count: 'exact' })
        .lt('expires_at', now)

      if (totalError || usedError || expiredError) {
        throw new Error('Failed to get statistics')
      }

      return {
        total: total?.length || 0,
        used: used?.length || 0,
        unused: (total?.length || 0) - (used?.length || 0),
        expired: expired?.length || 0
      }
    } catch (error) {
      console.error('Error getting stats:', error)
      return { total: 0, used: 0, unused: 0, expired: 0 }
    }
  }
}

export const verificationStorage = new VerificationStorage()