import React from "react"
import Link from "next/link"

export const Footer = () => {
  return (
    <div className="flex gap-6 items-center absolute bottom-[calc(var(--inset)+0.8rem)] md:bottom-[calc(var(--inset)+1.5rem)] left-1/2 -translate-x-1/2 z-10">
      <Link 
        href="/terms" 
        className="text-xs font-serif text-foreground/60 hover:text-foreground/80 transition-colors"
      >
        Terms of Service
      </Link>
      <div className="w-px h-3 bg-foreground/20" />
      <Link 
        href="/privacy" 
        className="text-xs font-serif text-foreground/60 hover:text-foreground/80 transition-colors"
      >
        Privacy Notice
      </Link>
      <div className="w-px h-3 bg-foreground/20" />
      <Link 
        href="/refund" 
        className="text-xs font-serif text-foreground/60 hover:text-foreground/80 transition-colors"
      >
        Refund Policy
      </Link>
    </div>
  )
}
