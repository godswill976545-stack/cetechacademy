import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { Webhook } from 'svix';

const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;

const TRACK_LABELS: Record<string, string> = {
  uiux: 'UI/UX Design',
  webeng: 'Software/Web Engineering',
  graphic: 'Graphic/Brand Identity',
  growth: 'Growth Marketing',
  datascience: 'Data Science',
  ai: 'AI & Automation',
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendWelcomeEmail(
  resendKey: string,
  toEmail: string,
  firstName: string,
  trackLabel: string
): Promise<void> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'CeTech Academy <info@cetechacademy.com>',
      to: [toEmail],
      subject: 'Welcome to CeTech Academy — Next Steps',
      html: `
        <div style="font-family: 'Segoe UI', system-ui, sans-serif; padding: 40px; color: #1e293b;">
          <div style="max-width: 600px; margin: 0 auto;">
            <img src="https://cetechacademy.com/images/png/logo.png" alt="CeTech Academy" style="height: 48px; margin-bottom: 24px;" />
            <h1 style="font-size: 24px; font-weight: 700; color: #0f172a; margin-bottom: 16px;">Welcome to CeTech Academy, ${escapeHtml(firstName)}!</h1>
            <p style="font-size: 16px; line-height: 1.6; color: #475569; margin-bottom: 16px;">
              Thank you for registering with CeTech Academy. We have received your application for the
              <strong style="color: #0f172a;"> ${escapeHtml(trackLabel)}</strong> track.
            </p>
            <p style="font-size: 16px; line-height: 1.6; color: #475569; margin-bottom: 24px;">
              Before you can proceed, you will need to complete a placement assessment. This helps us place
              you in the right level and cohort. We will reach out via this email address with details on how
              to schedule your assessment.
            </p>
            <div style="background: #f1f5f9; border-left: 4px solid #0ea5e0; padding: 16px; border-radius: 4px; margin-bottom: 24px;">
              <p style="font-size: 14px; color: #0f172a; margin: 0;"><strong>Next step:</strong> Complete the placement assessment (details coming soon via email).</p>
            </div>
            <p style="font-size: 14px; line-height: 1.6; color: #94a3b8; margin-top: 32px;">
              If you have any questions, contact us at
              <a href="mailto:info@cetechacademy.com" style="color: #0ea5e0; text-decoration: none;">info@cetechacademy.com</a>.
            </p>
          </div>
        </div>`,
    }),
  });

  if (!res.ok) {
    console.error('Resend welcome email error:', res.status, await res.text());
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.text();
    const headers = {
      'svix-id': req.headers.get('svix-id') || '',
      'svix-timestamp': req.headers.get('svix-timestamp') || '',
      'svix-signature': req.headers.get('svix-signature') || '',
    };

    // Verify webhook signature - require secret to be set
    if (!webhookSecret) {
      console.error('CLERK_WEBHOOK_SECRET is not configured');
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    const wh = new Webhook(webhookSecret);
    try {
      wh.verify(body, headers);
    } catch (err) {
      console.error('Webhook verification failed:', err);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const payload = JSON.parse(body);
    const eventType = payload.type;

    if (eventType === 'user.created') {
      const { id, email_addresses, first_name, last_name, unsafe_metadata } = payload.data;
      const email = email_addresses?.[0]?.email_address;
      const fullName = [first_name, last_name].filter(Boolean).join(' ') || '';

      if (!email) {
        return NextResponse.json({ error: 'No email provided' }, { status: 400 });
      }

      const meta = unsafe_metadata || {};
      const declaredTrack = meta.track || null;
      const age = meta.age || null;

      const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { auth: { persistSession: false } }
      );

      // Check if user already exists
      const { data: existing } = await supabaseAdmin
        .from('users')
        .select('id')
        .eq('clerk_id', id)
        .single();

      if (!existing) {
        // Insert new user with a generated UUID
        const userUuid = crypto.randomUUID();

        // Resolve track_id if a track slug was provided
        let trackId: string | null = null;
        if (declaredTrack) {
          const { data: track } = await supabaseAdmin
            .from('tracks')
            .select('id')
            .eq('slug', declaredTrack)
            .maybeSingle();
          trackId = track?.id ?? null;
        }

        const { error: insertError } = await supabaseAdmin.from('users').insert({
          id: userUuid,
          clerk_id: id,
          email,
          full_name: fullName,
          is_verified: false,
          payment_status: 'unpaid',
          declared_track: declaredTrack,
          age,
        });

        if (insertError) {
          console.error('Error inserting user:', insertError);
          return NextResponse.json({ error: 'Failed to persist user' }, { status: 500 });
        }

        // Create an application record (status = APPLIED)
        const applicationPayload: Record<string, unknown> = {
          user_id: userUuid,
        };
        if (trackId) applicationPayload.track_id = trackId;
        if (declaredTrack) applicationPayload.declared_level = null;

        const { error: appError } = await supabaseAdmin
          .from('applications')
          .insert(applicationPayload);

        if (appError) {
          console.error('Error creating application:', appError);
          // Non-fatal — user is created, just log the error.
        }

        // Send welcome email mentioning the assessment
        const resendKey = process.env.RESEND_API_KEY;
        if (resendKey) {
          const trackLabel = (declaredTrack && TRACK_LABELS[declaredTrack]) || 'your chosen track';
          await sendWelcomeEmail(resendKey, email, first_name || 'there', trackLabel).catch((e) => {
            console.error('Failed to send welcome email:', e);
          });
        }

        // Track signup in PostHog
        try {
          const { PostHog } = await import('posthog-node');
          const posthog = new PostHog(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN!, {
            host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
            flushAt: 1,
            flushInterval: 0,
          });
          posthog.capture({
            distinctId: id,
            event: 'user_signed_up',
            properties: { email, method: 'clerk', track: declaredTrack, age },
          });
          await posthog.shutdown();
        } catch (e) {
          console.error('PostHog tracking error:', e);
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Clerk webhook error:', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
