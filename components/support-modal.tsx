"use client"

import { AnimatePresence, motion } from "framer-motion"
import { ArrowLeft, Mail } from "lucide-react"
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faTelegram, faDiscord } from "@fortawesome/free-brands-svg-icons"

interface SupportModalProps {
  isOpen: boolean
  onClose: () => void
}

export function SupportModal({ isOpen, onClose }: SupportModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/40 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="liquid-glass rounded-3xl p-6 sm:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto text-foreground"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={onClose}
              className="liquid-glass-btn flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-serif text-foreground/90 hover:text-foreground hover:bg-white/10 transition-all mb-6"
            >
              <ArrowLeft className="w-4 h-4" />
              Go Back
            </button>

            <h3 className="text-2xl font-serif italic text-center text-foreground mb-2">Support</h3>
            <p className="text-center text-foreground/70 text-sm mb-6">
              Need help? Contact us through one of these channels:
            </p>

            <div className="space-y-3 mb-6">
              <button
                onClick={() => {
                  window.open('https://t.me/your_support', '_blank')
                  onClose()
                }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-[#0088cc]/90 hover:bg-[#0088cc] text-white transition-all shadow-lg"
              >
                <FontAwesomeIcon icon={faTelegram} className="w-6 h-6 shrink-0 text-white" />
                <div className="text-left">
                  <div className="font-semibold">Telegram Support</div>
                  <div className="text-sm text-white/80">@your_support</div>
                </div>
              </button>

              <button
                onClick={() => {
                  window.open('https://discord.com/users/YOUR_USER_ID', '_blank')
                  onClose()
                }}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-[#5865F2]/90 hover:bg-[#5865F2] text-white transition-all shadow-lg"
              >
                <FontAwesomeIcon icon={faDiscord} className="w-6 h-6 shrink-0 text-white" />
                <div className="text-left">
                  <div className="font-semibold">Discord Support</div>
                  <div className="text-sm text-white/80">Direct Message</div>
                </div>
              </button>
            </div>

            <div className="border-t border-white/10 pt-6 mb-6">
              <p className="text-sm text-foreground/70 mb-3">Or send us an email:</p>
              <a
                href="mailto:support@example.com"
                onClick={onClose}
                className="liquid-glass-btn flex items-center gap-3 p-4 rounded-2xl text-foreground hover:bg-white/15 transition-all w-full"
              >
                <Mail className="w-5 h-5 shrink-0 text-foreground/80" />
                <span className="font-medium">support@example.com</span>
              </a>
            </div>

            <div className="mb-6">
              <h4 className="font-semibold text-foreground mb-2">Response Times</h4>
              <ul className="text-sm text-foreground/80 space-y-1 list-disc list-inside">
                <li>Telegram: Within 24 hours</li>
                <li>Discord: Within 24 hours</li>
                <li>Email: Within 24-48 hours</li>
              </ul>
            </div>

            <div className="mb-6">
              <h4 className="font-semibold text-foreground mb-2">Verification Times</h4>
              <p className="text-sm text-foreground/80 mb-2">After receiving your verification code:</p>
              <ul className="text-sm text-foreground/80 space-y-2 list-disc list-inside">
                <li>Discord: Instant access when using your verification code. If you lose your code, it may take up to 24 hours for us to assist you.</li>
                <li>Telegram: Instant access via join link</li>
              </ul>
              <p className="text-sm text-foreground/80 mt-2">
                If you lose your Discord verification code, please contact support immediately. We will assist you within 24 hours.
              </p>
            </div>

            <p className="text-xs text-foreground/60 text-center">
              When contacting support, please include your order details, transaction ID, or verification code for faster assistance.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
