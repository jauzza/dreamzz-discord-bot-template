export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <h1 className="text-4xl font-serif italic mb-8 text-black">Terms of Service</h1>
        
        <div className="prose prose-lg max-w-none text-black">
          <p className="text-gray-600 mb-6 text-base">Last updated: 9/15/2025</p>
          
          <h2 className="text-2xl font-semibold mb-4 text-black">Acceptance of Terms</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            By accessing and using Dreamzz services, you agree to be bound by these Terms of Service.
          </p>

          <h2 className="text-2xl font-semibold mb-4 text-black">Service Description</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            Dreamzz provides access to premium servers, including Discord and Telegram channels, exclusive materials, and member benefits.
          </p>

          <h2 className="text-2xl font-semibold mb-4 text-black">Accounts</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>You are responsible for maintaining the confidentiality of your account credentials.</li>
            <li>You accept responsibility for all activities that occur under your account.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Payments</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>All payments are processed securely via Paddle or Stripe.</li>
            <li>Subscriptions are billed monthly or as a one-time lifetime payment.</li>
            <li>All prices include applicable taxes.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Refund Policy</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Refund requests must be submitted within 24 hours of purchase.</li>
            <li>Lifetime memberships are non-refundable after 24 hours.</li>
            <li>Refunds may be denied if there is evidence of misuse or abuse of the service.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Access and Usage</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Members receive immediate access to servers and other benefits upon joining.</li>
            <li>Access and usage may be tracked to ensure fair usage and prevent abuse.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Prohibited Use</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>You may not use the service for unlawful purposes.</li>
            <li>Abuse of subscriptions or attempting to obtain a refund after using the service is prohibited.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Termination</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            Dreamzz may suspend or terminate your account immediately for violations of these Terms.
          </p>

          <h2 className="text-2xl font-semibold mb-4 text-black">Changes to Terms</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            We may update these Terms at any time. Material changes will be communicated with at least 30 days notice.
          </p>

          <h2 className="text-2xl font-semibold mb-4 text-black">Contact</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            Questions? Contact us at support@dreamzz.lol
          </p>
        </div>
      </div>
    </div>
  )
}
