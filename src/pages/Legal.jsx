// Draft policy pages. Placeholders in [brackets] must be filled in, and the text
// should be checked by a lawyer before launch.
import { Link } from 'react-router';

const UPDATED = '20 December 2026';

function Page({ title, children }) {
  return (
    <article className="page max-w-[48rem] animate-rise py-[clamp(2.5rem,7vw,5rem)] leading-relaxed text-ink-2 [&_a]:font-semibold [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-10 [&_h2]:mb-2 [&_h2]:font-display [&_h2]:text-h2 [&_h2]:font-bold [&_h2]:text-ink [&_li]:mt-1.5 [&_li]:marker:text-brand [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6">
      <h1 className="font-display text-display font-extrabold text-ink">{title}</h1>
      <p className="mt-3 text-sm text-muted">Last updated {UPDATED}</p>
      {children}
      <h2>Contact</h2>
      <p>[Registered business name], [address], Bangladesh. Trade licence [number]. Email [support email]. Phone [support phone].</p>
    </article>
  );
}

export function Terms() {
  return (
    <Page title="Terms of service">
      <p>These terms apply when you use InfluencerHub, a marketplace where brands hire content creators in Bangladesh. By creating an account you agree to them.</p>
      <h2>Accounts</h2>
      <ul>
        <li>You must be at least 18, or have a parent's or guardian's permission, and give true information.</li>
        <li>Each account is either a creator account or a brand account. You are responsible for everything done with your login.</li>
        <li>Creators are reviewed before their profile goes live. We may refuse, suspend or close an account that breaks these terms.</li>
      </ul>
      <h2>How orders work</h2>
      <ul>
        <li>A brand orders a creator's package and pays the package price plus the service fee shown at checkout.</li>
        <li>We hold the payment. The creator has the time shown on the order to accept. If they decline or don't respond, the brand gets a full refund.</li>
        <li>The creator delivers within the package's delivery time. The brand can approve, ask for the number of revisions the package includes, or open a dispute.</li>
        <li>If the brand does not respond to a delivery within the time shown on the order, the order is approved automatically.</li>
        <li>When an order is approved, the creator's earnings (the package price minus our commission) become available after a short hold and can be withdrawn to bKash, Nagad or a bank account.</li>
      </ul>
      <h2>Fees</h2>
      <p>Brands pay a service fee on top of the package price, and we keep a commission from the creator's earnings. Current rates are shown at checkout and in the creator dashboard. We may change them for future orders.</p>
      <h2>Keep deals on InfluencerHub</h2>
      <p>Do not ask for or share phone numbers, emails or other contact details to arrange payment outside the site. Phone numbers, emails and links are always hidden in chat, before and after an order is accepted. Accounts that move deals off the site may be closed.</p>
      <h2>Content and rights</h2>
      <ul>
        <li>Creators confirm they own or have permission for everything they upload and deliver, including music, footage and people shown.</li>
        <li>Unless the brief says otherwise, the brand may use delivered content on its own channels for promoting the product in the brief. Creators keep the right to show it in their portfolio.</li>
        <li>Paid promotions must be disclosed as required by the platform they are posted on and by law.</li>
        <li>No illegal, hateful, misleading or adult content, and no promotion of gambling, weapons or banned products.</li>
      </ul>
      <h2>Disputes</h2>
      <p>If something goes wrong, either side can open a dispute on the order. Our team reviews the brief, the delivery and the messages and decides whether the creator is paid or the brand is refunded. Our decision on the order is final for the money we hold.</p>
      <h2>Liability</h2>
      <p>We provide the marketplace and hold payments, but we are not a party to the work agreed between a brand and a creator. We are not responsible for results such as views, sales or follower growth. Our liability for any order is limited to the amount paid for that order.</p>
      <h2>Changes</h2>
      <p>We may update these terms. We will tell you about important changes by email or on the site. Using InfluencerHub after a change means you accept it.</p>
      <h2>Law</h2>
      <p>These terms are governed by the laws of Bangladesh. Courts in Dhaka have jurisdiction.</p>
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy policy">
      <p>This policy explains what personal information InfluencerHub collects and how we use it.</p>
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account:</strong> name, email address, profile photo and how you signed in (email or Google). Passwords are handled by Google Firebase; we never see or store them.</li>
        <li><strong>Creator profile:</strong> display name, bio, location, languages, categories, social media handles and follower counts, portfolio videos and images, and packages.</li>
        <li><strong>Payout details:</strong> bKash, Nagad or bank account name and number. Only you and our team can see them.</li>
        <li><strong>Brand profile:</strong> company name, logo, website, industry, contact person and phone.</li>
        <li><strong>Orders and messages:</strong> briefs, deliveries, reviews, chat messages and payment records.</li>
        <li><strong>Technical:</strong> basic logs such as IP address and browser type, used for security.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To run the marketplace: show profiles, process orders and payments, send payouts and notifications.</li>
        <li>To keep the site safe: review creators, prevent fraud and settle disputes.</li>
        <li>To contact you about your account and orders. We do not send marketing emails without your consent.</li>
      </ul>
      <h2>Who can see it</h2>
      <ul>
        <li>Public creator profiles, portfolios, packages and reviews can be seen by anyone.</li>
        <li>The other side of an order sees the brief, deliveries and messages for that order.</li>
        <li>We use service providers to run the site: Google Firebase (sign-in), MongoDB Atlas (database), Cloudinary (photos and videos), our payment gateway, and our email provider. They process data only to provide their service to us.</li>
        <li>We share information with authorities only when the law requires it.</li>
        <li>We do not sell your personal information.</li>
      </ul>
      <h2>How long we keep it</h2>
      <p>We keep your account information while your account is open. Order and payment records are kept for [number] years for accounting and legal reasons. Notifications are deleted after 90 days.</p>
      <h2>Your choices</h2>
      <p>You can edit your profile at any time. To get a copy of your data or close your account, email [support email]. We will reply within 30 days.</p>
      <h2>Security</h2>
      <p>Connections to the site are encrypted, sign-in is handled by Firebase, and payout details are visible only to you and our team. No system is perfectly secure, so please keep your login safe.</p>
    </Page>
  );
}

export function RefundPolicy() {
  return (
    <Page title="Refund policy">
      <p>Brands pay when they place an order. We hold the money until the brand approves the content, so brands are protected if the work doesn't happen.</p>
      <h2>Full refunds</h2>
      <ul>
        <li>The creator declines the order.</li>
        <li>The creator does not accept the order within the time shown on the order.</li>
        <li>Our team decides a dispute in the brand's favour.</li>
      </ul>
      <p>A full refund includes the package price and the service fee.</p>
      <h2>When refunds are not given</h2>
      <ul>
        <li>After the brand approves the delivery, or after the order is approved automatically because the brand did not respond in time.</li>
        <li>When the creator delivered what the package and brief described, even if the results (views, sales) were lower than hoped.</li>
      </ul>
      <h2>Revisions and disputes</h2>
      <p>If a delivery doesn't match the brief, first ask for a revision (the number included is shown on the package). If the problem isn't fixed, open a dispute on the order before approving it. Our team will review the brief, the delivery and the messages and decide.</p>
      <h2>How refunds are paid</h2>
      <p>Refunds go back to the payment method used, through our payment gateway. They usually arrive within [7 to 10] working days, depending on the bank or mobile wallet.</p>
      <h2>Cancelling before payment</h2>
      <p>You can cancel an order that you haven't paid for at any time, from the order page. See also our <Link to="/terms">Terms of service</Link>.</p>
    </Page>
  );
}
