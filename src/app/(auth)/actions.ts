'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import crypto from 'crypto';
import { query } from '@/lib/db';
import { createClient } from '@supabase/supabase-js';
import { createSession, deleteSession } from '@/lib/auth/session';
import { signPasswordResetToken, verifyPasswordResetToken } from '@/lib/auth/token';
import { checkRateLimit } from '@/lib/auth/rate-limit';

function getSupabaseAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ljpyhufcvvxgkmszohpw.supabase.co';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ─── LOGIN ────────────────────────────────────────────────────────────────────
export async function loginAction(formData: FormData) {
  const identifier = (formData.get('email') as string || '').trim().toLowerCase();
  const password = formData.get('password') as string;

  if (!identifier || !password) {
    return { error: 'Please enter your username/email and password.' };
  }

  const rl = checkRateLimit(`login:${identifier}`, 5, 60_000);
  if (!rl.allowed) {
    return { error: `Too many login attempts. Please wait ${rl.retryAfterSeconds}s and try again.` };
  }

  let redirectTarget = '/dashboard';

  try {
    const res = await query(
      `
      SELECT p.id, p.full_name, p.email, p.role, p.is_active, p.tenant_id,
             t.is_active AS tenant_active, t.subscription_status, t.trial_ends_at,
             (p.password_hash IS NOT NULL AND p.password_hash = crypt($2, p.password_hash)) AS is_match
      FROM profiles p
      LEFT JOIN tenants t ON t.id = p.tenant_id
      WHERE lower(p.email) = lower($1) 
         OR lower(COALESCE(p.username, '')) = lower($1) 
         OR p.phone = $1
      LIMIT 1;
    `,
      [identifier, password]
    );

    if (res.rows.length === 0) {
      return { error: 'No account found with this username or email.' };
    }

    const user = res.rows[0];

    if (!user.is_active) {
      return { error: 'This account has been deactivated. Please contact support.' };
    }

    if (user.tenant_active === false) {
      return { error: 'This cafe subscription has been suspended. Please contact support.' };
    }

    if (!user.is_match) {
      return { error: 'Invalid password. Please try again.' };
    }

    // Create session cookie
    await createSession({
      id: user.id,
      email: user.email,
      role: user.role,
      tenant_id: user.tenant_id,
      full_name: user.full_name,
    });

    const hasFutureTrial = Boolean(user.trial_ends_at && new Date(user.trial_ends_at).getTime() > Date.now());
    const isSubInactive =
      user.subscription_status === 'canceled' ||
      (user.subscription_status === 'paused' && !hasFutureTrial) ||
      (user.trial_ends_at && new Date(user.trial_ends_at).getTime() < Date.now());

    if (isSubInactive) {
      redirectTarget = '/subscription?onboarding=1';
    } else if (user.role === 'waiter' || user.role === 'cashier') {
      redirectTarget = '/pos';
    } else if (user.role === 'kitchen_staff') {
      redirectTarget = '/kitchen';
    }
  } catch (err: any) {
    console.error('Login error:', err);
    return { error: 'Login failed: ' + (err.message || 'Server error') };
  }

  revalidatePath('/', 'layout');
  redirect(redirectTarget);
}

