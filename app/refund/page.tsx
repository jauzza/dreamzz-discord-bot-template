export default function RefundPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="container mx-auto px-4 py-16 max-w-4xl">
        <h1 className="text-4xl font-serif italic mb-8 text-black">Refund Policy</h1>
        
        <div className="prose prose-lg max-w-none text-black">
          <p className="text-gray-600 mb-6 text-base">Last updated: 9/15/2025</p>
          
          <h2 className="text-2xl font-semibold mb-4 text-black">Eligibility</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Refunds must be requested within 24 hours of purchase.</li>
            <li>Lifetime memberships are non-refundable after 24 hours.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Monthly Subscriptions</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Refunds allowed only within 24 hours of the initial purchase.</li>
            <li>Cancelled subscriptions retain access until the end of the billing period.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Lifetime Memberships</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Refunds allowed only within 24 hours of purchase.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Requesting a Refund</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Contact support@dreamzz.lol with order details and reason.</li>
            <li>Requests will be reviewed within 2–3 business days.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Processing</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            Approved refunds are processed within 5–10 business days to the original payment method.
          </p>

          <h2 className="text-2xl font-semibold mb-4 text-black">Non-Refundable Items</h2>
          <ul className="mb-6 text-base leading-relaxed text-gray-800 list-disc ml-6">
            <li>Lifetime memberships after 24 hours.</li>
            <li>Monthly subscriptions after 24 hours.</li>
            <li>Accounts showing abuse or misuse.</li>
          </ul>

          <h2 className="text-2xl font-semibold mb-4 text-black">Chargebacks</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            Initiating a chargeback may lead to account suspension. Contact support first to resolve issues.
          </p>

          <h2 className="text-2xl font-semibold mb-4 text-black">Account Termination</h2>
          <p className="mb-6 text-base leading-relaxed text-gray-800">
            Refunds result in immediate account termination and loss of server access.
          </p>
        </div>
      </div>
    </div>
  )
}