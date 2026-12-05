import React from 'react';
import Link from 'next/link';
import { ArrowLeft, FileText } from 'lucide-react';
import { getPlatformContactInfo } from '../admin/actions';

export const dynamic = 'force-dynamic';

export default async function TermsOfServicePage() {
  const contact = await getPlatformContactInfo();

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#1A2E05]">
      <header className="border-b border-[#E3E7DF] bg-[#F7F8F5]/90 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-zinc-700 hover:text-[#3F6212] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <span className="text-xs font-extrabold text-[#1A2E05]">
            Cafe<span className="text-[#3F6212]">Sync</span> Legal
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-3 border-b border-[#E3E7DF]/70 pb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#ECFCCB] text-[#1A2E05] text-xs font-bold">
            <FileText className="w-3.5 h-3.5" />
            <span>Terms of Service</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-[#1A2E05]">Terms of Service</h1>
          <p className="text-xs text-[#656D5E]">
            Last updated: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
          </p>
        </div>

        <div className="space-y-6 text-sm text-zinc-700 leading-relaxed bg-white rounded-3xl border border-[#E3E7DF] p-6 sm:p-8 shadow-xs">
          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">1. Acceptance of Terms</h2>
            <p>
              By creating an account or using the CafeSync platform operated by <strong>{contact.company_name}</strong>,
              you agree to be bound by these Terms of Service and our{' '}
              <Link href="/privacy-policy" className="text-[#3F6212] font-bold underline">
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">2. 14-Day Free Trial &amp; Post-Trial Behavior</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                New cafe accounts receive a 14-day free trial with full access to POS, KDS, QR menus, and reporting—no
                credit card is required upfront.
              </li>
              <li>
                <strong>No automatic charges:</strong> When the 14-day trial ends, you are never charged automatically.
              </li>
              <li>
                <strong>Account pause &amp; data safety:</strong> At the end of the trial, your account transitions to a
                paused state for new POS billing until you choose and pay for a plan (Starter, Pro, or Enterprise) from
                the Subscription page. All your menu items, tables, and historical records remain safely stored.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">3. Subscriptions, Billing &amp; Cancellation</h2>
            <p>
              Paid subscriptions are billed monthly or annually in Indian Rupees (INR) through Razorpay. You may upgrade,
              switch billing cycles, or cancel renewal at any time from your dashboard. Plan limits (such as max tables,
              staff logins, or outlets) apply according to your active tier.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">4. Acceptable Use &amp; Cafe Compliance</h2>
            <p>
              You are responsible for maintaining accurate GSTIN, FSSAI, and tax rate configurations for your cafe
              invoices, as well as safeguarding your staff login credentials. Misuse, unauthorized access attempts, or
              automated abuse of the platform may result in account suspension.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">5. Service Availability &amp; Liability</h2>
            <p>
              We strive for continuous cloud uptime and reliable thermal/PDF billing. However, {contact.company_name}{' '}
              is not liable for indirect business losses arising from local internet outages, third-party hardware
              failures, or incorrect tax settings entered by the tenant.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">6. Contact &amp; Support</h2>
            <p>
              For billing disputes, refunds, or legal notices, reach out to{' '}
              <a href={`mailto:${contact.support_email}`} className="text-[#3F6212] font-bold underline">
                {contact.support_email}
              </a>{' '}
              or <strong>{contact.support_phone}</strong> ({contact.office_address}).
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
