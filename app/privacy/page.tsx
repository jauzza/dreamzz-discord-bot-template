export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <h1 className="text-4xl font-serif italic mb-8 text-black">Privacy Notice</h1>
        
        <div className="prose prose-lg max-w-none text-black">
          <p className="text-gray-600 mb-6 text-base">Last updated: 9/15/2025</p>
          
          <h2 className="text-2xl font-semibold mb-4 text-black">Information We Collect</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            We collect information you provide directly, such as when you create an account, make a payment, or contact support. This may include name, email address, and payment details.
          </p>

          <h2 className="text-2xl font-semibold mb-4 text-black">How We Use Information</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>To provide and maintain services.</li>
            <li>To process transactions.</li>
            <li>To send technical notices and support messages.</li>
            <li>To communicate updates, offers, or service information.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Information Sharing</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>We do not sell or trade personal information.</li>
            <li>Information may be shared with service providers (like Paddle or Stripe) to operate the service.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Payment Processing</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Payments are handled by Paddle and Stripe, who may collect and process payment information according to their privacy policies.</li>
            <li>We do not store full payment information on our servers.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Data Security</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>We implement reasonable measures to protect personal information.</li>
            <li>No internet transmission is 100% secure, so we cannot guarantee absolute security.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Cookies and Tracking</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Cookies are used to enhance website experience.</li>
            <li>You can manage cookies through your browser settings.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Your Rights</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Access, update, or delete your personal information.</li>
            <li>Opt out of communications by contacting support@dreamzz.lol</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Children's Privacy</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            The service is not intended for individuals under 13.
          </p>

          <h2 className="text-2xl font-semibold mb-4 text-black">Changes to Privacy Notice</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            Updates may occur; we will notify via this page and update the "Last updated" date.
          </p>

          <h2 className="text-2xl font-semibold mb-4 text-black">Contact</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            Questions? Contact support@dreamzz.lol
          </p>
        </div>
      </div>
    </div>
  )
}