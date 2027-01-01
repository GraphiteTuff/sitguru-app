// lib/help/content.ts
/** Structured FAQ / step bodies migrated from legacy /help-center (modernized). */

import { VETERANS_MILITARY_FAMILIES_PROGRAM } from "@/lib/programs/veterans-military-families";

export type HelpFaqItem = { question: string; answer: string };
export type HelpStepBlock = {
  title: string;
  audience: string;
  steps: string[];
  tips?: string[];
};

/** Shared modernization note used across PawReport-related answers */
export const AUTOMATED_WALK_REALITY =
  "Gurus track walks live via the high-accuracy phone dashboard, sending instant push alerts for potty breaks and a beautiful responsive email report the moment a walk ends.";

export const gettingStartedFaqs: HelpFaqItem[] = [
  {
    question: "What is SitGuru?",
    answer:
      "SitGuru is a trusted pet care marketplace that helps Pet Parents connect with local Pet Gurus for walks, sitting, drop-ins, boarding, training support, and other local pet care needs.",
  },
  {
    question: "How does SitGuru work?",
    answer:
      "SitGuru helps Pet Parents discover and book local Gurus for walks, sitting, boarding, drop-ins, daycare, training support, and other pet care needs. The dashboard keeps profiles, bookings, messages, PawReport Live updates, payments, and support context organized. During walks, " +
      AUTOMATED_WALK_REALITY,
  },
  {
    question: "Who is SitGuru for?",
    answer:
      "SitGuru is for Pet Parents who need trusted local care, Gurus who want to offer pet care services independently, and Ambassadors who help introduce SitGuru to local communities, students, partners, and pet families.",
  },
  {
    question: "Is SitGuru free to join?",
    answer:
      "Yes. Pet Parents can sign up free, Gurus can start their profile free, and Ambassadors can apply or participate through the appropriate SitGuru pathway. Booking payments, payouts, and referral activity are handled separately inside the platform when applicable.",
  },
  {
    question: "What is a Pet Guru?",
    answer:
      "A Pet Guru is a local pet care provider on SitGuru. That can include dog walkers, sitters, drop-in caregivers, boarding providers, trainers, groomers, and experienced pet people who want to help local families.",
  },
  {
    question: "What dashboards are available?",
    answer:
      "Pet Parents use the customer dashboard for pets, bookings, messages, live PawReports, PawPerks, and SitGuru University. Gurus use their dashboard as a workstation for profile setup, pricing, My Calendar, bookings, the high-accuracy phone walk publisher, reviews, messages, and payouts. Ambassadors use their dashboard for referrals, outreach, and program activity.",
  },
];

export const accountFaqs: HelpFaqItem[] = [
  {
    question: "How do I create a SitGuru account?",
    answer:
      "Use the signup page and choose whether you are joining as a Pet Parent, Future Guru, Ambassador, or more than one role. SitGuru One Access lets users move between the dashboards connected to their account.",
  },
  {
    question: "How do phone login codes work?",
    answer:
      "SitGuru texts a secure 6-digit one-time code to your mobile number so you can create an account, sign in, or protect access. Codes usually arrive within a minute. Use only the newest code, and never share login codes with anyone.",
  },
  {
    question: "What if my phone never gets the SitGuru login code?",
    answer:
      "Confirm the number is typed correctly, wait about a minute, then request a new code after completing the secure login check. Check that the phone can receive SMS and is not blocking unknown senders. If texts still do not arrive, contact SitGuru with the phone number on the account so we can check SMS delivery.",
  },
  {
    question: "What should I do if I cannot log in or reset my password?",
    answer:
      "Check that you are using the correct phone number or email. Try requesting a fresh login code. If you still cannot access your account, contact SitGuru through the contact page and include the email or phone number connected to your account.",
  },
  {
    question: "Can I update my profile photo, pet bio, or account details later?",
    answer:
      "Yes. Update account details, profile photo, pet bio and care notes, Guru service area, pricing, Ambassador contact information, and notification preferences from the proper dashboard area when tools are available.",
  },
  {
    question: "What does Guru approval mean?",
    answer:
      "After you submit your Guru onboarding packet and complete required trust and safety steps, SitGuru reviews your account. “Submitted” means we received your packet and will review it — you are not fully bookable until approval steps are complete.",
  },
];

