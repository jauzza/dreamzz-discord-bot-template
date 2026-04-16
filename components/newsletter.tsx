"use client"

import React from "react"
import { useEffect, useState, useRef } from "react"
import { Button } from "./ui/button"
import { AnimatePresence, motion } from "framer-motion"
import { StarIcon, ThickArrowLeftIcon } from "@radix-ui/react-icons"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faTelegram, faDiscord } from "@fortawesome/free-brands-svg-icons"
import { SupportModal } from "./support-modal"
import { ithornDisplay } from "@/app/fonts/ithorn"

const DURATION = 0.3
const DELAY = DURATION
const EASE_OUT = "easeOut"

function formatCountdown(endTime: number): string {
  const now = Date.now()
  const diff = Math.max(0, endTime - now)
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((diff % (1000 * 60)) / 1000)
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export const Newsletter = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [isSupportOpen, setIsSupportOpen] = useState(false)
  const [paymentLoading, setPaymentLoading] = useState<string | null>(null)
  const [saleTimer, setSaleTimer] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const endTimeRef = useRef<number>(0)

  const handleBecomeMember = () => {
    setIsOpen(true)
    window.history.pushState(null, '', '#pricing')
  }

  useEffect(() => {
    const checkHash = () => {
      if (window.location.hash === '#pricing') setIsOpen(true)
      else if (window.location.hash === '#support') setIsSupportOpen(true)
      else { setIsOpen(false); setIsSupportOpen(false) }
    }
    checkHash()
    window.addEventListener('hashchange', checkHash)
    return () => window.removeEventListener('hashchange', checkHash)
  }, [])

  useEffect(() => {
    if (isOpen || isSupportOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isOpen, isSupportOpen])

  useEffect(() => {
    endTimeRef.current = Date.now() + 48 * 60 * 60 * 1000
    setMounted(true)

    fetch('/api/get-timer')
      .then((res) => res.json())
      .then((data) => {
        if (data?.endTime) {
          endTimeRef.current = data.endTime
        }
      })
      .catch(() => {})

    const interval = setInterval(() => {
      setSaleTimer(formatCountdown(endTimeRef.current))
    }, 1000)
    setSaleTimer(formatCountdown(endTimeRef.current))

    return () => clearInterval(interval)
  }, [])

  const handlePayment = async (plan: 'weekly' | 'monthly' | 'lifetime' | 'ultra-lifetime') => {
    setPaymentLoading(plan)
    try {
      const baseUrl = typeof window !== 'undefined' ? window.location.origin : (process.env.NEXT_PUBLIC_APP_URL || 'https://yourdomain.com')
      const successPlan = plan === 'weekly' ? 'monthly' : plan
      const successUrl = encodeURIComponent(`${baseUrl}/success?plan=${successPlan}&session_id={CHECKOUT_SESSION_ID}`)
      const cancelUrl = encodeURIComponent(baseUrl)
      const paymentLinks: Record<string, string> = {
        weekly: 'https://buy.stripe.com/YOUR_PAYMENT_LINK',
        monthly: 'https://buy.stripe.com/YOUR_PAYMENT_LINK',
        lifetime: 'https://buy.stripe.com/YOUR_PAYMENT_LINK',
        'ultra-lifetime': 'https://buy.stripe.com/YOUR_PAYMENT_LINK',
      }
      const link = paymentLinks[plan]
      const separator = link.includes('?') ? '&' : '?'
      const paymentUrl = `${link}${separator}success_url=${successUrl}&cancel_url=${cancelUrl}`
      window.open(paymentUrl, '_blank')
    } catch (error) {
      console.error('Payment error:', error)
      alert('Payment failed. Please try again.')
    } finally {
      setPaymentLoading(null)
    }
  }

  return (
    <div className="flex overflow-x-hidden relative flex-col gap-4 items-center w-full px-sides py-6 pb-footer-safe-area short:lg:gap-4 lg:gap-8">
      <motion.div layout="position" transition={{ duration: DURATION, ease: EASE_OUT }} className="flex items-center justify-center gap-4 flex-wrap">
        <h1
          className={`${ithornDisplay.className} brand-title-chrome text-[clamp(3.5rem,15vw,12.5rem)] leading-[0.95] not-italic font-normal tracking-[0.03em] text-center`}
        >
          <span className="inline-block align-baseline text-[1.06em] tracking-[0.01em]">D</span>
          <span className="inline-block align-baseline tracking-[0.03em]">reamzzz</span>
        </h1>
        <StarIcon className="w-14 h-14 short:lg:w-[4.25rem] short:lg:h-[4.25rem] sm:w-[4.25rem] sm:h-[4.25rem] lg:w-24 lg:h-24 text-foreground/90" />
      </motion.div>

      <motion.div initial={{ opacity: 1 }} animate={{ opacity: 1 }} className="text-center mb-2">
        <p className="font-serif text-lg text-foreground/80">Join Our VIP Community • 2000+ Members</p>
      </motion.div>

      <div className="flex flex-col items-center min-h-0 shrink w-full max-w-xl">
        <motion.div initial={{ opacity: 1 }} animate={{ opacity: 1 }} className="flex flex-col gap-4 items-center mb-4">
          <a href="#pricing" className="inline-flex items-center justify-center rounded-full border border-border/50 hover:border-border/15 bg-primary/20 hover:bg-primary/30 backdrop-blur-sm text-primary ring-1 ring-offset-primary/10 ring-border/10 ring-offset-2 hover:ring-primary/15 px-8 py-3 text-lg font-semibold transition-colors cursor-pointer">
            Become a Member
          </a>
        </motion.div>

        <motion.p initial={{ opacity: 1 }} animate={{ opacity: 1 }} className="text-base short:lg:text-lg sm:text-lg lg:text-xl !leading-[1.1] font-serif text-center text-foreground text-pretty mb-4">
          Unlock premium Discord and Telegram access. Private channels, VIP community benefits, and exclusive member perks. Limited spots available.
        </motion.p>

        <motion.div initial={{ opacity: 1 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-4">
          <a href="#support" className="flex items-center justify-center gap-2 text-base font-serif text-white transition-all px-8 py-3 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 shadow-lg hover:shadow-pink-500/25 cursor-pointer">
            <span>💬</span>
            <span>Get Support</span>
          </a>
          <div className="flex items-center justify-center gap-4">
            <div className="flex items-center gap-2 text-xs font-serif text-foreground/70">
              <FontAwesomeIcon icon={faDiscord} className="w-4 h-4" />
              <span>Discord</span>
            </div>
            <div className="w-px h-4 bg-border/30" />
            <div className="flex items-center gap-2 text-xs font-serif text-foreground/70">
              <FontAwesomeIcon icon={faTelegram} className="w-4 h-4" />
              <span>Telegram</span>
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-black/50 backdrop-blur-md overflow-x-hidden overflow-y-auto overscroll-contain"
            style={{
              WebkitOverflowScrolling: 'touch',
              touchAction: 'pan-y',
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsOpen(false)
                window.history.pushState(null, '', window.location.pathname)
              }
            }}
          >
            <button
              type="button"
              onClick={() => { setIsOpen(false); window.history.pushState(null, '', window.location.pathname) }}
              className="fixed top-3 right-3 z-[120] flex items-center justify-center w-12 h-12 rounded-full bg-black/40 hover:bg-black/60 text-white border border-white/30 transition-colors shadow-xl touch-manipulation"
              style={{ top: 'max(0.75rem, env(safe-area-inset-top))', right: 'max(0.75rem, env(safe-area-inset-right))' }}
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            <div
              className="flex flex-col justify-between gap-3 sm:gap-2 w-full max-w-md mx-auto px-4 py-4 pb-8 min-h-0"
              style={{
                paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
                paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
                minHeight: '100dvh',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex-1 min-h-0 flex flex-col p-4 rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm relative">
                <div className="absolute top-2 right-2 flex gap-1.5 pointer-events-none opacity-0">
                  <FontAwesomeIcon icon={faDiscord} className="w-4 h-4" />
                  <FontAwesomeIcon icon={faTelegram} className="w-4 h-4" />
                </div>
                <h3 className="text-base font-semibold mb-1 text-foreground">Monthly</h3>
                <p className="text-xl font-bold mb-2 text-foreground">€14.99<span className="text-sm font-normal">/month</span></p>
                <ul className="text-left space-y-1 text-sm text-foreground/80 mb-3 flex-1">
                  <li>• Access to all premium channels</li>
                  <li>• Priority customer support</li>
                  <li>• Cancel anytime</li>
                  <li>• Discord and Telegram access</li>
                </ul>
                <Button type="button" className="w-full min-h-[48px] text-sm touch-manipulation" onClick={() => handlePayment('monthly')} disabled={paymentLoading !== null}>
                  {paymentLoading === 'monthly' ? 'Processing...' : 'Choose Monthly'}
                </Button>
              </div>

              <div className="flex-1 min-h-0 flex flex-col p-4 rounded-xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-500/20 via-purple-500/15 to-pink-500/20 backdrop-blur-sm relative shadow-lg shadow-amber-500/10 ring-2 ring-amber-400/30">
                <div className="absolute top-2 right-2 flex gap-1.5">
                  <FontAwesomeIcon icon={faDiscord} className="w-4 h-4 text-foreground/90" />
                  <FontAwesomeIcon icon={faTelegram} className="w-4 h-4 text-foreground/90" />
                </div>
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-amber-500 via-orange-500 to-pink-500 rounded-full shadow-lg">
                  <span className="text-[10px] font-bold text-white">🔥 LIMITED SALE</span>
                </div>
                <h3 className="text-base font-semibold mb-1 mt-2 text-foreground">Lifetime Access</h3>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div>
                    <p className="text-sm text-foreground/60 line-through">$100.00</p>
                    <p className="text-xl font-bold text-foreground">$25<span className="text-sm font-normal"> once</span></p>
                  </div>
                  {mounted && saleTimer && saleTimer !== '00:00:00' && (
                    <motion.div animate={{ x: [0, -2, 2, -2, 2, 0] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }} className="flex flex-col items-end">
                      <p className="text-[10px] font-medium text-foreground/60 uppercase tracking-wider mb-0.5">Deal ends in</p>
                      <div className="flex items-center gap-1">
                        {saleTimer.split(':').map((unit, i) => (
                          <div key={i} className="flex flex-col items-center min-w-[2rem]">
                            <div className="py-1 px-1 rounded-md bg-white/10 border border-white/20">
                              <span className="text-xs font-mono font-bold text-foreground tabular-nums">{unit}</span>
                            </div>
                            <span className="text-[8px] font-medium text-foreground/50 uppercase">{['H', 'M', 'S'][i]}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </div>
                <ul className="text-left space-y-1 text-sm text-foreground/80 mb-3 flex-1">
                  <li className="text-pink-300/90 font-medium">• Private request bot • 200,000+ model packages</li>
                  <li className="text-pink-300/90 font-medium">• Exclusive content website • 500,000+ packages</li>
                  <li>• Lifetime access to all channels</li>
                  <li>• Exclusive lifetime perks</li>
                  <li>• Priority support</li>
                </ul>
                <Button type="button" className="w-full min-h-[48px] text-sm touch-manipulation" onClick={() => handlePayment('lifetime')} disabled={paymentLoading !== null}>
                  {paymentLoading === 'lifetime' ? 'Processing...' : 'Get Lifetime Access'}
                </Button>
              </div>

              <div className="flex-1 min-h-0 flex flex-col p-4 rounded-xl border-2 border-violet-400/60 bg-gradient-to-br from-violet-500/20 via-purple-500/15 to-fuchsia-500/20 backdrop-blur-sm relative shadow-lg shadow-violet-500/10 ring-2 ring-violet-400/30">
                <div className="absolute top-2 right-2 flex gap-1.5">
                  <FontAwesomeIcon icon={faDiscord} className="w-4 h-4 text-foreground/90" />
                  <FontAwesomeIcon icon={faTelegram} className="w-4 h-4 text-foreground/90" />
                </div>
                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 rounded-full shadow-lg">
                  <span className="text-[10px] font-bold text-white">✨ ULTRA</span>
                </div>
                <h3 className="text-base font-semibold mb-1 mt-2 text-foreground">Ultra Lifetime</h3>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div>
                    <p className="text-sm text-foreground/60 line-through">$150.00</p>
                    <p className="text-xl font-bold text-foreground">$45<span className="text-sm font-normal"> once</span></p>
                  </div>
                  {mounted && saleTimer && saleTimer !== '00:00:00' && (
                    <motion.div animate={{ x: [0, -2, 2, -2, 2, 0] }} transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }} className="flex flex-col items-end">
                      <p className="text-[10px] font-medium text-foreground/60 uppercase tracking-wider mb-0.5">Deal ends in</p>
                      <div className="flex items-center gap-1">
                        {saleTimer.split(':').map((unit, i) => (
                          <div key={i} className="flex flex-col items-center min-w-[2rem]">
                            <div className="py-1 px-1 rounded-md bg-white/10 border border-white/20">
                              <span className="text-xs font-mono font-bold text-foreground tabular-nums">{unit}</span>
                            </div>
                            <span className="text-[8px] font-medium text-foreground/50 uppercase">{['H', 'M', 'S'][i]}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </div>
                <ul className="text-left space-y-1 text-sm text-foreground/80 mb-3 flex-1">
                  <li className="text-violet-300/90 font-medium">• Everything from Lifetime</li>
                  <li className="text-violet-300/90 font-medium">• Unlimited requests for life</li>
                  <li className="text-violet-300/90 font-medium">• 3 months early access to all new products</li>
                  <li className="text-violet-300/90 font-medium">• Private personal request bot — instant content</li>
                  <li>• Priority support</li>
                </ul>
                <Button type="button" className="w-full min-h-[48px] text-sm touch-manipulation" onClick={() => handlePayment('ultra-lifetime')} disabled={paymentLoading !== null}>
                  {paymentLoading === 'ultra-lifetime' ? 'Processing...' : 'Get Ultra Lifetime'}
                </Button>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SupportModal isOpen={isSupportOpen} onClose={() => { setIsSupportOpen(false); window.history.replaceState(null, '', window.location.pathname) }} />
    </div>
  )
}
