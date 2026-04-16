'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Background } from '@/components/background'
import { CheckCircle, Copy, ExternalLink, ArrowLeft } from 'lucide-react'
import { DiscordImageIcon } from '@/components/icons/discord-image'
import { TelegramImageIcon } from '@/components/icons/telegram-image'
import { SupportModal } from '@/components/support-modal'

interface InviteLinks {
  discord?: string
  telegram?: string
  error?: string
  plan?: string
}

const isDev = process.env.NODE_ENV === 'development'

function SuccessPageContent() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session_id')
  const plan = searchParams.get('plan')
  
  const [links, setLinks] = useState<InviteLinks>({})
  const [loading, setLoading] = useState(true)
  const [sessionValid, setSessionValid] = useState<boolean | null>(null)
  const [devPreview, setDevPreview] = useState(false)
  const [copied, setCopied] = useState<{ discord?: boolean; telegram?: boolean }>({})
  const [activeView, setActiveView] = useState<'main' | 'discord' | 'telegram'>('main')
  const [isSupportOpen, setIsSupportOpen] = useState(false)

  useEffect(() => {
    async function validateAndFetchLinks() {
      if (!sessionId) {
        if (isDev) {
          setDevPreview(true)
          setSessionValid(true)
          setLinks({
            discord: 'DEV-PREVIEW-CODE',
            telegram: 'https://t.me/',
            plan: plan || 'lifetime',
          })
          setLoading(false)
          return
        }
        setSessionValid(false)
        setLoading(false)
        return
      }

      try {
        const validateRes = await fetch(`/api/validate-session?session_id=${encodeURIComponent(sessionId)}`)
        const validateData = validateRes.ok ? await validateRes.json().catch(() => ({})) : null
        
        if (!validateRes.ok) {
          setSessionValid(true)
          setLinks({
            error: validateData?.error === 'Session expired'
              ? 'This link has expired. If you already paid, contact support with your order details for Discord/Telegram access.'
              : 'We couldn’t verify your payment. If you just paid, wait a minute and refresh, or contact support with your order email.'
          })
          setLoading(false)
          return
        }

        setSessionValid(true)

        const linksRes = await fetch(`/api/get-links?session_id=${encodeURIComponent(sessionId)}`)
        if (linksRes.ok) {
          const data = await linksRes.json()
          setLinks(data)
        } else {
          const generateRes = await fetch('/api/generate-links', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId, plan: plan === 'ultra-lifetime' ? 'lifetime' : plan })
          })
          if (generateRes.ok) {
            const data = await generateRes.json()
            setLinks(data)
          } else {
            setLinks({ error: 'Failed to generate invite links. Please contact support.' })
          }
        }
      } catch (error) {
        console.error('Error:', error)
        setSessionValid(true)
        setLinks({ error: 'Something went wrong. If you just paid, contact support with your order details.' })
      } finally {
        setLoading(false)
      }
    }

    validateAndFetchLinks()
  }, [sessionId, plan])

  const copyToClipboard = async (text: string, type: 'discord' | 'telegram') => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied({ ...copied, [type]: true })
      setTimeout(() => setCopied({ ...copied, [type]: false }), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const openLink = (url: string) => {
    window.open(url, '_blank')
  }

  // Show access denied screen if session validation fails
  if (sessionValid === false) {
    return (
      <main className="h-screen w-full">
        <div className="relative h-full w-full">
          <Background src="/thinking-background.gif" />
          <div className="relative z-10 flex items-center justify-center h-full p-4">
            <div className="text-center max-w-md bg-white/10 backdrop-blur-xl rounded-xl p-6 border border-white/20">
              <div className="w-16 h-16 bg-red-500/20 flex items-center justify-center mx-auto mb-4">
                <span className="text-red-400 text-2xl">🚫</span>
              </div>
              <h1 className="text-xl font-bold text-white mb-3">Access Denied</h1>
              <p className="text-white/80 text-sm mb-6">
                This link is invalid, expired, or you don't have permission to access it.
              </p>
              <Button
                onClick={() => window.location.href = '/'}
                className="bg-white/20 hover:bg-white/30 text-white border-white/20"
              >
                Go to Homepage
              </Button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  // Show loading screen while validating session
  if (loading || sessionValid === null) {
    return (
      <main className="h-screen w-full">
        <div className="relative h-full w-full">
          <Background src="/thinking-background.gif" />
          <div className="relative z-10 flex items-center justify-center h-full p-4">
            <div className="text-center max-w-md bg-white/10 backdrop-blur-xl rounded-xl p-6 border border-white/20">
              <div className="animate-spin w-8 h-8 border-4 border-white border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-white text-lg">Verifying your payment...</p>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="h-screen w-full">
      <div className="relative h-full w-full">
        <Background src="/thinking-background.gif" />
        
        {/* Main Content */}
        <div className="relative z-10 flex items-center justify-center min-h-full p-4">
          <div className="max-w-md w-full bg-white/10 backdrop-blur-xl rounded-xl p-6 border border-white/20">
            {devPreview && (
              <div className="mb-4 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-center text-xs text-amber-100">
                <strong className="font-semibold">Dev preview</strong> — no <code className="rounded bg-black/30 px-1">session_id</code>.
                Use a real Stripe return URL to test checkout. Placeholder invites below.
              </div>
            )}

            {/* Main View - Choose Platform */}
            {activeView === 'main' && (
              <>
                <div className="text-center mb-6">
                  <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
                  <h1 className="text-2xl font-bold text-white mb-2">
                    Payment Successful!
                  </h1>
                  <p className="text-white/80 text-sm">
                    Welcome to Phouse! Choose your platform:
                  </p>
                  {plan && (
                    <p className="text-xs text-white/60 mt-2">
                      Plan: {plan === 'weekly' ? 'Weekly Membership - 7 days of access!' : plan === 'monthly' ? 'Monthly Membership - 32 days of access!' : plan === 'ultra-lifetime' ? 'Ultra Lifetime Membership' : 'Lifetime Membership'}
                    </p>
                  )}
                </div>

                {links.error ? (
                  <div className="text-center">
                    <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-4">
                      <p className="text-red-400 mb-4">{links.error}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Discord Button */}
                    <Button
                      onClick={() => setActiveView('discord')}
                      className="w-full bg-[#5865F2] hover:bg-[#4752C4] text-white h-12 text-lg font-medium"
                    >
                      <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24" fill="white"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/></svg>
                      Discord Server
                    </Button>

                    {/* Telegram Button */}
                    <Button
                      onClick={() => setActiveView('telegram')}
                      className="w-full bg-[#0088CC] hover:bg-[#0077B3] text-white h-12 text-lg font-medium"
                    >
                      <TelegramImageIcon size={20} className="mr-3" />
                      Telegram Channel
                    </Button>

                    {/* Support Button */}
                    <button
                      onClick={() => setIsSupportOpen(true)}
                      className="w-full flex items-center justify-center gap-2 text-base font-serif text-white transition-all px-8 py-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 shadow-lg hover:shadow-pink-500/25"
                    >
                      <span>💬</span>
                      <span>Get Support</span>
                    </button>
                  </div>
                )}

                <div className="mt-6 text-center">
                  <p className="text-white/60 text-xs mb-3">
                    ⚠️ These links expire in 24 hours. Save them now or join immediately.
                  </p>
                  <Button
                    onClick={() => window.location.href = '/'}
                    className="bg-white/20 hover:bg-white/30 text-white border border-white/30"
                  >
                    Back to Home
                  </Button>
                </div>
              </>
            )}

            {/* Discord View */}
            {activeView === 'discord' && links.discord && (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <DiscordImageIcon size={24} />
                    <h2 className="text-xl font-bold text-white">Discord Server Access</h2>
                  </div>
                  <Button
                    onClick={() => setActiveView('main')}
                    className="bg-white/20 hover:bg-white/30 text-white p-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                </div>
                
                <p className="text-white/80 text-sm mb-4">
                  Get your premium role in our Discord server using the verification code below.
                </p>
                
                <div className="bg-white/10 rounded-lg p-4 mb-4">
                  <h4 className="text-white font-medium text-sm mb-2">📋 How to get your premium role:</h4>
                  <ol className="text-white/70 text-xs space-y-2">
                    <li>1. Join our Discord server (if you haven't already)</li>
                    <li>2. Go to the <a href="https://discord.com/channels/1416230526812946484/1420211293540847657" target="_blank" rel="noopener noreferrer" className="text-white underline font-medium">#verify</a> channel</li>
                    <li>3. Click the <span className="text-amber-400 font-medium">🔓 Enter Verification Code</span> button</li>
                    <li>4. Paste your code below into the modal and submit</li>
                    <li>5. You'll automatically get your premium role!</li>
                  </ol>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-white/60 text-xs block mb-1">Your Verification Code:</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={links.discord}
                        readOnly
                        className="flex-1 bg-white/10 text-white px-3 py-2 border border-white/20 text-sm font-mono text-center font-bold tracking-wider rounded"
                      />
                      <Button
                        onClick={() => copyToClipboard(links.discord!, 'discord')}
                        className="bg-white/20 hover:bg-white/30 text-white border border-white/30 px-3"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <Button
                    onClick={() => openLink('https://discord.gg/k2U7hZ5btz')}
                    className="w-full bg-[#5865F2] hover:bg-[#4752C4] text-white"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Join Discord Server
                  </Button>
                </div>
              </>
            )}

            {/* Telegram View */}
            {activeView === 'telegram' && links.telegram && (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <TelegramImageIcon size={24} />
                    <h2 className="text-xl font-bold text-white">Telegram Channel</h2>
                  </div>
                  <Button
                    onClick={() => setActiveView('main')}
                    className="bg-white/20 hover:bg-white/30 text-white p-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                </div>
                
                <p className="text-white/80 text-sm mb-4">
                  Access our private Telegram channel for instant updates and exclusive content.
                </p>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-white/60 text-xs block mb-1">Your Invite Link:</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={links.telegram}
                        readOnly
                        className="flex-1 bg-white/10 text-white px-3 py-2 border border-white/20 text-sm font-mono rounded"
                      />
                      <Button
                        onClick={() => copyToClipboard(links.telegram!, 'telegram')}
                        className="bg-white/20 hover:bg-white/30 text-white border border-white/30 px-3"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <Button
                    onClick={() => openLink(links.telegram!)}
                    className="w-full bg-[#0088CC] hover:bg-[#0077B3] text-white"
                  >
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Join Telegram Channel
                  </Button>
                </div>
              </>
            )}

          </div>
          <SupportModal isOpen={isSupportOpen} onClose={() => setIsSupportOpen(false)} />
        </div>
      </div>
    </main>
  )
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <main className="h-screen w-full">
        <div className="relative h-full w-full">
          <Background src="/thinking-background.gif" />
          <div className="relative z-10 flex items-center justify-center h-full">
            <div className="text-center">
              <div className="animate-spin w-8 h-8 border-4 border-white border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-white text-lg">Loading...</p>
            </div>
          </div>
        </div>
      </main>
    }>
      <SuccessPageContent />
    </Suspense>
  )
}