export const onboardingGuides: HelpStepBlock[] = [
  {
    title: "Guru Onboarding",
    audience: "For Gurus",
    steps: [
      "Step 1: Complete your profile with name, bio, photo, and experience.",
      "Step 2: Set your service area so local Pet Parents can find you.",
      "Step 3: Add services, pricing, and request public visibility.",
      "Step 4: Complete Trust & Safety Screening when required or view the launch-year waiver.",
      "Step 5: Submit your Guru Onboarding Packet with acknowledgments and typed signature.",
      "Step 6: Connect Stripe payouts so SitGuru can pay eligible earnings.",
      "Step 7: Practice PawReport Live on /guru/walk/[bookingId] so you can publish GPS, potty taps, and automated end-of-walk reports.",
    ],
    tips: [
      "Submitted means SitGuru received your packet and will review it (Guru approval).",
      "You can continue to Stripe setup while the onboarding packet is pending review.",
      "Only upload documents if SitGuru specifically requested them.",
    ],
  },
  {
    title: "Ambassador Onboarding",
    audience: "For Ambassadors",
    steps: [
      "Complete your Ambassador profile and contact details.",
      "Review Ambassador expectations and referral guidance.",
      "Use your referral code or referral link when sharing SitGuru.",
      "Complete Stripe payout setup if referral or ambassador payouts apply.",
      "Track referral activity and follow SitGuru updates as the program grows.",
    ],
    tips: [
      "Referral setup helps SitGuru credit the right person or campaign.",
      "Stripe may be needed before eligible referral payouts can be sent.",
      "Contact SitGuru if your referral code or dashboard looks incorrect.",
    ],
  },
  {
    title: "Pet Parent Setup",
    audience: "For Pet Parents",
    steps: [
      "Create your Pet Parent account.",
      "Add pet details, a clear pet bio, photos, and helpful care instructions.",
      "Search for a Guru and review their profile, services, and location.",
      "Request a booking and review the service details.",
      "Pay securely through SitGuru checkout when prompted.",
      "Use your dashboard and live walk link to track bookings, messages, receipts, push alerts, and automated PawReport emails.",
    ],
    tips: [
      "Clear pet details help Gurus provide better care.",
      "Keep booking conversations organized through SitGuru when available.",
      "Contact support if checkout or booking details look incorrect.",
    ],
  },
];

