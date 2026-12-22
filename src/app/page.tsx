'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Printer,
  Grid,
  ChefHat,
  QrCode,
  BarChart3,
  Zap,
  ChevronDown,
  ChevronUp,
  Menu,
  X,
  Check,
  MonitorDown,
  Download,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react';

export default function LandingPage() {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const initialPricingPlans = [
    {
      id: 'starter',
      name: 'Starter Cafe',
      badge: 'For small cafes',
      description: 'Everything essential to replace handwritten KOTs and run your counter.',
      monthlyPrice: 999,
      yearlyPrice: 799,
      highlight: false,
      features: [
        'Single Counter Fast POS Terminal (F2)',
        'Up to 10 Visual Floor Tables',
        'Standard Kitchen KDS Display',
        'Direct 80mm & 58mm Thermal Print',
        'GST Compliant Invoicing & CGST/SGST',
        'Daily Day-End Sales Reports',
        'Up to 2 Waiter Logins',
      ],
      ctaText: 'Start 7-day free trial',
      href: '/register?plan=starter',
    },
    {
      id: 'pro',
      name: 'Pro Cafe & Bistro',
      badge: 'Popular',
      description: 'Built for busy cafes with kitchen & barista routing, QR menus, and analytics.',
      monthlyPrice: 1999,
      yearlyPrice: 1599,
      highlight: true,
      features: [
        'Unlimited Cafe Tables & Custom Floor Sections',
        'Full Screen Kitchen KDS & Chime Sound Alerts',
        'Table QR Standee Generator for Digital Menus',
        'Up to 5 Waiters + Cashier, Kitchen & Manager Logins',
        'Live Orders Stream & Table Bill Settlement Dock',
        'Custom Cafe Logo Upload & Receipt Branding',
        'Thermal Print & Instant PDF Tax Invoice Share',
        'Real-time Sales, Hourly Peaks & GST Reports',
        'Customer Directory (CRM) & Loyalty Points',
      ],
      ctaText: 'Start Pro free trial',
      href: '/register?plan=pro',
    },
    {
      id: 'enterprise',
      name: 'Multi-Outlet Chain',
      badge: 'For growing brands',
      description: 'Multi-store control hub with centralized administration and dedicated support.',
      monthlyPrice: 3999,
      yearlyPrice: 3199,
      highlight: false,
      features: [
        'Up to 4 Outlet Logins & Branch Switcher',
        'Multi-Tenant Central Super Admin Hub',
        'Unlimited Cafe Tables & Counter Terminals',
        'Loyalty Points Program Included',
        'Custom Cafe Receipt Branding & Logo Printing',
        'Priority 24/7 Dedicated Support & Onboarding',
        'Advanced GST & Audit Exports',
      ],
      ctaText: 'Contact Enterprise',
      href: '/register?plan=enterprise',
    },
  ];

  const [pricingPlans, setPricingPlans] = useState(initialPricingPlans);
  const [freeTrialEnabled, setFreeTrialEnabled] = useState<boolean>(true);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [showDesktopModal, setShowDesktopModal] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [supportForm, setSupportForm] = useState({ name: '', cafeName: '', contact: '', message: '' });
  const [supportSubmitting, setSupportSubmitting] = useState(false);
  const [supportStatus, setSupportStatus] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [supportContact, setSupportContact] = useState({
    support_email: '4techsupport.222@gmail.com',
    support_phone: '+91 9824908176',
    support_hours: 'Mon – Sat, 9:00 AM – 8:00 PM IST',
    company_name: '4Tech',
    office_address: 'Office No. 222',
    maps_url: 'https://maps.app.goo.gl/uDPRntp5sjTWPwnVA',
  });

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSupportSubmitting(true);
    setSupportStatus(null);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(supportForm),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (!data.emailSent) {
          const targetEmail = (data.toEmail || supportContact.support_email || '4techsupport.222@gmail.com').trim();
          try {
            const fsRes = await fetch(`https://formsubmit.co/ajax/${targetEmail}`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify({
                _subject: `New CafeSync Contact Inquiry — ${supportForm.name}${supportForm.cafeName ? ` (${supportForm.cafeName})` : ''}`,
                _template: 'table',
                _captcha: 'false',
                Name: supportForm.name,
                'Cafe Name': supportForm.cafeName || 'Not provided',
                'Email / Phone': supportForm.contact,
                Message: supportForm.message,
              }),
            });
            const fsData = await fsRes.json().catch(() => null);
            if (!fsRes.ok || String(fsData?.success) === 'false') {
              console.warn('FormSubmit response:', fsRes.status, fsData);
              setSupportStatus({
                kind: 'error',
                text:
                  fsData?.message ||
                  `Your inquiry was saved, but email forwarding needs one-time activation on ${targetEmail}.`,
              });
              return;
            }
          } catch (fsErr) {
            console.warn('FormSubmit error:', fsErr);
            setSupportStatus({
              kind: 'error',
              text: `Your inquiry was saved, but email forwarding failed. Please email ${targetEmail} directly.`,
            });
            return;
          }
        }
        setSupportForm({ name: '', cafeName: '', contact: '', message: '' });
        setSupportStatus({
          kind: 'success',
          text: 'Thank you. Our team has received your message and will reach out shortly.',
        });
      } else {
        setSupportStatus({ kind: 'error', text: data.error || 'Failed to send message.' });
      }
    } catch {
      setSupportStatus({ kind: 'error', text: 'Network error. Please email 4techsupport.222@gmail.com.' });
    } finally {
      setSupportSubmitting(false);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const isPendingReset = (() => {
      try {
        return localStorage.getItem('cafesync_pending_reset') === '1';
      } catch {
        return false;
      }
    })();
    const isPasswordReset =
      hash.includes('type=magiclink') ||
      hash.includes('type=recovery') ||
      search.includes('type=magiclink') ||
      search.includes('type=recovery') ||
      isPendingReset;

    if (
      isPasswordReset &&
      (hash.includes('access_token=') || search.includes('code=') || search.includes('token_hash='))
    ) {
      window.location.replace(`/reset-password${search}${hash}`);
      return;
    }

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallDesktopPwa = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      setShowDesktopModal(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && !document.getElementById('razorpay-checkout-js')) {
      const script = document.createElement('script');
      script.id = 'razorpay-checkout-js';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      document.body.appendChild(script);
    }

    fetch('/api/platform-settings', { cache: 'no-store' })
      .then((res) => res.json())
      .then((d) => {
        if (typeof d?.freeTrialEnabled === 'boolean') {
          setFreeTrialEnabled(d.freeTrialEnabled);
        }
        if (d?.supportContact) {
          setSupportContact(d.supportContact);
        }
      })
      .catch(() => {});

    fetch('/api/pricing')
      .then((res) => res.json())
      .then((data) => {
        if (data.plans && Array.isArray(data.plans) && data.plans.length > 0) {
          const mapped = data.plans.map((p: any) => ({
            id: p.id,
            name: p.name,
            badge: p.badge || (p.is_popular ? 'Popular' : ''),
            description: p.description,
            monthlyPrice: Number(p.monthly_price) || 0,
            yearlyPrice: Number(p.yearly_price) || 0,
            highlight: Boolean(p.is_popular),
            features: Array.isArray(p.features) ? p.features : [],
            ctaText:
              p.id === 'enterprise'
                ? 'Contact Enterprise'
                : p.is_popular
                ? 'Start Pro free trial'
                : 'Start 7-day free trial',
            href: `/register?plan=${p.id}`,
          }));
          setPricingPlans(mapped);
        }
      })
      .catch((err) => console.error('Failed to load dynamic pricing plans:', err));
  }, []);

  const handleDirectRazorpay = async (planId: string) => {
    setPayingPlanId(planId);
    try {
      const res = await fetch('/api/razorpay/public-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, billingCycle }),
      });
      const orderData = await res.json();
      if (!res.ok) {
        alert(orderData.error || 'Could not start Razorpay payment.');
        setPayingPlanId(null);
        return;
      }

      const RazorpayCtor = (window as any).Razorpay;
      if (!RazorpayCtor) {
        alert('Razorpay Checkout is still loading. Please try again.');
        setPayingPlanId(null);
        return;
      }

      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'CafeSync',
        description: `${orderData.planName} (${billingCycle === 'yearly' ? 'Annual' : 'Monthly'})`,
        order_id: orderData.orderId,
        theme: { color: '#3F6212' },
        handler: function (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) {
          const qs = new URLSearchParams({
            plan: planId,
            cycle: billingCycle,
            rzp_order_id: response.razorpay_order_id,
            rzp_payment_id: response.razorpay_payment_id,
            rzp_signature: response.razorpay_signature,
          });
          window.location.href = `/register?${qs.toString()}`;
        },
        modal: {
          ondismiss: function () {
            setPayingPlanId(null);
          },
        },
      });
      rzp.open();
    } catch {
      alert('Failed to connect to Razorpay.');
      setPayingPlanId(null);
    }
  };

  const features = [
    {
      icon: Grid,
      title: 'Floor & Table Map',
      description:
        'See which tables are free, waiting on a KOT, or ready to settle. Group tables by indoor, outdoor, or patio sections.',
    },
    {
      icon: ChefHat,
      title: 'Kitchen & Barista Split',
      description:
        'One order routes beverages to the coffee bar and hot food to the kitchen display automatically.',
    },
    {
      icon: Zap,
      title: 'Fast Counter Billing',
      description:
        'Press F2 to search items, adjust quantities, and settle walk-in or dine-in bills in seconds.',
    },
    {
      icon: Printer,
      title: 'GST & Thermal Receipts',
      description:
        'Prints 80mm and 58mm thermal slips with FSSAI number, CGST/SGST splits, and downloadable PDF invoices.',
    },
    {
      icon: QrCode,
      title: 'Table QR Menus',
      description:
        'Print table-specific QR standees so guests can browse your live menu and place orders from their phones.',
    },
    {
      icon: BarChart3,
      title: 'Daily Sales & GST Reports',
      description:
        'Track cash vs UPI totals, top-selling items, staff shifts, and day-end tax summaries without spreadsheets.',
    },
  ];

  const faqs = [
    {
      question: 'Do I need special POS hardware to use CafeSync?',
      answer:
        'No. CafeSync runs in any browser on your laptop, desktop, iPad, or Android tablet, and works with standard 80mm or 58mm USB, Bluetooth, and network thermal printers.',
    },
    {
      question: 'How does Dual Station (Kitchen KDS + Barista Bar) work?',
      answer:
        'When an order includes both food and drinks, food items appear on the Kitchen display while beverages route to the Barista counter automatically.',
    },
    {
      question: 'Does it support Indian GST billing?',
      answer:
        'Yes. Invoices include sequential numbers (e.g., INV-1001), configurable CGST/SGST rates (including 0% when exempt), your GSTIN, and your FSSAI license number.',
    },
    {
      question: 'Can customers order from their phones at the table?',
      answer:
        'Yes. Each table gets a signed QR code you can print from Table Management. Guests scan it to view your menu and send orders straight to your counter.',
    },
    {
      question: 'What happens when the 7-day free trial ends?',
      answer:
        'No card is required to start, and you are never billed automatically. New POS billing pauses until you choose a plan, while your menu and order history stay saved.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#1A2E05] selection:bg-[#3F6212] selection:text-white">
      {/* TOP NAVIGATION */}
      <nav className="sticky top-0 z-50 bg-[#F7F8F5]/95 backdrop-blur-sm border-b border-[#E3E7DF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-[#F1F4EC] border border-[#E3E7DF] overflow-hidden flex items-center justify-center shrink-0">
                <img src="/logo.png" alt="CafeSync" className="h-full w-full object-cover" />
              </div>
              <span className="font-[family-name:var(--font-serif-cafe)] font-bold text-xl tracking-tight text-[#1A2E05]">
                Cafe<span className="text-[#3F6212]">Sync</span>
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-7 text-sm font-medium text-[#656D5E]">
              <a href="#features" className="hover:text-[#1A2E05] transition-colors">Features</a>
              <a href="#dual-station" className="hover:text-[#1A2E05] transition-colors">Workflow</a>
              <a href="#pricing" className="hover:text-[#1A2E05] transition-colors">Pricing</a>
              <a href="#faq" className="hover:text-[#1A2E05] transition-colors">FAQ</a>
              <a href="#contact" className="hover:text-[#1A2E05] transition-colors">Contact</a>
            </div>

            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowDesktopModal(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#656D5E] hover:text-[#1A2E05] hover:bg-[#ECEFE7] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <MonitorDown className="w-3.5 h-3.5" />
                <span>Desktop App</span>
              </button>
              <Link
                href="/login"
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-[#1A2E05] hover:bg-[#ECEFE7] transition-colors"
              >
                Sign in
              </Link>
              <Link
                href={freeTrialEnabled ? '/register' : '#pricing'}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#3F6212] hover:bg-[#365314] text-white transition-colors"
              >
                {freeTrialEnabled ? 'Start free trial' : 'Get started'}
              </Link>
            </div>

            <div className="md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-lg text-[#1A2E05] hover:bg-[#ECEFE7]"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[#E3E7DF] bg-white px-4 pt-2 pb-5 space-y-2">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-[#1A2E05]">
              Features
            </a>
            <a href="#dual-station" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-[#1A2E05]">
              Workflow
            </a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-[#1A2E05]">
              Pricing
            </a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-[#1A2E05]">
              FAQ
            </a>
            <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="block py-2 text-sm font-medium text-[#1A2E05]">
              Contact
            </a>
            <div className="pt-3 border-t border-[#E3E7DF] flex flex-col gap-2">
              <Link
                href="/login"
                className="w-full text-center py-2.5 rounded-lg text-xs font-semibold border border-[#E3E7DF] text-[#1A2E05]"
              >
                Sign in
              </Link>
              <Link
                href={freeTrialEnabled ? '/register' : '#pricing'}
                className="w-full text-center py-2.5 rounded-lg text-xs font-semibold bg-[#3F6212] text-white"
              >
                {freeTrialEnabled ? 'Start free trial' : 'Get started'}
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* HERO SECTION */}
      <section className="pt-10 pb-16 lg:pt-16 lg:pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h1 className="font-[family-name:var(--font-serif-cafe)] text-3xl sm:text-5xl font-semibold text-[#1A2E05] tracking-tight leading-[1.15]">
                Simple POS &amp; kitchen billing built for everyday cafes.
              </h1>
              <p className="text-base sm:text-lg text-[#656D5E] leading-relaxed">
                Manage floor tables, split orders between your coffee bar and kitchen, and print GST receipts from any laptop or tablet.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href={freeTrialEnabled ? '/register' : '#pricing'}
                  className="px-6 py-3 rounded-lg bg-[#3F6212] hover:bg-[#365314] text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <span>{freeTrialEnabled ? 'Start 7-day free trial' : 'View plans'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#pricing"
                  className="px-6 py-3 rounded-lg bg-white hover:bg-[#F1F4EC] border border-[#D4DCD0] text-[#1A2E05] font-semibold text-sm transition-colors text-center"
                >
                  See pricing
                </a>
              </div>

              <p className="text-xs text-[#656D5E] pt-1">
                7-day free trial · No credit card required · 80mm &amp; 58mm thermal printers
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl overflow-hidden border border-[#E3E7DF] bg-white">
                <img
                  src="/images/cafe-hero.jpg"
                  alt="Warm specialty coffee counter with latte art"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-16 lg:py-20 bg-white border-y border-[#E3E7DF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#3F6212]">Features</p>
            <h2 className="font-[family-name:var(--font-serif-cafe)] text-2xl sm:text-3xl font-semibold text-[#1A2E05] tracking-tight">
              Everything needed at the counter and in the kitchen
            </h2>
            <p className="text-sm sm:text-base text-[#656D5E]">
              Replace handwritten slips and cluttered spreadsheets with one straightforward system.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="p-6 rounded-xl bg-[#F7F8F5] border border-[#E3E7DF] space-y-2.5"
                >
                  <div className="w-9 h-9 rounded-lg bg-white border border-[#E3E7DF] text-[#3F6212] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="font-semibold text-base text-[#1A2E05]">{feat.title}</h3>
                  <p className="text-sm text-[#656D5E] leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* DUAL STATION WORKFLOW */}
      <section id="dual-station" className="py-16 lg:py-20 bg-[#F7F8F5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#3F6212]">Workflow</p>
            <h2 className="font-[family-name:var(--font-serif-cafe)] text-2xl sm:text-3xl font-semibold text-[#1A2E05] tracking-tight">
              How orders move from counter to kitchen
            </h2>
            <p className="text-sm sm:text-base text-[#656D5E]">
              Food and beverages split automatically so your barista and chef never miss a ticket.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl overflow-hidden border border-[#E3E7DF] bg-white">
              <img
                src="/images/coffee-art.jpg"
                alt="Barista pouring latte art at the espresso bar"
                className="w-full aspect-[16/10] object-cover"
              />
              <div className="p-5">
                <h3 className="font-semibold text-sm text-[#1A2E05]">Dedicated espresso bar tickets</h3>
                <p className="text-xs text-[#656D5E] mt-1 leading-relaxed">
                  Coffees and cold drinks go straight to your barista without cluttering the kitchen screen.
                </p>
              </div>
            </div>
            <div className="rounded-xl overflow-hidden border border-[#E3E7DF] bg-white">
              <img
                src="/images/cafe-table.jpg"
                alt="Cafe table with coffee cups and pastry"
                className="w-full aspect-[16/10] object-cover"
              />
              <div className="p-5">
                <h3 className="font-semibold text-sm text-[#1A2E05]">Calm table service &amp; QR ordering</h3>
                <p className="text-xs text-[#656D5E] mt-1 leading-relaxed">
                  Waiters punch orders tableside or guests scan table QR codes while bills stay synced at the counter.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-xl border border-[#E3E7DF] space-y-2.5">
              <span className="text-xs font-mono font-semibold text-[#3F6212]">01</span>
              <h3 className="font-semibold text-base text-[#1A2E05]">Take the order</h3>
              <p className="text-sm text-[#656D5E] leading-relaxed">
                Waiter or cashier picks Table 4 and adds 2x Cappuccino and 1x Grilled Panini in one tap.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-[#E3E7DF] space-y-2.5">
              <span className="text-xs font-mono font-semibold text-[#3F6212]">02</span>
              <h3 className="font-semibold text-base text-[#1A2E05]">Bar gets the drinks</h3>
              <p className="text-sm text-[#656D5E] leading-relaxed">
                The espresso bar screen or ticket printer receives only the 2x Cappuccino with table number and notes.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-[#E3E7DF] space-y-2.5">
              <span className="text-xs font-mono font-semibold text-[#3F6212]">03</span>
              <h3 className="font-semibold text-base text-[#1A2E05]">Kitchen gets the food</h3>
              <p className="text-sm text-[#656D5E] leading-relaxed">
                At the same time, the kitchen display receives the 1x Grilled Panini with its prep timer.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="py-16 lg:py-20 bg-white border-t border-[#E3E7DF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#3F6212]">Pricing</p>
              <h2 className="font-[family-name:var(--font-serif-cafe)] text-2xl sm:text-3xl font-semibold text-[#1A2E05] tracking-tight">
                Clear plans with no per-order fees
              </h2>
              <p className="text-sm sm:text-base text-[#656D5E]">
                No hardware lock-in and no hidden transaction cuts.
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-lg bg-[#F7F8F5] border border-[#E3E7DF] self-start">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-[#1A2E05] shadow-2xs border border-[#E3E7DF]'
                    : 'text-[#656D5E] hover:text-[#1A2E05]'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  billingCycle === 'yearly'
                    ? 'bg-[#3F6212] text-white'
                    : 'text-[#656D5E] hover:text-[#1A2E05]'
                }`}
              >
                Yearly (Save 20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {pricingPlans.map((plan) => {
              const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
              const discountPct =
                plan.monthlyPrice > 0 && plan.yearlyPrice < plan.monthlyPrice
                  ? Math.round(((plan.monthlyPrice - plan.yearlyPrice) / plan.monthlyPrice) * 100)
                  : 0;

              return (
                <div
                  key={plan.name}
                  className={`rounded-xl p-6 sm:p-7 flex flex-col justify-between ${
                    plan.highlight
                      ? 'bg-white border-2 border-[#3F6212]'
                      : 'bg-[#F7F8F5] border border-[#E3E7DF]'
                  }`}
                >
                  <div className="space-y-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h3 className="font-bold text-lg text-[#1A2E05]">{plan.name}</h3>
                        {plan.badge && (
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              plan.highlight
                                ? 'bg-[#ECFCCB] text-[#3F6212]'
                                : 'text-[#656D5E]'
                            }`}
                          >
                            {plan.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#656D5E] leading-relaxed">{plan.description}</p>
                    </div>

                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-[#1A2E05]">₹{price}</span>
                        {billingCycle === 'yearly' && discountPct > 0 && (
                          <span className="text-sm text-zinc-400 line-through">₹{plan.monthlyPrice}</span>
                        )}
                        <span className="text-xs text-[#656D5E]">/ month</span>
                      </div>
                      {billingCycle === 'yearly' && (
                        <p className="text-[11px] text-[#3F6212] font-medium mt-1">
                          Billed ₹{(price * 12).toLocaleString('en-IN')} / year
                          {discountPct > 0 ? ` · Save ${discountPct}%` : ''}
                        </p>
                      )}
                    </div>

                    <div className="border-t border-[#E3E7DF] pt-5 space-y-2.5">
                      {plan.features.map((feat) => (
                        <div key={feat} className="flex items-start gap-2.5 text-xs text-[#1A2E05]">
                          <Check className="w-4 h-4 text-[#3F6212] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-7">
                    {freeTrialEnabled ? (
                      <Link
                        href={plan.href}
                        className={`w-full py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-2 transition-colors ${
                          plan.highlight
                            ? 'bg-[#3F6212] hover:bg-[#365314] text-white'
                            : 'bg-white hover:bg-[#F1F4EC] border border-[#D4DCD0] text-[#1A2E05]'
                        }`}
                      >
                        <span>{plan.ctaText}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDirectRazorpay(plan.id)}
                        disabled={payingPlanId !== null}
                        className={`w-full py-2.5 rounded-lg font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          plan.highlight
                            ? 'bg-[#3F6212] hover:bg-[#365314] text-white'
                            : 'bg-[#1A2E05] hover:bg-black text-white'
                        }`}
                      >
                        <span>
                          {payingPlanId === plan.id
                            ? 'Opening Razorpay...'
                            : `Pay ₹${(billingCycle === 'yearly' ? price * 12 : price).toLocaleString('en-IN')} & Register`}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-semibold text-[#1A2E05]">No auto-charge after trial</p>
              <p className="text-xs text-[#656D5E] mt-1 leading-relaxed">
                No card is needed to start. You are never charged automatically when 7 days end.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#1A2E05]">Your data stays intact</p>
              <p className="text-xs text-[#656D5E] mt-1 leading-relaxed">
                Menu items, tables, GST invoices, and customer records stay saved in your account.
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#1A2E05]">Upgrade whenever ready</p>
              <p className="text-xs text-[#656D5E] mt-1 leading-relaxed">
                POS billing simply pauses until you pick a plan via Razorpay.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 lg:py-20 bg-[#F7F8F5] border-t border-[#E3E7DF]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#3F6212]">FAQ</p>
            <h2 className="font-[family-name:var(--font-serif-cafe)] text-2xl sm:text-3xl font-semibold text-[#1A2E05]">Common questions</h2>
          </div>

          <div className="divide-y divide-[#E3E7DF] border-y border-[#E3E7DF] bg-white rounded-xl overflow-hidden border-x">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={faq.question}>
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm text-[#1A2E05] hover:bg-[#F7F8F5] transition-colors cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#3F6212] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#656D5E] shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[#656D5E] leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="py-16 lg:py-20 bg-white border-t border-[#E3E7DF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 items-start">
            <div className="lg:col-span-2 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#3F6212]">Contact</p>
                <h2 className="font-[family-name:var(--font-serif-cafe)] text-2xl sm:text-3xl font-semibold text-[#1A2E05]">Talk to our team</h2>
                <p className="text-sm text-[#656D5E]">
                  Questions about printer setup, GST invoicing, or multi-branch accounts? Reach out directly.
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#3F6212] shrink-0 mt-1" />
                  <div>
                    <a
                      href={`mailto:${supportContact.support_email}`}
                      className="font-semibold text-[#1A2E05] hover:text-[#3F6212]"
                    >
                      {supportContact.support_email}
                    </a>
                    <p className="text-xs text-[#656D5E]">Replies within 2–4 business hours</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#3F6212] shrink-0 mt-1" />
                  <div>
                    <a
                      href={`tel:${supportContact.support_phone.replace(/\s+/g, '')}`}
                      className="font-semibold text-[#1A2E05] hover:text-[#3F6212]"
                    >
                      {supportContact.support_phone}
                    </a>
                    <p className="text-xs text-[#656D5E]">{supportContact.support_hours}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#3F6212] shrink-0 mt-1" />
                  <div>
                    <a
                      href={(supportContact as any).maps_url || 'https://maps.app.goo.gl/uDPRntp5sjTWPwnVA'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#1A2E05] hover:text-[#3F6212] transition-colors"
                    >
                      {supportContact.company_name}
                    </a>
                    <p className="text-xs text-[#656D5E] leading-relaxed">{supportContact.office_address}</p>
                    <a
                      href={(supportContact as any).maps_url || 'https://maps.app.goo.gl/uDPRntp5sjTWPwnVA'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium text-[#3F6212] hover:underline inline-block mt-0.5"
                    >
                      Open in Google Maps →
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-3 rounded-xl border border-[#E3E7DF] bg-[#F7F8F5] p-6 sm:p-7">
              <h3 className="text-base font-semibold text-[#1A2E05] mb-4">Send a message</h3>

              {supportStatus && (
                <div
                  className={`mb-4 p-3 rounded-lg text-xs font-medium border ${
                    supportStatus.kind === 'success'
                      ? 'bg-[#ECFCCB] text-[#1A2E05] border-[#BEF264]'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {supportStatus.text}
                </div>
              )}

              <form onSubmit={handleSupportSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#1A2E05] mb-1">Your name *</label>
                    <input
                      type="text"
                      required
                      value={supportForm.name}
                      onChange={(e) => setSupportForm({ ...supportForm, name: e.target.value })}
                      placeholder="Your name"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DCD0] bg-white focus:outline-none focus:ring-2 focus:ring-[#3F6212]/25 focus:border-[#3F6212]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#1A2E05] mb-1">Cafe name</label>
                    <input
                      type="text"
                      value={supportForm.cafeName}
                      onChange={(e) => setSupportForm({ ...supportForm, cafeName: e.target.value })}
                      placeholder="Your cafe name"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DCD0] bg-white focus:outline-none focus:ring-2 focus:ring-[#3F6212]/25 focus:border-[#3F6212]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1A2E05] mb-1">Email or phone *</label>
                  <input
                    type="text"
                    required
                    value={supportForm.contact}
                    onChange={(e) => setSupportForm({ ...supportForm, contact: e.target.value })}
                    placeholder="owner@yourcafe.com or +91 98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DCD0] bg-white focus:outline-none focus:ring-2 focus:ring-[#3F6212]/25 focus:border-[#3F6212]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1A2E05] mb-1">Message *</label>
                  <textarea
                    rows={3}
                    required
                    value={supportForm.message}
                    onChange={(e) => setSupportForm({ ...supportForm, message: e.target.value })}
                    placeholder="Tell us about your cafe setup or question..."
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#D4DCD0] bg-white focus:outline-none focus:ring-2 focus:ring-[#3F6212]/25 focus:border-[#3F6212] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={supportSubmitting}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#3F6212] hover:bg-[#365314] disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {supportSubmitting ? 'Sending...' : 'Send message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM CTA */}
      <section className="py-14 bg-[#1A2E05] text-[#F7F8F5]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
          <h2 className="font-[family-name:var(--font-serif-cafe)] text-2xl sm:text-3xl font-semibold tracking-tight">
            Ready to set up your cafe on CafeSync?
          </h2>
          <p className="text-sm sm:text-base text-[#D4DCD0] max-w-xl mx-auto">
            Create your cafe account in two minutes and test every feature free for 7 days.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <Link
              href={freeTrialEnabled ? '/register' : '#pricing'}
              className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#ECFCCB] text-[#1A2E05] hover:bg-white font-semibold text-sm transition-colors"
            >
              {freeTrialEnabled ? 'Start 7-day free trial' : 'Choose a plan'}
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto px-6 py-2.5 rounded-lg border border-white/25 text-white hover:bg-white/10 font-semibold text-sm transition-colors"
            >
              Staff sign in
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#122004] text-[#9CA394] py-10 text-xs border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-6 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded-full bg-[#F1F4EC] overflow-hidden flex items-center justify-center shrink-0">
                <img src="/logo.png" alt="CafeSync" className="h-full w-full object-cover" />
              </div>
              <span className="font-semibold text-sm text-white">CafeSync</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#dual-station" className="hover:text-white transition-colors">Workflow</a>
              <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
              <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
              <a href="#contact" className="hover:text-white transition-colors">Contact</a>
              <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy</Link>
              <Link href="/terms" className="hover:text-white transition-colors">Terms</Link>
              <Link href="/login" className="hover:text-white transition-colors">Login</Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
            <p>© {new Date().getFullYear()} CafeSync Hospitality Technologies.</p>
            <p>GST &amp; FSSAI Ready · 80mm / 58mm Thermal Print</p>
          </div>
        </div>
      </footer>

      {/* Desktop App Modal */}
      {showDesktopModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-lg max-w-md w-full p-6 space-y-4 border border-[#E3E7DF] relative">
            <button
              type="button"
              onClick={() => setShowDesktopModal(false)}
              className="absolute top-4 right-4 text-[#656D5E] hover:text-[#1A2E05] p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <img src="/icon.png" alt="CafeSync" className="h-10 w-10 rounded-full border border-[#E3E7DF]" />
              <div>
                <h3 className="text-base font-bold text-[#1A2E05]">CafeSync Desktop App</h3>
                <p className="text-xs text-[#656D5E]">Install as a standalone window on Windows or Mac</p>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#F7F8F5] border border-[#E3E7DF] space-y-3">
              <p className="text-xs text-[#656D5E] leading-relaxed">
                {deferredPrompt
                  ? 'Click below to install CafeSync directly to your Desktop and Start Menu.'
                  : 'Click the Install icon in the right side of your Chrome or Edge address bar to install CafeSync as a desktop app.'}
              </p>
              {deferredPrompt && (
                <button
                  type="button"
                  onClick={handleInstallDesktopPwa}
                  className="w-full py-2.5 rounded-lg bg-[#3F6212] hover:bg-[#365314] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Install Desktop App
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
