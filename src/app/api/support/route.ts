import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

const DEFAULT_SUPPORT_EMAIL = '4techsupport.222@gmail.com';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function getSupportEmail(): Promise<string> {
  if (process.env.SUPPORT_EMAIL) {
    return process.env.SUPPORT_EMAIL.trim();
  }
  try {
    const res = await query(
      `SELECT value FROM platform_settings WHERE key = 'support_contact' LIMIT 1`
    );
    const val = res.rows?.[0]?.value;
    if (val && typeof val === 'object' && val.support_email) {
      return String(val.support_email).trim();
    }
  } catch {
    // Fallback to default email if settings lookup fails
  }
  return DEFAULT_SUPPORT_EMAIL;
}

async function sendViaGmailSmtp({
  to,
  name,
  cafeName,
  contact,
  message,
}: {
  to: string;
  name: string;
  cafeName: string;
  contact: string;
  message: string;
}): Promise<boolean> {
  const smtpUser = (process.env.SMTP_USER || process.env.GMAIL_USER)?.trim();
  const smtpPass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD)?.trim();
  if (!smtpUser || !smtpPass) {
    return false;
  }

  const subject = `New CafeSync Contact Inquiry — ${name}${cafeName ? ` (${cafeName})` : ''}`;
  const text = [
    `New contact form message received on CafeSync`,
    ``,
    `Name: ${name}`,
    `Cafe Name: ${cafeName || 'Not provided'}`,
    `Email / Phone: ${contact}`,
    ``,
    `Message:`,
    message,
  ].join('\n');

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; color: #1A2E05; border: 1px solid #E3E7DF; border-radius: 12px; overflow: hidden;">
      <div style="background: #1A2E05; color: #F7F8F5; padding: 18px 24px;">
        <h2 style="margin: 0; font-size: 18px; font-weight: 600;">New CafeSync Contact Inquiry</h2>
      </div>
      <div style="padding: 20px 24px; background: #ffffff;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 16px;">
          <tr>
            <td style="padding: 6px 0; color: #656D5E; width: 120px;"><strong>Name</strong></td>
            <td style="padding: 6px 0;">${escapeHtml(name)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #656D5E;"><strong>Cafe Name</strong></td>
            <td style="padding: 6px 0;">${escapeHtml(cafeName || 'Not provided')}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #656D5E;"><strong>Email / Phone</strong></td>
            <td style="padding: 6px 0;">${escapeHtml(contact)}</td>
          </tr>
        </table>
        <div style="background: #F7F8F5; border: 1px solid #E3E7DF; border-radius: 8px; padding: 14px;">
          <p style="margin: 0 0 6px; font-size: 12px; color: #656D5E; text-transform: uppercase; letter-spacing: 0.05em;"><strong>Message</strong></p>
          <p style="margin: 0; font-size: 14px; line-height: 1.5; white-space: pre-wrap;">${escapeHtml(message)}</p>
        </div>
      </div>
    </div>
  `;

  try {
    const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const smtpPort = Number(process.env.SMTP_PORT || 465);
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
    await transporter.sendMail({
      from: `"CafeSync Contact Form" <${smtpUser}>`,
      to,
      replyTo: contact.includes('@') ? contact : undefined,
      subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error('Gmail SMTP send failed:', err);
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const cafeName = String(body.cafeName || '').trim();
    const contact = String(body.contact || '').trim();
    const message = String(body.message || '').trim();

    if (!name || !contact || !message) {
      return NextResponse.json(
        { error: 'Please fill in your name, email/phone, and message.' },
        { status: 400 }
      );
    }

    await query(`
      CREATE TABLE IF NOT EXISTS support_inquiries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name TEXT NOT NULL,
        cafe_name TEXT,
        contact TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    await query(
      `INSERT INTO support_inquiries (name, cafe_name, contact, message)
       VALUES ($1, $2, $3, $4)`,
      [name, cafeName || null, contact, message]
    );

    const toEmail = await getSupportEmail();
    const emailSent = await sendViaGmailSmtp({
      to: toEmail,
      name,
      cafeName,
      contact,
      message,
    });

    return NextResponse.json({
      success: true,
      emailSent,
      toEmail,
    });
  } catch (err) {
    console.error('POST /api/support error:', err);
    return NextResponse.json(
      { error: `Unable to submit right now. Please email ${DEFAULT_SUPPORT_EMAIL}.` },
      { status: 500 }
    );
  }
}