export const billingFaqs: HelpFaqItem[] = [
  {
    question: "How do Pet Parents pay for services?",
    answer:
      "Pet Parents, Gurus, and Ambassadors can use any of these payment methods to pay for SitGuru services: Stripe, PayPal, Apple Pay, Google Pay, Venmo, and Plaid. Pay in SitGuru checkout only. Credits, promo codes, gift cards, and optional Guru tips stay on the same booking. Receipts, PawReports, messages, and reviews stay connected to the SitGuru dashboard.",
  },
  {
    question: "Can I pay or get paid outside SitGuru?",
    answer:
      "No. SitGuru bookings should be paid through SitGuru checkout only. Stripe, PayPal, Apple Pay, Google Pay, Venmo, and Plaid are SitGuru’s trusted payment stack inside checkout — not a personal Venmo, PayPal, Zelle, Cash App, cash, or bank transfer to a Guru or Ambassador. Trust & Safety means SitGuru holds the booking.",
  },
    {
    question: "Why do Gurus need to set up Stripe?",
    answer:
      "When you’re ready to accept paid bookings, a quick Stripe setup lets SitGuru send your earnings from eligible bookings, tips, and related payouts. You can build your profile and get discovered first — finish the secure partner steps later from Earnings.",
  },
  {
    question: "Why do Ambassadors need to set up Stripe?",
    answer:
      "Ambassadors may need Stripe setup before eligible ambassador payouts, commission, or referral earnings can be sent.",
  },
  {
    question: "How do tips work?",
    answer:
      "When tips are available, Pet Parents should add tips through SitGuru checkout or the SitGuru booking flow only. Tip records stay connected to the booking so Admin and Guru payout views can track them correctly. Tips are optional gratuity and are not taxed.",
  },
  {
    question: "Does SitGuru collect sales tax?",
    answer:
      "Yes on card checkout. SitGuru collects sales tax on the service and Marketplace Support in states that tax pet-care marketplace bookings, including Minnesota. Gurus list rates without tax and do not file that sales tax. Optional tips are not taxed. Gurus still handle their own income taxes.",
  },
  {
    question: "How do credits, promo codes, and gift cards work?",
    answer:
      "PawPerks credits, referral credits, promo codes, gift cards, and SitGuru credits should be entered or tracked through SitGuru only. If a credit or code does not appear correctly, contact support before paying.",
  },
  {
    question: "How do refunds work?",
    answer:
      "Refund eligibility depends on booking status, cancellation timing, and the service details. Contact support@sitguru.com with your booking ID, role, and a clear description — Admin can review checkout status, payouts, and Stripe references to help resolve refund questions.",
  },
  {
    question: "Who do I contact for payment or payout help?",
    answer:
      "Use the contact page or email support@sitguru.com. Include your name, account email, role, booking details if applicable, and a clear description of the issue.",
  },
  {
    question: "What is Marketplace Support / the booking fee?",
    answer:
      "SitGuru's booking flow currently shows Marketplace Support — Free during launch. No future per-booking amount, payer, or start date is published in Help. Review the checkout summary before paying, and email support@sitguru.com if a fee line looks unexpected.",
  },
];

export const paymentFlows: HelpStepBlock[] = [
  {
    title: "Pet Parents: paying for care",
    audience: "Pet Parents",
    steps: [
      "Choose a Guru from SitGuru search or a Guru profile.",
      "Select the service, dates, pet, care location, notes, and any available pricing options.",
      "Review the SitGuru checkout summary before payment, including service subtotal, Marketplace Support when applicable, sales tax when it applies, credits, promo codes, gift cards, and optional Guru tip.",
      "Pay through SitGuru checkout only using Stripe, PayPal, Apple Pay, Google Pay, Venmo, Plaid, or other methods SitGuru shows — plus credits or promo codes when available.",
      "Return to your Pet Parent dashboard for booking status, receipts, messages, live PawReport tracking, instant potty push alerts, and the automated email report when the walk ends.",
    ],
  },
  {
    title: "Gurus: getting paid for SitGuru bookings",
    audience: "Gurus",
    steps: [
      "Complete Guru onboarding, profile, service area, services, pricing, and My Calendar setup.",
      "Connect Stripe payout setup from the Guru dashboard before eligible payouts can be sent.",
      "List rates without sales tax. SitGuru collects and remits sales tax on card bookings in states that tax pet-care marketplace services. Do not ask Pet Parents to pay off-platform.",
      "Use the booking dashboard to track payment status, payout status, estimated Guru payout, tips, booking history, PawReports, and reviews.",
      "Contact SitGuru support if a payout, Stripe account, booking total, or tip looks incorrect.",
    ],
  },
  {
    title: "Ambassadors: referral and reward payouts",
    audience: "Ambassadors",
    steps: [
      "Use your SitGuru referral code or link so referrals can be tracked correctly.",
      "Direct Pet Parents and Gurus to SitGuru signup, Guru profiles, and SitGuru checkout instead of off-platform payment arrangements.",
      "Complete Stripe payout setup if eligible Ambassador, referral, or commission payouts apply to your role.",
      "Track referral activity from the Ambassador dashboard as tools become available.",
      "Contact SitGuru support if your referral code, link, reward, or payout setup looks incorrect.",
    ],
  },
  {
    title: "Custom quotes, credits, and support review",
    audience: "All roles",
    steps: [
      "Some bookings may use custom quotes when pricing needs review before checkout.",
      "Credits, promo codes, gift cards, and optional Guru tips should be entered or tracked through SitGuru only.",
      "If checkout does not look right, stop before paying and contact SitGuru support with the booking, Guru, pet, date, and payment issue.",
      "Admin may review quote requests, payment options, checkout status, credits, tips, payout status, and Stripe references to help resolve questions.",
    ],
  },
];

