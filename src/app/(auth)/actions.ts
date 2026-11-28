'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

// ─── LOGIN ────────────────────────────────────────────────────────────────────
export async function loginAction(formData: FormData) {
  const supabase = await createClient();

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  };

  const { error } = await supabase.auth.signInWithPassword(data);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/', 'layout');
  redirect('/dashboard');
}

// ─── REGISTER ─────────────────────────────────────────────────────────────────
export async function registerAction(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const fullName = formData.get('full_name') as string;
  const cafeName = formData.get('cafe_name') as string;
  const phone = formData.get('phone') as string;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        cafe_name: cafeName,
        phone,
        role: 'super_admin',
      },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/verify-email`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  // Create tenant record and initial profile via RPC
  if (data.user) {
    await supabase.rpc('create_tenant_on_signup', {
      p_user_id: data.user.id,
      p_cafe_name: cafeName,
      p_full_name: fullName,
      p_phone: phone,
    });
  }

  return { success: true, message: 'Check your email to confirm your account.' };
}

// ─── LOGOUT ───────────────────────────────────────────────────────────────────
export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}

// ─── FORGOT PASSWORD ──────────────────────────────────────────────────────────
export async function forgotPasswordAction(formData: FormData) {
  const supabase = await createClient();
  const email = formData.get('email') as string;

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/reset-password`,
  });

  if (error) {
    return { error: error.message };
  }

  return { success: true, message: 'Password reset email sent. Check your inbox.' };
}

// ─── RESET PASSWORD ───────────────────────────────────────────────────────────
export async function resetPasswordAction(formData: FormData) {
  const supabase = await createClient();
  const password = formData.get('password') as string;

  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/', 'layout');
  redirect('/dashboard');
}
