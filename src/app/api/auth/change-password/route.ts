import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.id) {
      return NextResponse.json({ error: 'Unauthorized. Please sign in again.' }, { status: 401 });
    }

    const body = await req.json();
    const currentPassword = String(body.current_password || '');
    const newPassword = String(body.new_password || '');
    const confirmPassword = String(body.confirm_password || '');

    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { error: 'New password and confirm password do not match.' },
        { status: 400 }
      );
    }

    const userRes = await query(
      `SELECT id, password_hash,
              (password_hash IS NOT NULL AND password_hash = crypt($2, password_hash)) AS is_match
       FROM profiles
       WHERE id = $1
       LIMIT 1`,
      [session.id, currentPassword]
    );

    if (userRes.rows.length === 0) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }

    const user = userRes.rows[0];
    if (user.password_hash) {
      if (!currentPassword) {
        return NextResponse.json({ error: 'Please enter your current password.' }, { status: 400 });
      }
      if (!user.is_match) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 403 });
      }
    }

    await query(
      `UPDATE profiles
       SET password_hash = crypt($1, gen_salt('bf', 10)),
           updated_at = timezone('utc'::text, now())
       WHERE id = $2`,
      [newPassword, session.id]
    );

    return NextResponse.json({ success: true, message: 'Password updated successfully!' });
  } catch (err: any) {
    console.error('Change password error:', err);
    return NextResponse.json({ error: err.message || 'Failed to update password.' }, { status: 500 });
  }
}