// ─── REGISTER ─────────────────────────────────────────────────────────────────
export async function registerAction(formData: FormData) {
  const email = (formData.get('email') as string || '').trim().toLowerCase();
  const password = formData.get('password') as string;
  const fullName = (formData.get('full_name') as string || '').trim();
  const cafeName = (formData.get('cafe_name') as string || '').trim();
  const phone = (formData.get('phone') as string || '').trim();
  const rawPlan = (formData.get('plan') as string || 'pro').trim().toLowerCase();
  const selectedPlan: 'starter' | 'pro' | 'enterprise' =
    rawPlan === 'starter' || rawPlan === 'enterprise' ? rawPlan : 'pro';
  const billingCycle = (formData.get('cycle') as string) === 'yearly' ? 'yearly' : 'monthly';
  const rzpOrderId = (formData.get('rzp_order_id') as string || '').trim();
  const rzpPaymentId = (formData.get('rzp_payment_id') as string || '').trim();
  const rzpSignature = (formData.get('rzp_signature') as string || '').trim();

  if (!email || !password || !fullName || !cafeName) {
    return { error: 'Please fill in all required fields.' };
  }

  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters long.' };
  }

  try {
    // 0. Check if 7-day free trial is enabled globally
    const trialSettingRes = await query(
      `SELECT value FROM platform_settings WHERE key = 'free_trial_enabled' LIMIT 1`
    ).catch(() => ({ rows: [] as any[] }));
    const trialVal = trialSettingRes.rows[0]?.value;
    const freeTrialEnabled = trialVal === undefined ? true : Boolean(trialVal);

    let durationDays = 7;
    if (!freeTrialEnabled) {
      const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
      if (!rzpOrderId || !rzpPaymentId || !rzpSignature || !keySecret) {
        return { error: 'Razorpay payment is required before registration.' };
      }
      const expectedSig = crypto
        .createHmac('sha256', keySecret)
        .update(`${rzpOrderId}|${rzpPaymentId}`)
        .digest('hex');
      if (expectedSig !== rzpSignature) {
        return { error: 'Invalid Razorpay payment signature. Please contact support.' };
      }
      durationDays = billingCycle === 'yearly' ? 365 : 30;
    }

    // 1. Check if user already exists
    const existing = await query(
      `SELECT id FROM profiles WHERE lower(email) = lower($1) OR phone = $2 LIMIT 1`,
      [email, phone]
    );

    if (existing.rows.length > 0) {
      return { error: 'An account with this username/email or phone already exists.' };
    }

    // 2. Generate unique slug for cafe
    let baseSlug = cafeName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    if (!baseSlug) baseSlug = 'cafe';

    let finalSlug = baseSlug;
    let count = 1;
    while (true) {
      const slugCheck = await query(`SELECT id FROM tenants WHERE slug = $1 LIMIT 1`, [finalSlug]);
      if (slugCheck.rows.length === 0) break;
      count++;
      finalSlug = `${baseSlug}-${count}`;
    }

    // 3. Resolve plan limits from saas_pricing_plans
    const planMetaRes = await query(
      `SELECT COALESCE(max_outlets, 1) as max_outlets, COALESCE(max_staff, 5) as max_staff FROM saas_pricing_plans WHERE id = $1 LIMIT 1`,
      [selectedPlan]
    ).catch(() => ({ rows: [] as any[] }));
    const maxOutlets = Number(planMetaRes.rows[0]?.max_outlets) || (selectedPlan === 'enterprise' ? 4 : 1);
    const maxStaff = Number(planMetaRes.rows[0]?.max_staff) || (selectedPlan === 'enterprise' ? 999 : selectedPlan === 'pro' ? 5 : 1);

    // 4. Create Tenant
    const tenantRes = await query(
      `
      INSERT INTO tenants (
        name,
        slug,
        plan,
        subscription_status,
        trial_ends_at,
        is_active,
        max_outlets,
        max_staff,
        contact_phone,
        contact_email
      ) VALUES ($1, $2, $3::subscription_plan, 'active', now() + ($4 || ' days')::INTERVAL, true, $5, $6, $7, $8)
      RETURNING id;
    `,
      [cafeName, finalSlug, selectedPlan, durationDays, maxOutlets, maxStaff, phone, email]
    );
    const tenantId = tenantRes.rows[0].id;

    if (!freeTrialEnabled && rzpOrderId) {
      await query(
        `UPDATE subscription_payments
         SET tenant_id = $1,
             razorpay_payment_id = $2,
             razorpay_signature = $3,
             status = 'paid',
             paid_at = NOW()
         WHERE razorpay_order_id = $4`,
        [tenantId, rzpPaymentId, rzpSignature, rzpOrderId]
      ).catch(() => {});
    }

    // 4. Create Owner Profile with Hashed Password
    const profileRes = await query(
      `
      INSERT INTO profiles (
        full_name,
        email,
        phone,
        role,
        is_active,
        tenant_id,
        password_hash
      ) VALUES ($1, $2, $3, 'super_admin', true, $4, crypt($5, gen_salt('bf', 10)))
      RETURNING id, full_name, email, role, tenant_id;
    `,
      [fullName, email, phone, tenantId, password]
    );
    const user = profileRes.rows[0];

    // 5. Update tenant owner_id
    await query(`UPDATE tenants SET owner_id = $1 WHERE id = $2`, [user.id, tenantId]);

    // 6. Create default Cafe Settings
    await query(
      `
      INSERT INTO cafe_settings (
        tenant_id,
        cafe_name,
        phone,
        email,
        gstin,
        fssai_lic_no,
        address,
        tagline,
        currency,
        currency_code,
        tax_type,
        default_cgst_rate,
        default_sgst_rate
      ) VALUES ($1, $2, $3, $4, '', '', '', '', '₹', 'INR', 'GST', 2.5, 2.5)
      ON CONFLICT DO NOTHING;
    `,
      [tenantId, cafeName, phone, email]
    );

    // 7. Create Session Cookie immediately
    await createSession({
      id: user.id,
      email: user.email,
      role: user.role,
      tenant_id: user.tenant_id,
      full_name: user.full_name,
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    return { error: 'Registration failed: ' + (err.message || 'Server error') };
  }

  revalidatePath('/', 'layout');
  redirect('/dashboard');
}

// ─── LOGOUT ───────────────────────────────────────────────────────────────────
export async function logoutAction() {
  await deleteSession();
  revalidatePath('/', 'layout');
  redirect('/login');
}

// ─── ADMIN LOGOUT (redirects to /admin/login) ─────────────────────────────────
export async function adminLogoutAction() {
  await deleteSession();
  revalidatePath('/', 'layout');
  redirect('/admin/login');
}

// ─── OPEN DEMO POS ACCOUNT (for Super Admin "Go to POS App") ─────────────────
export async function openDemoPosAction() {
  try {
    let demoTenantRes = await query(
      `SELECT id FROM tenants WHERE slug = 'demo-cafe' LIMIT 1`
    );
    let demoTenantId: string | null = demoTenantRes.rows[0]?.id || null;

    if (!demoTenantId) {
      const ins = await query(
        `INSERT INTO tenants (name, slug, plan, subscription_status, trial_ends_at, is_active, max_outlets, max_staff, contact_email)
         VALUES ('Pie Cafe (Demo)', 'demo-cafe', 'pro'::subscription_plan, 'active', now() + INTERVAL '365 days', true, 1, 10, 'demo@cafemanager.io')
         RETURNING id`
      );
      demoTenantId = ins.rows[0].id;
    }

    let demoProfileRes = await query(
      `SELECT id, full_name, email, role, tenant_id FROM profiles WHERE tenant_id = $1 ORDER BY created_at ASC LIMIT 1`,
      [demoTenantId]
    );
    let demoUser = demoProfileRes.rows[0];

    if (!demoUser) {
      const pIns = await query(
        `INSERT INTO profiles (full_name, email, phone, role, is_active, tenant_id, password_hash)
         VALUES ('Demo Manager', 'demo@cafemanager.io', '9999999999', 'super_admin', true, $1, crypt('demo1234', gen_salt('bf', 10)))
         RETURNING id, full_name, email, role, tenant_id`,
        [demoTenantId]
      );
      demoUser = pIns.rows[0];
    }

    await createSession({
      id: demoUser.id,
      email: demoUser.email,
      role: demoUser.role || 'super_admin',
      tenant_id: demoTenantId!,
      full_name: demoUser.full_name || 'Demo Manager',
    });
  } catch (err) {
    console.error('openDemoPosAction error:', err);
  }

  revalidatePath('/', 'layout');
  redirect('/dashboard');
}

// ─── ADMIN LOGIN (platform admin only) ────────────────────────────────────────
export async function adminLoginAction(formData: FormData) {
  const identifier = (formData.get('email') as string || '').trim().toLowerCase();
  const password = formData.get('password') as string;

  if (!identifier || !password) {
    return { error: 'Please enter your email and password.' };
  }

  const rl = checkRateLimit(`admin-login:${identifier}`, 5, 60_000);
  if (!rl.allowed) {
    return { error: `Too many admin login attempts. Please wait ${rl.retryAfterSeconds}s and try again.` };
  }

  try {
    const res = await query(
      `
      SELECT id, full_name, email, role, is_active, tenant_id, is_platform_admin,
             (password_hash IS NOT NULL AND password_hash = crypt($2, password_hash)) AS is_match
      FROM profiles
      WHERE (lower(email) = lower($1) OR lower(COALESCE(username, '')) = lower($1))
        AND is_platform_admin = true
      LIMIT 1;
    `,
      [identifier, password]
    );

    if (res.rows.length === 0) {
      return { error: 'No platform admin account found with this email.' };
    }

    const user = res.rows[0];

    if (!user.is_active) {
      return { error: 'This admin account has been deactivated.' };
    }

    if (!user.is_match) {
      return { error: 'Invalid password. Please try again.' };
    }

    await createSession({
      id: user.id,
      email: user.email,
      role: user.role,
      tenant_id: user.tenant_id,
      full_name: user.full_name,
      is_platform_admin: true,
    });
  } catch (err: any) {
    console.error('Admin login error:', err);
    return { error: 'Login failed: ' + (err.message || 'Server error') };
  }

  revalidatePath('/', 'layout');
  redirect('/admin');
}

// ─── FORGOT PASSWORD ──────────────────────────────────────────────────────────
export async function forgotPasswordAction(formData: FormData) {
  const identifier = (formData.get('email') as string || '').trim().toLowerCase();

  if (!identifier || !identifier.includes('@')) {
    return { error: 'Please enter a valid registered email address.' };
  }

  const rl = checkRateLimit(`forgot:${identifier}`, 5, 60_000);
  if (!rl.allowed) {
    return { error: `Too many attempts. Please wait ${rl.retryAfterSeconds}s and try again.` };
  }

  try {
    const res = await query(
      `SELECT id, full_name, email, is_active, password_hash
       FROM profiles
       WHERE lower(email) = lower($1)
       LIMIT 1`,
      [identifier]
    );

    if (res.rows.length === 0) {
      return { error: 'No cafe account found with this email address.' };
    }

    const user = res.rows[0];
    if (!user.is_active) {
      return { error: 'This account is deactivated. Please contact your store owner or support.' };
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'https://cafe-manager-saas.vercel.app');

    // Optional Resend email if configured
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const hp = String(user.password_hash || '').slice(0, 16);
      const resetToken = await signPasswordResetToken(user.id, user.email, hp);
      const resetLink = `${appUrl}/reset-password?token=${encodeURIComponent(resetToken)}`;
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL || 'CafeSync <onboarding@resend.dev>',
          to: [user.email],
          subject: 'Reset your CafeSync password',
          html: `<p>Hi ${user.full_name || 'Cafe Owner'},</p><p>Click the link below to reset your CafeSync password (valid for 30 minutes):</p><p><a href="${resetLink}">${resetLink}</a></p>`,
        }),
      });
      if (emailRes.ok) {
        return {
          success: true,
          email: user.email,
          message: `Password reset link sent to ${user.email}. Please check your inbox.`,
        };
      }
    }

    // Send real verification email (6-digit OTP + clickable link) via Supabase Auth
    const sb = getSupabaseAuthClient();
    const { error: otpError } = await sb.auth.signInWithOtp({
      email: user.email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${appUrl}/reset-password`,
      },
    });

    if (otpError) {
      return { error: otpError.message || 'Could not send verification email. Please try again.' };
    }

    return {
      success: true,
      email: user.email,
      message: `Verification email sent to ${user.email}. Check your inbox (and spam) for the 6-digit code or reset link.`,
    };
  } catch (err: any) {
    console.error('Forgot password error:', err);
    return { error: 'Could not send verification email. Please try again.' };
  }
}

// ─── RESET PASSWORD ───────────────────────────────────────────────────────────
export async function resetPasswordAction(formData: FormData) {
  const accessToken = (formData.get('access_token') as string || '').trim();
  const token = (formData.get('token') as string || '').trim();
  const password = formData.get('password') as string;
  const confirm = formData.get('confirm_password') as string;

  if (!password || password.length < 6) {
    return { error: 'Password must be at least 6 characters long.' };
  }

  if (confirm !== undefined && confirm !== null && password !== confirm) {
    return { error: 'Passwords do not match.' };
  }

  try {
    if (accessToken) {
      // Verify Supabase recovery / OTP session token
      const sb = getSupabaseAuthClient();
      const { data, error: authErr } = await sb.auth.getUser(accessToken);
      const verifiedEmail = data?.user?.email?.toLowerCase();
      if (authErr || !verifiedEmail) {
        return { error: 'Email verification expired or invalid. Please request a new reset email.' };
      }

      const upd = await query(
        `UPDATE profiles
         SET password_hash = crypt($1, gen_salt('bf', 10)),
             updated_at = timezone('utc'::text, now())
         WHERE lower(email) = lower($2)
         RETURNING id`,
        [password, verifiedEmail]
      );
      if (upd.rows.length === 0) {
        return { error: 'No CafeSync profile found for this verified email.' };
      }
    } else if (token) {
      const payload = await verifyPasswordResetToken(token);
      if (!payload) {
        return { error: 'This reset link has expired or is invalid. Please request a new one.' };
      }

      const userRes = await query(
        `SELECT id, email, password_hash, is_active FROM profiles WHERE id = $1 AND lower(email) = lower($2) LIMIT 1`,
        [payload.id, payload.email]
      );

      if (userRes.rows.length === 0 || !userRes.rows[0].is_active) {
        return { error: 'Account not found or inactive.' };
      }

      const currentHp = String(userRes.rows[0].password_hash || '').slice(0, 16);
      if (currentHp !== payload.hp) {
        return { error: 'This reset link has already been used. Please request a new one.' };
      }

      await query(
        `UPDATE profiles
         SET password_hash = crypt($1, gen_salt('bf', 10)),
             updated_at = timezone('utc'::text, now())
         WHERE id = $2`,
        [password, payload.id]
      );
    } else {
      return { error: 'Email verification is required before setting a new password.' };
    }
  } catch (err: any) {
    console.error('Reset password error:', err);
    return { error: 'Failed to update password. Please try again.' };
  }

  revalidatePath('/', 'layout');
  redirect('/login?reset=1');
}