export const guruStripeSteps: string[] = [
  "Open payout setup from your Guru dashboard Earnings page when you’re ready.",
  "Choose Stripe (or PayPal) and follow the quick secure partner screens.",
  "If you used Apple Hide My Email, that’s fine — finish the secure partner steps so payouts can continue.",
  "If you close the partner screens early, tap Continue secure setup anytime. SitGuru updates automatically when you’re done.",
  "Confirm you’re ready in Earnings, then accept paid bookings.",
  "Never request cash, Venmo, Zelle, Cash App, or other off-platform payments for SitGuru bookings.",
];

export const parentPaymentSteps: string[] = [
  "Select a Guru and booking details (service, dates, pet, location, notes).",
  "Open SitGuru checkout and review the full summary before paying.",
  "Apply credits, promo codes, or gift cards when available.",
  "Add an optional Guru tip when the checkout flow offers it.",
  "Pay with a supported SitGuru checkout method (Stripe, PayPal, Apple Pay, Google Pay, Venmo, or Plaid).",
  "Confirm the receipt in your dashboard — live PawReport tracking, push alerts, and the end-of-walk email stay attached to the same booking.",
];

export const ambassadorStripeSteps: string[] = [
  "Open Ambassador Stripe setup from your Ambassador dashboard or Billing help.",
  "Complete Stripe payout onboarding for eligible referral or commission earnings.",
  "Share only SitGuru referral links and direct users to SitGuru checkout.",
  "Track referral activity in the Ambassador dashboard as tools become available.",
  "Contact support if your code, link, or payout status looks incorrect.",
];

export const bookingFaqs: HelpFaqItem[] = [
  {
    question: "How do bookings work on SitGuru?",
    answer:
      "Bookings organize the service, date, time, location, pet, Guru, payment status, messages, PawReport activity, and support context. Pet Parents use bookings to follow care, and Gurus use bookings as their work queue.",
  },
  {
    question: "What should be confirmed before care starts?",
    answer:
      "Confirm service type, date, time window, location, access instructions, pet details, feeding, medication, walking preferences, emergency contacts, payment status, and PawReport expectations before care begins.",
  },
  {
    question: "How do schedules and holiday surge pricing work?",
    answer:
      "Gurus manage availability and rates in My Calendar, including peak-time and holiday surge pricing when offered. Pet Parents see the applicable price in checkout before confirming. If a holiday rate looks unexpected, message the Guru early or contact support before paying.",
  },
  {
    question: "How do I cancel a visit or rebook?",
    answer:
      "Open the booking from your dashboard and follow the cancel or reschedule options when available, or message the Guru promptly to cancel a visit and request a rebook for a new time. Cancellation timing can affect refunds — see Billing & Refunds if you need a payout or checkout review.",
  },
  {
    question: "Why use SitGuru for repeat care?",
    answer:
      "Using SitGuru for repeat care helps keep pet instructions, service history, reviews, communication, receipts, automated PawReports, and support context in one place.",
  },
  {
    question: "What if something changes after a booking is requested?",
    answer:
      "Message early. If timing, location, pet needs, walk expectations, access details, or service details change, Pet Parents and Gurus should clarify those details before care happens.",
  },
];

