interface DiscordRoleAssignment {
  userId: string
  guildId: string
  roleId: string
  reason?: string
}

interface DiscordMember {
  id: string
  username: string
  discriminator: string
  avatar?: string
}

export class DiscordAPI {
  private botToken: string
  private baseUrl = 'https://discord.com/api/v10'

  constructor(botToken: string) {
    this.botToken = botToken
  }

  /**
   * Assign a role to a Discord user
   */
  async assignRole({ userId, guildId, roleId, reason }: DiscordRoleAssignment): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/guilds/${guildId}/members/${userId}/roles/${roleId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bot ${this.botToken}`,
          'Content-Type': 'application/json',
          'X-Audit-Log-Reason': reason || 'Automatic role assignment after payment'
        }
      })

      if (response.ok) {
        console.log(`✅ Successfully assigned role ${roleId} to user ${userId} in guild ${guildId}`)
        return true
      } else {
        const errorText = await response.text()
        console.error(`❌ Failed to assign role: ${response.status} ${response.statusText}`, errorText)
        return false
      }
    } catch (error) {
      console.error('❌ Error assigning Discord role:', error)
      return false
    }
  }

  /**
   * Remove a role from a Discord user
   */
  async removeRole({ userId, guildId, roleId, reason }: DiscordRoleAssignment): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/guilds/${guildId}/members/${userId}/roles/${roleId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bot ${this.botToken}`,
          'Content-Type': 'application/json',
          'X-Audit-Log-Reason': reason || 'Automatic role removal'
        }
      })

      if (response.ok) {
        console.log(`✅ Successfully removed role ${roleId} from user ${userId} in guild ${guildId}`)
        return true
      } else {
        const errorText = await response.text()
        console.error(`❌ Failed to remove role: ${response.status} ${response.statusText}`, errorText)
        return false
      }
    } catch (error) {
      console.error('❌ Error removing Discord role:', error)
      return false
    }
  }

  /**
   * Get Discord user information
   */
  async getUser(userId: string): Promise<DiscordMember | null> {
    try {
      const response = await fetch(`${this.baseUrl}/users/${userId}`, {
        headers: {
          'Authorization': `Bot ${this.botToken}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        return await response.json()
      } else {
        console.error(`❌ Failed to get user info: ${response.status} ${response.statusText}`)
        return null
      }
    } catch (error) {
      console.error('❌ Error getting Discord user:', error)
      return null
    }
  }

  /**
   * Check if user is in the guild
   */
  async isUserInGuild(userId: string, guildId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/guilds/${guildId}/members/${userId}`, {
        headers: {
          'Authorization': `Bot ${this.botToken}`,
          'Content-Type': 'application/json'
        }
      })

      return response.ok
    } catch (error) {
      console.error('❌ Error checking if user is in guild:', error)
      return false
    }
  }

  /**
   * Send a DM to a Discord user
   */
  async sendDM(userId: string, content: string, embed?: any): Promise<boolean> {
    try {
      // First create DM channel
      const dmResponse = await fetch(`${this.baseUrl}/users/@me/channels`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${this.botToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          recipient_id: userId
        })
      })

      if (!dmResponse.ok) {
        console.error('❌ Failed to create DM channel')
        return false
      }

      const dmChannel = await dmResponse.json()

      // Send message
      const messageResponse = await fetch(`${this.baseUrl}/channels/${dmChannel.id}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${this.botToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          content,
          embeds: embed ? [embed] : undefined
        })
      })

      return messageResponse.ok
    } catch (error) {
      console.error('❌ Error sending DM:', error)
      return false
    }
  }
}

// Create singleton instance
export const discordAPI = new DiscordAPI(process.env.DISCORD_BOT_TOKEN!)
