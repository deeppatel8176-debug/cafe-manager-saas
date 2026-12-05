import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { getPlatformContactInfo } from '../admin/actions';

export const dynamic = 'force-dynamic';

export default async function PrivacyPolicyPage() {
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
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Privacy Policy</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-[#1A2E05]">Privacy Policy</h1>
          <p className="text-xs text-[#656D5E]">
            Last updated: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
          </p>
        </div>

        <div className="space-y-6 text-sm text-zinc-700 leading-relaxed bg-white rounded-3xl border border-[#E3E7DF] p-6 sm:p-8 shadow-xs">
          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">1. Information We Collect</h2>
            <p>
              When you register for {contact.company_name} (&ldquo;CafeSync&rdquo;), we collect the business and
              account information you provide, such as your name, cafe name, email address, phone number, GSTIN/FSSAI
              details, menu items, table setup, and order/invoice records necessary to operate your POS and cloud
              dashboard.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">2. How We Use Your Data</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>To provision and maintain your isolated multi-tenant cafe workspace, POS, and KDS displays.</li>
              <li>To generate GST-compliant customer invoices, daily sales reports, and QR menu links.</li>
              <li>To manage your 14-day free trial, active subscription, and Razorpay billing history.</li>
              <li>To respond to your support requests and send important platform announcements.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">3. Payment Processing (Razorpay)</h2>
            <p>
              Subscription payments are processed securely via Razorpay. We do <strong>not</strong> store your full
              credit/debit card numbers, CVV, or UPI PINs on our servers. We only retain Razorpay order IDs, payment
              IDs, and billing status for invoicing and subscription management.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">4. Cookies &amp; Authentication</h2>
            <p>
              We use secure, HTTP-only session cookies solely to keep you signed in and protect your account. We do not
              sell, rent, or trade your cafe data or customer directory to third-party advertisers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">5. Data Retention &amp; Security</h2>
            <p>
              Your cafe records are stored in encrypted cloud PostgreSQL databases with tenant-level isolation. If your
              14-day trial expires or you pause your subscription, your data remains safely preserved so you can resume
              anytime, or you may request permanent deletion by contacting us.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-[#1A2E05]">6. Contact Us</h2>
            <p>
              If you have any questions about this Privacy Policy or wish to request data export/deletion, contact{' '}
              <strong>{contact.company_name}</strong> at{' '}
              <a href={`mailto:${contact.support_email}`} className="text-[#3F6212] font-bold underline">
                {contact.support_email}
              </a>{' '}
              or call <strong>{contact.support_phone}</strong> ({contact.office_address}).
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