export const liveCareFaqs: HelpFaqItem[] = [
  {
    question: "What is PawReport Live?",
    answer:
      "PawReport Live is the automated care update system connected to a booking. It shows when care starts, live walk activity, distance and duration, photos, potty updates, food and water confirmations, medication, play, mood, notes, and a final summary. " +
      AUTOMATED_WALK_REALITY,
  },
  {
    question: "Do Gurus still text or email me manually when the walk is done?",
    answer:
      "No. SitGuru replaced manual “I’ll text you later” updates. " +
      AUTOMATED_WALK_REALITY +
      " You can also open the live map anytime at /parent/walk/[bookingId].",
  },
  {
    question: "How does live walk tracking work for Gurus?",
    answer:
      "Open /guru/walk/[bookingId] on your phone, allow high-accuracy location, keep the tab in the foreground, start the walk, tap potty or break actions as they happen, and end the walk when finished. Instant push alerts fire for potty events; SitGuru sends the responsive PawReport email automatically when the walk ends.",
  },
  {
    question: "What should Pet Parents expect to see?",
    answer:
      "Expect live map movement, distance and duration, potty push alerts, break badges, photos and care notes when logged, a home-safe success card on your phone when the walk ends, and a beautiful responsive email report with metrics and timeline — without waiting for a manual text from your Guru.",
  },
  {
    question: "Why does location permission matter?",
    answer:
      "Live walk tracking uses the phone’s location permission on the Guru publisher page. If the Guru blocks location access, closes the tab, or locks the screen for long periods, tracking may pause until the tab is active again.",
  },
  {
    question: "Are PawReports only for dog walks?",
    answer:
      "No. PawReports support dog walks, drop-ins, pet sitting, boarding, daycare, house sitting, and other services. Live GPS walk tracking is used when walking is part of the booking; other updates support many care types.",
  },
];

export const safetyFaqs: HelpFaqItem[] = [
  {
    question: "How does SitGuru support trust and safety?",
    answer:
      "SitGuru may use profile reviews, trust and safety / compliance steps, communication tools, support records, user reports, PawReport history (including GPS and automated visit timelines), and platform rules to help protect pets, Pet Parents, Gurus, Ambassadors, and the community.",
  },
  {
    question: "Why does SitGuru encourage organized records?",
    answer:
      "Organized communication, booking details, care notes, service records, automated PawReports, walk summaries, and support records help everyone understand what was requested, what was confirmed, and what happened if a question comes up later.",
  },
  {
    question: "Does SitGuru provide insurance?",
    answer:
      "Marketplace protections and any insurance or coverage programs (when offered) are described during onboarding and in platform terms. Always confirm what applies to your booking. No online marketplace removes every real-world risk.",
  },
  {
    question: "What if I have an urgent pet safety issue?",
    answer:
      "For urgent pet safety, medical, or emergency issues, contact your veterinarian, local emergency services (emergency phone / 911), or the proper local authority first. SitGuru support can help with platform-related questions after the animal is safe.",
  },
  {
    question: "How do I file an incident report or report a concern?",
    answer:
      "Use the contact page and include as much detail as possible (booking ID, times, what happened, and screenshots if relevant). For urgent pet safety, contact local professionals first, then follow up with SitGuru for an incident report on the platform record.",
  },
  {
    question: "Does trust and safety remove all risk?",
    answer:
      "No online marketplace can remove every risk. Pet care involves real people, real pets, and real-world circumstances. SitGuru’s goal is to support better information, clearer communication, and safer decisions.",
  },
];

export const reviewFaqs: HelpFaqItem[] = [
  {
    question: "When can a Pet Parent leave a review?",
    answer:
      "Pet Parents should leave a review after a completed booking. Open the booking details from the Pet Parent dashboard, choose a star rating, write clear feedback, mark whether you would book again, and submit.",
  },
  {
    question: "What should Pet Parents include in a helpful review?",
    answer:
      "Mention the service booked, communication, whether live PawReport updates and automated push/email reports were useful, whether the Guru followed pet instructions, and what made the experience feel safe or trustworthy.",
  },
  {
    question: "How do Guru ratings and review counts appear?",
    answer:
      "Guru public profiles show real review counts and rating averages from completed booking reviews. When a Guru has no real reviews yet, SitGuru shows New Guru / New instead of fake ratings.",
  },
  {
    question: "Can Gurus ask for reviews?",
    answer:
      "Gurus may politely remind Pet Parents to review a completed booking, but should not pressure them or ask for dishonest feedback. Reliable care plus accurate live tracking and automated PawReports is the best path to strong reviews.",
  },
  {
    question: "How should Ambassadors explain reviews?",
    answer:
      "Ambassadors can tell new users that SitGuru uses real booking-based reviews to build trust — not inflated numbers — so families can choose care confidently.",
  },
];

