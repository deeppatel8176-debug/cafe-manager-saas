'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Coffee,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Zap,
  Printer,
  Grid,
  ChefHat,
  QrCode,
  BarChart3,
  Receipt,
  Users,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Layers,
  Clock,
  Menu,
  X,
  CreditCard,
  Building2,
  Check,
  MonitorDown,
  Download,
  Mail,
  Phone,
  MapPin,
  Send,
  Headphones,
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
      badge: 'Best for Small Cafes',
      description: 'Everything essential to replace handwritten KOTs and run your counter smoothly.',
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
        'Single Staff User Account',
      ],
      ctaText: 'Start 14-Day Free Trial',
      href: '/register?plan=starter',
    },
    {
      id: 'pro',
      name: 'Pro Cafe & Bistro',
      badge: 'Most Popular',
      description: 'Supercharge busy cafes with dual kitchen & barista routing, QR dining, and analytics.',
      monthlyPrice: 1999,
      yearlyPrice: 1599,
      highlight: true,
      features: [
        'Unlimited Cafe Tables & Custom Floor Sections',
        'Full Screen Kitchen KDS & Chime Sound Alerts',
        'Table QR Standee Generator for Digital Menus',
        'Fast Multi-User Shift Switching (Cashier / Chef / Manager)',
        'Live Orders Stream & Table Bill Settlement Dock',
        'Thermal Print & Instant PDF Tax Invoice Share',
        'Real-time Sales, Hourly Peaks & GST Reports',
        'Customer Directory (CRM) & Order History',
      ],
      ctaText: 'Start Pro Free Trial',
      href: '/register?plan=pro',
    },
    {
      id: 'enterprise',
      name: 'Multi-Outlet Chain',
      badge: 'For Fast-Growing Brands',
      description: 'Multi-store control hub with centralized administration, custom branding & dedicated SLA.',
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
    support_email: 'support@cafemanager.io',
    support_phone: '+91 98765 43210',
    support_hours: 'Mon – Sat, 9:00 AM – 8:00 PM IST (24/7 SLA for Enterprise).',
    company_name: 'Cafe OS Hospitality Technologies',
    office_address: 'SG Highway, Bodakdev, Ahmedabad, Gujarat 380054, India',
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
        setSupportForm({ name: '', cafeName: '', contact: '', message: '' });
        setSupportStatus({
          kind: 'success',
          text: 'Thank you! Our support team has received your message and will reach out shortly.',
        });
      } else {
        setSupportStatus({ kind: 'error', text: data.error || 'Failed to send message.' });
      }
    } catch {
      setSupportStatus({ kind: 'error', text: 'Network error. Please email support@cafemanager.io.' });
    } finally {
      setSupportSubmitting(false);
    }
  };

  // Register Service Worker & listen for Desktop PWA install prompt
  useEffect(() => {
    if (typeof window === 'undefined') return;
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

  // Load Razorpay Checkout JS + platform trial setting + dynamic pricing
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
            badge: p.badge || (p.is_popular ? 'Most Popular' : ''),
            description: p.description,
            monthlyPrice: Number(p.monthly_price) || 0,
            yearlyPrice: Number(p.yearly_price) || 0,
            highlight: Boolean(p.is_popular),
            features: Array.isArray(p.features) ? p.features : [],
            ctaText:
              p.id === 'enterprise'
                ? 'Contact Enterprise'
                : p.is_popular
                ? 'Start Pro Free Trial'
                : 'Start 14-Day Free Trial',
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
        name: 'Cafe OS SaaS',
        description: `${orderData.planName} (${billingCycle === 'yearly' ? 'Annual' : 'Monthly'})`,
        order_id: orderData.orderId,
        theme: { color: '#7A242B' },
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

  const faqs = [
    {
      question: 'Do I need special hardware or expensive POS machines to use this?',
      answer:
        'No! Cafe OS is 100% cloud-based. You can run it on any existing laptop, desktop PC, Mac, iPad, or Android tablet through a standard web browser. It natively pairs with standard 80mm or 58mm USB, Bluetooth, and Network thermal receipt printers.',
    },
    {
      question: 'How does the Dual Station (Kitchen KDS + Barista Bar) work?',
      answer:
        'When your cashier punches an order with both food (e.g. sandwiches, pasta) and beverages (e.g. cappuccino, cold brew), our engine intelligently splits the order: the chef sees only kitchen tickets on the kitchen screen, and the barista sees beverage tickets at the coffee bar. No manual re-printing or confusion!',
    },
    {
      question: 'Is it compliant with Indian GST laws?',
      answer:
        'Yes. It generates official GST-compliant tax invoices with unique sequential invoice numbers (e.g., INV-1001), 5%/12%/18% GST splits, CGST and SGST breakdowns, your cafe GSTIN and FSSAI number, and customer GST details when required.',
    },
    {
      question: 'Can my customers order or view the menu from their phones?',
      answer:
        'Yes! With one click in Table Management, you can print high-resolution branded QR standees for each table. Customers scan the QR code to view your live cafe menu directly on their smartphones.',
    },
    {
      question: 'Can I test it before paying? What happens after the 14-day trial?',
      answer:
        'Absolutely. Every cafe gets a 14-day full-access free trial with no credit card required upfront. When the 14 days end, you are never charged automatically—your account simply pauses new POS billing while keeping all your menu items, tables, and history safely stored until you choose a paid plan.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-zinc-900 selection:bg-amber-500 selection:text-white">
      {/* =========================================================================
          TOP NAVIGATION BAR
      ========================================================================= */}
      <nav className="sticky top-0 z-50 bg-[#FDFBF7]/90 backdrop-blur-md border-b border-amber-200/60 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Brand Logo & Name */}
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-[#f6ecd9] border border-amber-200/80 overflow-hidden shadow-sm flex items-center justify-center shrink-0">
                <img
                  src="/logo.png"
                  alt="Cafe OS Logo"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-tight text-zinc-950 flex items-center gap-1.5">
                  Cafe <span className="text-amber-700">OS</span>
                </span>
                <span className="text-[10px] font-mono tracking-widest text-zinc-400 uppercase block -mt-1">
                  Cloud SaaS POS Suite
                </span>
              </div>
            </div>

            {/* Desktop Navigation Links */}
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm font-semibold text-zinc-600 hover:text-amber-800 transition-colors">
                Features
              </a>
              <a href="#preview" className="text-sm font-semibold text-zinc-600 hover:text-amber-800 transition-colors">
                Live POS
              </a>
              <a href="#dual-station" className="text-sm font-semibold text-zinc-600 hover:text-amber-800 transition-colors">
                KDS & Bar
              </a>
              <a href="#pricing" className="text-sm font-semibold text-zinc-600 hover:text-amber-800 transition-colors">
                Pricing
              </a>
              <a href="#faq" className="text-sm font-semibold text-zinc-600 hover:text-amber-800 transition-colors">
                FAQ
              </a>
              <a href="#contact" className="text-sm font-semibold text-zinc-600 hover:text-amber-800 transition-colors">
                Contact
              </a>
            </div>

            {/* CTA Buttons */}
            <div className="hidden md:flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowDesktopModal(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <MonitorDown className="w-3.5 h-3.5 text-amber-700" />
                <span>Desktop App</span>
              </button>
              <Link
                href="/login"
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href={freeTrialEnabled ? '/register' : '#pricing'}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#7A242B] hover:bg-[#631D23] text-white shadow-md shadow-amber-900/20 transition-all transform hover:-translate-y-0.5 flex items-center gap-2"
              >
                <span>{freeTrialEnabled ? 'Start Free Trial' : 'Get Started'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden flex items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-zinc-700 hover:bg-zinc-100"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-amber-200 bg-white/95 px-4 pt-3 pb-6 space-y-3 shadow-lg">
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-semibold text-zinc-700"
            >
              Features
            </a>
            <a
              href="#preview"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-semibold text-zinc-700"
            >
              Live POS
            </a>
            <a
              href="#dual-station"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-semibold text-zinc-700"
            >
              KDS & Bar
            </a>
            <a
              href="#pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-semibold text-zinc-700"
            >
              Pricing
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-sm font-semibold text-zinc-700"
            >
              FAQ
            </a>
            <div className="pt-3 border-t border-zinc-100 flex flex-col gap-2">
              <Link
                href="/login"
                className="w-full text-center py-2.5 rounded-xl text-xs font-bold border border-zinc-200 text-zinc-800"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="w-full text-center py-2.5 rounded-xl text-xs font-bold bg-[#7A242B] text-white shadow-sm"
              >
                Start Free Trial
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* =========================================================================
          HERO SECTION
      ========================================================================= */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        {/* Soft Background Accents */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-gradient-to-tr from-amber-200/40 via-orange-100/30 to-rose-100/30 blur-3xl -z-10 rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
          {/* Eyebrow Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100/80 border border-amber-300 text-amber-900 text-xs font-semibold shadow-xs animate-in fade-in duration-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-700" />
            <span>Next-Gen Cloud Cafe POS & Table Management</span>
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-zinc-950 tracking-tight max-w-4xl mx-auto leading-[1.12]">
            Run Your Cafe at <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#7A242B] via-amber-700 to-orange-600">Lightning Speed.</span>
            <br />
            From Orders to KDS & GST Bills.
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg text-zinc-600 max-w-2xl mx-auto leading-relaxed">
            Designed specifically for modern cafes, coffee houses, and bakeries. Real-time visual floor plans, instant table billing, dual kitchen & barista KOTs, and automated GST-compliant invoicing.
          </p>

          {/* CTA Buttons Group */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              href="/register"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-[#7A242B] hover:bg-[#631D23] text-white font-bold text-sm shadow-xl shadow-amber-950/20 hover:shadow-2xl transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
            >
              <span>Start 14-Day Free Trial</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#preview"
              className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-white hover:bg-zinc-50 border border-zinc-200 text-zinc-800 font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-2"
            >
              <span>Explore POS Terminal</span>
              <Zap className="w-4 h-4 text-amber-600" />
            </a>
            <button
              type="button"
              onClick={() => setShowDesktopModal(true)}
              className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-950 font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <MonitorDown className="w-4 h-4 text-amber-700" />
              <span>Download for Desktop</span>
            </button>
          </div>

          {/* Trust Highlights */}
          <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-zinc-500">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Under 3-second billing</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Dual Station (Kitchen & Barista BOT)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>80mm & 58mm Thermal Print</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>No credit card required</span>
            </div>
          </div>

          {/* =====================================================================
              HERO VISUAL / POS TERMINAL PREVIEW
          ===================================================================== */}
          <div id="preview" className="pt-10 scroll-mt-24">
            <div className="relative mx-auto max-w-5xl rounded-3xl p-3 bg-gradient-to-b from-amber-200/60 to-zinc-200/40 border border-amber-200 shadow-2xl">
              <div className="rounded-2xl overflow-hidden bg-white border border-zinc-200 shadow-inner">
                {/* Simulated Top Window Bar */}
                <div className="bg-[#7A242B] text-white px-5 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                      <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                    </div>
                    <span className="font-bold text-xs tracking-wide">Cafe OS — POS Terminal [Indoor AC & Garden]</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] bg-black/20 px-3 py-1 rounded-full font-mono">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Live Cloud Sync</span>
                  </div>
                </div>

                {/* Simulated POS Interface */}
                <div className="p-4 sm:p-6 bg-[#F8F9FA] grid grid-cols-1 lg:grid-cols-3 gap-5 text-left">
                  {/* Left 2 Cols: Table Floor Plan */}
                  <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-zinc-200">
                      <div>
                        <h4 className="font-bold text-sm text-zinc-900">Indoor AC Hall</h4>
                        <p className="text-[11px] text-zinc-500">Live table occupancy & running KOTs</p>
                      </div>
                      <span className="text-[11px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md font-semibold">
                        4 Tables Active
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 rounded-xl border-2 border-emerald-500 bg-emerald-50/60 text-zinc-800 shadow-xs">
                        <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Available</span>
                        <h5 className="font-bold text-base mt-1 text-zinc-900">Table 01</h5>
                        <p className="text-[11px] text-zinc-500">4 Seats • Free</p>
                      </div>
                      <div className="p-3 rounded-xl border-2 border-amber-500 bg-amber-50/80 text-zinc-800 shadow-xs relative overflow-hidden">
                        <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Running KOT</span>
                        <h5 className="font-bold text-base mt-1 text-zinc-900">Table 02</h5>
                        <p className="text-[11px] font-semibold text-amber-900">₹450.00 • 3 Items</p>
                      </div>
                      <div className="p-3 rounded-xl border-2 border-blue-500 bg-blue-50/70 text-zinc-800 shadow-xs">
                        <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">Bill Printed</span>
                        <h5 className="font-bold text-base mt-1 text-zinc-900">Table 03</h5>
                        <p className="text-[11px] font-semibold text-blue-900">₹720.00 • Settle</p>
                      </div>
                      <div className="p-3 rounded-xl border border-zinc-200 bg-white text-zinc-800 shadow-xs">
                        <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Available</span>
                        <h5 className="font-bold text-base mt-1 text-zinc-900">Table 04</h5>
                        <p className="text-[11px] text-zinc-500">6 Seats • Free</p>
                      </div>
                    </div>

                    {/* Quick Menu Selection Bar */}
                    <div className="pt-2">
                      <div className="text-xs font-bold text-zinc-800 mb-2">Popular Cafe Brews & Bites</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <div className="p-2.5 bg-white border border-zinc-200 rounded-lg hover:border-amber-400 transition-colors shadow-2xs">
                          <span className="text-xs font-bold block text-zinc-900">Espresso Cappuccino</span>
                          <span className="text-[11px] text-amber-800 font-semibold">₹180.00</span>
                        </div>
                        <div className="p-2.5 bg-white border border-zinc-200 rounded-lg hover:border-amber-400 transition-colors shadow-2xs">
                          <span className="text-xs font-bold block text-zinc-900">Hazelnut Cold Brew</span>
                          <span className="text-[11px] text-amber-800 font-semibold">₹220.00</span>
                        </div>
                        <div className="p-2.5 bg-white border border-zinc-200 rounded-lg hover:border-amber-400 transition-colors shadow-2xs">
                          <span className="text-xs font-bold block text-zinc-900">Truffle Cheese Croissant</span>
                          <span className="text-[11px] text-amber-800 font-semibold">₹260.00</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Col: Active Bill & Settlement Dock */}
                  <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col justify-between shadow-xs">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                        <div>
                          <span className="font-bold text-xs text-zinc-900">Order #INV-1042</span>
                          <p className="text-[10px] text-zinc-400">Table 02 • Dine-In</p>
                        </div>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                          GST 5% Included
                        </span>
                      </div>

                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between text-zinc-700">
                          <span>1x Cappuccino (Bar)</span>
                          <span className="font-medium">₹180.00</span>
                        </div>
                        <div className="flex justify-between text-zinc-700">
                          <span>1x Hazelnut Cold Brew (Bar)</span>
                          <span className="font-medium">₹220.00</span>
                        </div>
                        <div className="flex justify-between text-zinc-700">
                          <span>1x Croissant (Kitchen)</span>
                          <span className="font-medium">₹260.00</span>
                        </div>
                      </div>

                      <div className="border-t border-dashed border-zinc-200 pt-2 space-y-1 text-xs">
                        <div className="flex justify-between text-zinc-500 text-[11px]">
                          <span>Subtotal</span>
                          <span>₹628.57</span>
                        </div>
                        <div className="flex justify-between text-zinc-500 text-[11px]">
                          <span>CGST (2.5%) + SGST (2.5%)</span>
                          <span>₹31.43</span>
                        </div>
                        <div className="flex justify-between text-zinc-950 font-bold text-sm pt-1 border-t border-zinc-100">
                          <span>Total Payable</span>
                          <span>₹660.00</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 space-y-2">
                      <button className="w-full py-2.5 rounded-xl bg-[#7A242B] text-white font-bold text-xs shadow-xs hover:bg-[#631D23] transition-colors flex items-center justify-center gap-1.5">
                        <Printer className="w-3.5 h-3.5" />
                        <span>Settle & Print Thermal Bill</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          KEY FEATURES SECTION
      ========================================================================= */}
      <section id="features" className="py-20 bg-white border-y border-amber-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <span className="text-xs font-bold tracking-widest uppercase text-amber-800">
              Built Specifically for Cafe Workflows
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight">
              Everything Your Cafe Needs to Run Flawlessly
            </h2>
            <p className="text-sm sm:text-base text-zinc-600">
              Stop juggling paper slips, slow desktop software, and missed orders. Here is how Cafe OS transforms your daily operations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="p-6 rounded-2xl bg-[#FDFBF7] border border-amber-200/80 hover:border-amber-400 transition-all shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
                <Grid className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-zinc-950">Visual Seating & Floor Maps</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Color-coded occupancy status for every table (Blank, Running KOT, Bill Printed, Paid). Group by custom areas like Indoor AC, Garden, or Rooftop.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-2xl bg-[#FDFBF7] border border-amber-200/80 hover:border-amber-400 transition-all shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-900 flex items-center justify-center">
                <ChefHat className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-zinc-950">Dual KOT & Barista BOT Routing</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                One punch, zero confusion. Handcrafted coffees and mocktails route straight to the Bar counter, while hot meals go directly to the kitchen chef display.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-2xl bg-[#FDFBF7] border border-amber-200/80 hover:border-amber-400 transition-all shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-900 flex items-center justify-center">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-zinc-950">Keyboard-First Fast POS (F2)</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Speed is everything at the cafe counter. Press F2 anytime to jump into instant item search, quick add quantities, and complete walk-in orders in seconds.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-6 rounded-2xl bg-[#FDFBF7] border border-amber-200/80 hover:border-amber-400 transition-all shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center">
                <Printer className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-zinc-950">GST Invoices & Thermal Printing</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Instant 80mm & 58mm thermal receipts with clean typography, FSSAI number, and CGST/SGST breakdowns. Download official PDF invoices with one click.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-6 rounded-2xl bg-[#FDFBF7] border border-amber-200/80 hover:border-amber-400 transition-all shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-900 flex items-center justify-center">
                <QrCode className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-zinc-950">Table QR Standee Generator</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Generate high-resolution printable table QR codes right inside the app. Customers scan the QR code to browse your cafe menu on their own devices.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-6 rounded-2xl bg-[#FDFBF7] border border-amber-200/80 hover:border-amber-400 transition-all shadow-xs space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-900 flex items-center justify-center">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-zinc-950">Real-Time Reports & Z-Summaries</h3>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Track gross sales, top-selling items, cash vs UPI breakdowns, and tax summaries with instant day-end executive reports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          DUAL STATION WORKFLOW EXPLAINER
      ========================================================================= */}
      <section id="dual-station" className="py-20 bg-[#FDFBF7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Zero Confusion Routing
            </span>
            <h2 className="text-3xl font-extrabold text-zinc-950">
              How the Dual KOT Architecture Works
            </h2>
            <p className="text-sm text-zinc-600">
              Food orders and beverage orders are split automatically so your barista and chef work in parallel without shouting tickets across the cafe.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 font-bold flex items-center justify-center text-sm">
                1
              </div>
              <h4 className="font-bold text-base text-zinc-900">Cashier Punches Order</h4>
              <p className="text-xs text-zinc-600">
                Staff selects Table 04 and adds 2x Cappuccino and 1x Grilled Panini in POS with one click.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border-2 border-amber-400 shadow-sm space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-800 text-white font-bold flex items-center justify-center text-sm">
                2
              </div>
              <h4 className="font-bold text-base text-amber-900">☕ Bar Station Receives Brews</h4>
              <p className="text-xs text-zinc-600">
                The Barista display or ticket printer instantly pops up the 2x Cappuccino ticket with table number and preparation instructions.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-900 font-bold flex items-center justify-center text-sm">
                3
              </div>
              <h4 className="font-bold text-base text-zinc-900">🥪 Kitchen Chef Receives Food</h4>
              <p className="text-xs text-zinc-600">
                Meanwhile, the kitchen chef screen receives the 1x Grilled Panini with timer and urgency status.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          TRANSPARENT PRICING PLANS
      ========================================================================= */}
      <section id="pricing" className="py-20 bg-white border-t border-amber-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="text-xs font-bold tracking-widest uppercase text-amber-800">
              Simple, Transparent Pricing
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-zinc-950 tracking-tight">
              Invest in Speed, Save Hours Every Day
            </h2>
            <p className="text-sm sm:text-base text-zinc-600">
              No hidden fees, no per-transaction cuts, and no mandatory hardware lock-in. Choose the plan that fits your cafe.
            </p>

            {/* Monthly / Yearly Billing Toggle */}
            <div className="inline-flex items-center gap-3 p-1.5 rounded-2xl bg-zinc-100 border border-zinc-200">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Monthly Billing
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  billingCycle === 'yearly'
                    ? 'bg-[#7A242B] text-white shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                <span>Yearly Billing</span>
              </button>
            </div>
          </div>

          {/* Pricing Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
            {pricingPlans.map((plan) => {
              const price = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
              const discountPct =
                plan.monthlyPrice > 0 && plan.yearlyPrice < plan.monthlyPrice
                  ? Math.round(((plan.monthlyPrice - plan.yearlyPrice) / plan.monthlyPrice) * 100)
                  : 0;

              return (
                <div
                  key={plan.name}
                  className={`rounded-3xl p-8 flex flex-col justify-between transition-all ${
                    plan.highlight
                      ? 'bg-white border-2 border-amber-600 shadow-xl shadow-amber-900/10 relative -translate-y-2'
                      : 'bg-[#FDFBF7] border border-zinc-200/90 shadow-xs hover:border-zinc-300'
                  }`}
                >
                  {plan.highlight && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-amber-600 text-white text-[10px] font-black tracking-widest uppercase px-3 py-1 rounded-full shadow-xs">
                      {plan.badge}
                    </div>
                  )}

                  <div className="space-y-6">
                    <div>
                      {!plan.highlight && (
                        <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block mb-1">
                          {plan.badge}
                        </span>
                      )}
                      <h3 className="font-extrabold text-xl text-zinc-950">{plan.name}</h3>
                      <p className="text-xs text-zinc-500 mt-1">{plan.description}</p>
                    </div>

                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl sm:text-4xl font-black text-zinc-950">₹{price}</span>
                      {billingCycle === 'yearly' && discountPct > 0 && (
                        <span className="text-sm font-bold text-zinc-400 line-through">
                          ₹{plan.monthlyPrice}
                        </span>
                      )}
                      <span className="text-xs text-zinc-500 font-semibold">/ month</span>
                    </div>
                    {billingCycle === 'yearly' && (
                      <div className="flex items-center gap-2 -mt-4">
                        <p className="text-[11px] text-emerald-600 font-semibold">
                          Billed annually (₹{price * 12}/year)
                        </p>
                        {discountPct > 0 && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full uppercase">
                            Save {discountPct}%
                          </span>
                        )}
                      </div>
                    )}

                    <div className="border-t border-zinc-200/80 pt-6 space-y-3">
                      <span className="text-xs font-bold text-zinc-800 uppercase tracking-wider block">
                        Included Features:
                      </span>
                      {plan.features.map((feat) => (
                        <div key={feat} className="flex items-start gap-2.5 text-xs text-zinc-700">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-8">
                    {freeTrialEnabled ? (
                      <Link
                        href={plan.href}
                        className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                          plan.highlight
                            ? 'bg-[#7A242B] hover:bg-[#631D23] text-white shadow-md shadow-amber-950/20'
                            : 'bg-white hover:bg-zinc-100 border border-zinc-300 text-zinc-800'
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
                        className={`w-full py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                          plan.highlight
                            ? 'bg-[#7A242B] hover:bg-[#631D23] text-white shadow-md shadow-amber-950/20'
                            : 'bg-zinc-900 hover:bg-zinc-800 text-white'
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

          {/* What happens after the 14-day trial */}
          <div className="rounded-3xl border border-amber-200/80 bg-[#FDFBF7] p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  <Clock className="w-3.5 h-3.5" />
                  14-Day Free Trial Policy
                </span>
                <h3 className="text-lg sm:text-xl font-extrabold text-zinc-950">
                  What happens after your 14-day free trial?
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  No surprises and no automatic deductions. Once your 14-day trial ends, you stay in complete control.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
                <div className="rounded-2xl bg-white border border-amber-100 p-4 space-y-1">
                  <p className="text-xs font-extrabold text-zinc-900">1. Zero Auto-Charge</p>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    No card is required to start, so you will never be billed automatically when the trial ends.
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-amber-100 p-4 space-y-1">
                  <p className="text-xs font-extrabold text-zinc-900">2. Data Stays Safe</p>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    Your menu, tables, GST invoices, and customer records remain securely saved in the cloud.
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-amber-100 p-4 space-y-1">
                  <p className="text-xs font-extrabold text-zinc-900">3. Upgrade Anytime</p>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    New POS billing pauses until you pick Starter, Pro, or Enterprise via Razorpay to resume instantly.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          FAQ ACCORDION SECTION
      ========================================================================= */}
      <section id="faq" className="py-20 bg-[#FDFBF7]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Got Questions?</span>
            <h2 className="text-3xl font-extrabold text-zinc-950">Frequently Asked Questions</h2>
            <p className="text-sm text-zinc-600">
              Clear answers on hardware compatibility, GST compliance, and dual KOTs.
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={faq.question}
                  className="rounded-2xl bg-white border border-zinc-200 overflow-hidden shadow-2xs transition-colors"
                >
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-zinc-900 hover:text-amber-900 transition-colors"
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <ChevronUp className="w-5 h-5 text-amber-700 shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-zinc-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-zinc-600 leading-relaxed border-t border-zinc-100">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* What happens after the 14-day trial */}
          <div className="rounded-3xl border border-amber-200/80 bg-[#FDFBF7] p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  <Clock className="w-3.5 h-3.5" />
                  14-Day Free Trial Policy
                </span>
                <h3 className="text-lg sm:text-xl font-extrabold text-zinc-950">
                  What happens after your 14-day free trial?
                </h3>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                  No surprises and no automatic deductions. Once your 14-day trial ends, you stay in complete control.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
                <div className="rounded-2xl bg-white border border-amber-100 p-4 space-y-1">
                  <p className="text-xs font-extrabold text-zinc-900">1. Zero Auto-Charge</p>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    No card is required to start, so you will never be billed automatically when the trial ends.
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-amber-100 p-4 space-y-1">
                  <p className="text-xs font-extrabold text-zinc-900">2. Data Stays Safe</p>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    Your menu, tables, GST invoices, and customer records remain securely saved in the cloud.
                  </p>
                </div>
                <div className="rounded-2xl bg-white border border-amber-100 p-4 space-y-1">
                  <p className="text-xs font-extrabold text-zinc-900">3. Upgrade Anytime</p>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    New POS billing pauses until you pick Starter, Pro, or Enterprise via Razorpay to resume instantly.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          CONTACT & SUPPORT SECTION
      ========================================================================= */}
      <section id="contact" className="py-20 bg-white border-t border-amber-100/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto space-y-2 mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Dedicated Support
            </span>
            <h2 className="text-3xl font-extrabold text-zinc-950">Contact &amp; Business Support</h2>
            <p className="text-sm text-zinc-600">
              Need help with POS setup, thermal printer configuration, or enterprise onboarding? Reach out to our team directly.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
            {/* Business Contact Details */}
            <div className="lg:col-span-2 space-y-4">
              <div className="rounded-2xl border border-amber-200/80 bg-[#FDFBF7] p-5 flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[#7A242B] text-white flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-900">Email Support</p>
                  <a
                    href={`mailto:${supportContact.support_email}`}
                    className="text-sm font-extrabold text-zinc-950 hover:text-[#7A242B] transition-colors block mt-0.5"
                  >
                    {supportContact.support_email}
                  </a>
                  <p className="text-xs text-zinc-500 mt-1">
                    Replies within 2–4 business hours for billing &amp; technical queries.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200/80 bg-[#FDFBF7] p-5 flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-900">Phone &amp; WhatsApp</p>
                  <a
                    href={`tel:${supportContact.support_phone.replace(/\s+/g, '')}`}
                    className="text-sm font-extrabold text-zinc-950 hover:text-[#7A242B] transition-colors block mt-0.5"
                  >
                    {supportContact.support_phone}
                  </a>
                  <p className="text-xs text-zinc-500 mt-1">
                    {supportContact.support_hours}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200/80 bg-[#FDFBF7] p-5 flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-900 flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-900">Registered Office</p>
                  <p className="text-sm font-extrabold text-zinc-950 mt-0.5">
                    {supportContact.company_name}
                  </p>
                  <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                    {supportContact.office_address}
                  </p>
                </div>
              </div>
            </div>

            {/* Support Inquiry Form */}
            <div className="lg:col-span-3 rounded-3xl border border-amber-200/80 bg-[#FDFBF7] p-6 sm:p-8 shadow-xs">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
                  <Headphones className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-zinc-950">Send a Support or Sales Inquiry</h3>
                  <p className="text-xs text-zinc-500">We&apos;ll get back to you on your email or WhatsApp.</p>
                </div>
              </div>

              {supportStatus && (
                <div
                  className={`mb-4 p-3.5 rounded-xl text-xs font-semibold border ${
                    supportStatus.kind === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {supportStatus.text}
                </div>
              )}

              <form onSubmit={handleSupportSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={supportForm.name}
                      onChange={(e) => setSupportForm({ ...supportForm, name: e.target.value })}
                      placeholder="e.g., Rahul Sharma"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-zinc-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-1">Cafe / Brand Name</label>
                    <input
                      type="text"
                      value={supportForm.cafeName}
                      onChange={(e) => setSupportForm({ ...supportForm, cafeName: e.target.value })}
                      placeholder="e.g., Roast &amp; Brew Cafe"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-zinc-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">Email or Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={supportForm.contact}
                    onChange={(e) => setSupportForm({ ...supportForm, contact: e.target.value })}
                    placeholder="e.g., owner@yourcafe.com or +91 98XXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-zinc-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">How can we help? *</label>
                  <textarea
                    rows={3}
                    required
                    value={supportForm.message}
                    onChange={(e) => setSupportForm({ ...supportForm, message: e.target.value })}
                    placeholder="Tell us about your cafe setup, billing question, or support request..."
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-zinc-200 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-400 resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={supportSubmitting}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#7A242B] hover:bg-[#631D23] disabled:opacity-60 text-white text-xs font-bold shadow-md shadow-amber-950/15 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{supportSubmitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          BOTTOM CTA BANNER
      ========================================================================= */}
      <section className="py-16 bg-gradient-to-tr from-[#7A242B] via-[#8B2931] to-[#5C1A20] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to Take Your Cafe Operations to the Next Level?
          </h2>
          <p className="text-sm sm:text-base text-amber-100 max-w-2xl mx-auto leading-relaxed">
            Join modern cafe owners across India who save hours every week, eliminate lost bills, and delight customers with instant service.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              href="/register"
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-white text-[#7A242B] hover:bg-zinc-100 font-bold text-sm shadow-xl transition-all transform hover:-translate-y-0.5"
            >
              Start Free 14-Day Trial
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl border border-white/30 text-white hover:bg-white/10 font-bold text-sm transition-colors"
            >
              Staff Sign In
            </Link>
          </div>
        </div>
      </section>

      {/* =========================================================================
          FOOTER
      ========================================================================= */}
      <footer className="bg-zinc-950 text-zinc-400 py-12 border-t border-zinc-900 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-8 border-b border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-[#f6ecd9] border border-amber-200/80 overflow-hidden shadow-sm flex items-center justify-center shrink-0">
                <img
                  src="/logo.png"
                  alt="Cafe OS Logo"
                  className="h-full w-full object-cover"
                />
              </div>
              <span className="font-bold text-base text-white">Cafe OS</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-6 text-zinc-400">
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#preview" className="hover:text-white transition-colors">Live POS</a>
              <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
              <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
              <a href="#contact" className="hover:text-white transition-colors">Contact &amp; Support</a>
              <Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
              <Link href="/login" className="hover:text-white transition-colors">Staff Login</Link>
              <Link href="/admin/login" className="text-amber-500 hover:text-amber-400 font-medium">Platform Admin</Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-zinc-500">
            <p>© {new Date().getFullYear()} Cafe OS SaaS. Built for high-volume modern hospitality.</p>
            <div className="flex items-center gap-4">
              <span>GST & FSSAI Ready</span>
              <span>•</span>
              <span>Thermal Receipt Compatible</span>
              <span>•</span>
              <span>100% Cloud Synced</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Download for Desktop Modal */}
      {showDesktopModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-5 border border-amber-200 relative">
            <button
              type="button"
              onClick={() => setShowDesktopModal(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <img src="/icon.png" alt="Cafe OS" className="h-12 w-12 rounded-full shadow-xs" />
              <div>
                <h3 className="text-lg font-extrabold text-zinc-950">Cafe OS Desktop App</h3>
                <p className="text-xs text-zinc-500">
                  Runs live over internet • Active subscription required to login
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                <p className="text-xs font-extrabold text-zinc-900">
                  Install Cafe OS Desktop App (Windows &amp; Mac)
                </p>
                <p className="text-[11px] text-zinc-600 leading-relaxed">
                  {deferredPrompt
                    ? 'Install Cafe OS directly as a standalone desktop window with a Desktop & Start Menu icon.'
                    : 'Click the Install icon (⊕ / 🖥️) in the top-right of your Chrome or Edge address bar to install Cafe OS as a standalone Desktop App.'}
                </p>
                {deferredPrompt && (
                  <button
                    type="button"
                    onClick={handleInstallDesktopPwa}
                    className="w-full py-2.5 rounded-xl bg-[#7A242B] hover:bg-[#631c22] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Install Desktop App Now
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