export const programFaqs: HelpFaqItem[] = [
  {
    question: "What does an Ambassador do?",
    answer:
      "Ambassadors help introduce SitGuru to Pet Parents, future Gurus, local partners, students, community groups, and military-connected networks by sharing referral links, answering basic questions, and routing people to the correct signup path.",
  },
  {
    question: `What are Student Hire, Community Hire, and ${VETERANS_MILITARY_FAMILIES_PROGRAM.shortName}?`,
    answer:
      `These are SitGuru program pathways for students and recent grads, local community members, and military-connected applicants such as veterans, spouses, and eligible dependents through the ${VETERANS_MILITARY_FAMILIES_PROGRAM.displayName}. Applications do not guarantee approval, placement, bookings, or payouts.`,
  },
  {
    question: "How do Ambassador referrals work?",
    answer:
      "Use your Ambassador referral code or link when sharing SitGuru. Referral activity may be tracked in the Ambassador dashboard. Contact SitGuru if your code, link, or dashboard looks incorrect.",
  },
  {
    question: "Do Ambassadors need Stripe?",
    answer:
      "Ambassadors may need Stripe payout setup before eligible referral, commission, or ambassador payouts can be sent. See the Ambassador Stripe Setup Guide under Billing & Refunds.",
  },
];

export const careerFaqs: HelpFaqItem[] = [
  {
    question: "Where are SitGuru jobs posted?",
    answer:
      "Open company careers and internships are posted at sitguru.com/careers. Each listing shows the role type, location, compensation, and how to apply. SitGuru HR publishes roles when they are open — they are not always hiring for every track.",
  },
  {
    question: "How do I apply for a SitGuru career?",
    answer:
      "Open the role on sitguru.com/careers, then use Apply now if a Handshake or application link is listed, or email careers@sitguru.com with the job title in the subject line. Include a short note and any relevant work samples.",
  },
  {
    question: "Are SitGuru careers the same as becoming a Guru?",
    answer:
      "No. A SitGuru career is a company role with SitGuru / Graff Enterprises. Becoming a Guru means joining the marketplace as an independent pet care provider. Student Hire, Community Hire, and military family pathways are Guru on-ramps, not company internships or staff jobs.",
  },
  {
    question: "Who reviews career applications?",
    answer:
      "SitGuru reviews complete applications sent through the posting or careers@sitguru.com. Applying does not guarantee an interview or an offer. For marketplace or program questions, use the Help Center or support@sitguru.com.",
  },
];

export const internshipFaqs: HelpFaqItem[] = [
  {
    question: "What is the SitGuru Internship Program?",
    answer:
      "It is a structured, supervised, project-based internship. The current Social Media & Community Growth Intern works with the Founder & CEO on a real market-growth project: research, approved multi-platform campaigns, measurement, and a final playbook SitGuru can use.",
  },
  {
    question: "Is the internship paid?",
    answer:
      "Spring 2027 internships are unpaid and offered for academic credit only. Your college or university must approve the placement and determines credit and required hours. SitGuru supports school-approved placements with learning objectives, documentation, hour verification, supervision, and midpoint/final evaluations.",
  },
  {
    question: "Which schools can apply?",
    answer:
      "The internship is open to students at any college or university whose academic program approves the experience. Marketing, communications, business, entrepreneurship, analytics and related programs are especially strong fits. SitGuru does not limit the posting to one campus.",
  },
  {
    question: "Is the internship remote?",
    answer:
      "Spring 2027 is fully remote and flexible around the academic calendar. Summer and Fall may include optional, supervised local campus and community activities when aligned with school requirements. Hours follow the approved academic requirement.",
  },
  {
    question: "How do I apply for the internship?",
    answer:
      "Complete the internship application at sitguru.com/careers#internship-application and choose Spring, Summer or Fall 2027. The form prepares an email to intern@sitguru.com that you send from your email app, with any relevant work samples. Selected candidates are contacted for an interview.",
  },
  {
    question: "Can I use a Summer or Fall internship for a senior capstone?",
    answer: "Potential projects include campus and community growth, social media campaigns, marketing analytics and business development. Speak with your academic advisor about capstone, practicum or course eligibility. Your school determines credit and approval.",
  },
  {
    question: "Is this the same as Student Hire?",
    answer:
      "No. Student Hire is a marketplace pathway toward becoming a Guru. The Internship Program is a SitGuru company educational placement. Students can explore both, but they are different applications.",
  },
];

export const homeWifiAccessFaqs: HelpFaqItem[] = [
  {
    question: "Why might SitGuru open on cellular but not on home Wi‑Fi?",
    answer:
      "Many home internet routers include an optional Advanced Security or Safe Browsing feature. Those tools sometimes pause access to legitimate websites for technical reasons — not because of the site’s content, subject matter, or ownership. Trying cellular (or another network) is a quick way to tell whether the issue is your home Wi‑Fi security filter.",
  },
  {
    question: "Does a Wi‑Fi security warning mean something is wrong with SitGuru?",
    answer:
      "Not necessarily. Automated filters can flag brand-new domains, recent DNS changes, or incomplete reputation data even when a site is a normal business website. SitGuru is a pet-care marketplace. If something looks wrong on your network only, follow the approve/allow steps below and email support@sitguru.com so we can help.",
  },
  {
    question: "What should I send to SitGuru Support?",
    answer:
      "Email support@sitguru.com with: (1) a screenshot of any block or warning page, (2) your internet provider name if you know it (for example Xfinity, Cox, Spectrum, Frontier, Verizon, or Quantum Fiber), (3) whether the site works on cellular, and (4) the device and browser you used. That helps us guide you quickly.",
  },
];

export const homeWifiApproveSteps: string[] = [
  "Confirm the page opens on cellular data or another network. If it does, the pause is almost always on your home Wi‑Fi security feature.",
  "Open your internet provider’s Wi‑Fi or home app (examples: Xfinity/xFi, Cox Panoramic WiFi, Spectrum, Frontier Secure, Verizon Home, Quantum Fiber).",
  "Find Security, Advanced Security, Threats, Security Threats, or Safe Browsing — wording varies by provider.",
  "Open the recent threat or blocked-site entry related to the page you tried to visit.",
  "Choose Allow Access, Allow, or Add to approved sites (labels differ by app).",
  "Close the app, wait a minute, then try SitGuru again. If it still fails, restart your browser or toggle Wi‑Fi off and on.",
  "Email support@sitguru.com with a screenshot of the block page and your provider name so we can help from there.",
];

export const findingGuruFaqs: HelpFaqItem[] = [
  {
    question: "How do I find the right Guru?",
    answer:
      "Search by service and location, review Guru profiles, services, service area, pricing, photos, care style, and any available reviews. Choose the Guru who feels like the best match for your pet’s routine, personality, and care needs.",
  },
  {
    question: "What should I add to my pet profile?",
    answer:
      "Add routines, feeding details, walking preferences, medication notes, temperament, health details you choose to share, emergency contacts, access instructions, photos, and anything a Guru should know before care begins.",
  },
  {
    question: "Where do I see live care updates?",
    answer:
      "When a Guru starts PawReport Live, open the booking and choose View Live PawReport (or /parent/walk/[bookingId]). You’ll see the live map plus " +
      AUTOMATED_WALK_REALITY,
  },
  {
    question: "Can I message my Guru?",
    answer:
      "Use SitGuru messaging when available so booking questions, care details, timing, access notes, and support context stay organized in one place.",
  },
];

export const guruOpsFaqs: HelpFaqItem[] = [
  {
    question: "What should a Guru do first?",
    answer:
      "Complete your profile, service area, ZIP/location details, services, pricing, onboarding packet, trust and safety steps when required, and Stripe payout setup. Then practice the phone walk publisher so Pet Parents receive automated push alerts and end-of-walk emails.",
  },
  {
    question: "How do Gurus manage pricing and availability?",
    answer:
      "Use My Calendar and pricing tools to manage service rates, daily custom prices, multi-pet settings, multi-day discounts, peak-time and holiday surge pricing, availability, and service rules.",
  },
  {
    question: "Where do Gurus start PawReports and walks?",
    answer:
      "Open the assigned booking’s high-accuracy phone dashboard at /guru/walk/[bookingId] (or Bookings & PawReports → Live Care). Start the walk, log potty/break events, and end the session — SitGuru sends instant push alerts and the responsive email report automatically. You no longer need to manually text or email the Pet Parent when the walk is done.",
  },
  {
    question: "Are Gurus employees of SitGuru?",
    answer:
      "Pet Gurus provide services as independent local providers through the SitGuru marketplace. More detailed onboarding, tax, and provider information is shared during approval and setup.",
  },
];

/** Pet Event Planners / Partner Managers — create & update SitGuru Partner Events. */
export const eventPlannerUpdateGuides: HelpStepBlock[] = [
  {
    title: "Update a SitGuru Partner Event",
    audience: "For Pet Event Planners & Managers",
    steps: [
      "Step 1: Sign in and open the Pet Event Manager (`/partners/dashboard/community/events`).",
      "Step 2: Find your event under Your Events — then tap Manage Event (or Edit in the ⋮ menu).",
      "Step 3: Update Basics — event name, short description, and hero image (autosaves as you type).",
      "Step 4: Update Date & Location — start date, start/end time, venue, and address.",
      "Step 5: Update Details — categories, free vs ticketed, pet-friendly flags, and full description.",
      "Step 6: Preview the SitGuru card, then Publish Event / submit for review if still a draft.",
      "Step 7: Use Share / Promotion Center for social posts, QR, and flyers — Cancel from the ⋮ menu if needed.",
    ],
    tips: [
      "Partner Events always keep top visual priority on Community, the homepage banner, and the event list.",
      "Published edits update Pet Parents quickly — double-check county/city so map search stays correct.",
      "Need a new listing? Create a draft from Pet Events, complete every required field, then Submit for review.",
      "Host hub: `/events/host` · Apply: `/partners/apply?intent=community_events`.",
    ],
  },
  {
    title: "Create a new Partner Event (first time)",
    audience: "For Pet Event Planners & Managers",
    steps: [
      "Step 1: Apply or sign in as a Partner if you do not have Partner access yet.",
      "Step 2: Go to `/partners/dashboard/community/events` and choose Create / New draft.",
      "Step 3: Fill Basics → Date & Time → Details in the editor (fields autosave).",
      "Step 4: Preview, then Submit for review.",
      "Step 5: SitGuru reviews the listing — once published it appears as a SitGuru Partner Event on `/community`.",
    ],
    tips: [
      "Use clear titles Pet Parents can scan on mobile (adoption day, meetup, festival, fundraiser).",
      "Upload a bright event photo — cards and shares look better with a strong image.",
    ],
  },
];

export const eventPlannerFaqs: HelpFaqItem[] = [
  {
    question: "Where do I edit an event after it is published?",
    answer:
      "Partner Dashboard → Pet Events → Edit on that event. Published Partner Events keep SitGuru Partner Event priority on the Pet Events map and lists.",
  },
  {
    question: "What is the difference between a Partner Event and a Pet Event?",
    answer:
      "SitGuru Partner Events are created and updated by Pet Event Planners/Managers in the Partner Dashboard. Pet Events (discoveries) fill the broader map — Partner listings always lead visually.",
  },
  {
    question: "Can Pet Parents RSVP on event cards?",
    answer:
      "Yes. On Partner Event cards, Attending? offers Yes, Maybe, and No with live counters so planners can gauge interest.",
  },
];
