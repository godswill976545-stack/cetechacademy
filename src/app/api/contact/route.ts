import { ok, fail } from '@/lib/server/response';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Escape a string for safe interpolation into HTML text/attribute contexts. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(req: Request) {
  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return fail('Invalid request body', 400);
    }

    const { name, email, program } = (body || {}) as {
      name?: unknown;
      email?: unknown;
      program?: unknown;
    };

    if (typeof name !== 'string' || name.trim().length < 2 || name.length > 100) {
      return fail('Invalid name', 400);
    }
    if (typeof email !== 'string' || !EMAIL_RE.test(email.trim()) || email.length > 254) {
      return fail('Invalid email address', 400);
    }
    if (typeof program !== 'string' || program.trim().length < 2 || program.length > 100) {
      return fail('Invalid program', 400);
    }

    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'CeTech Academy <info@cetechacademy.com>',
          to: ['info@cetechacademy.com'],
          reply_to: email.trim(),
          subject: `New Inquiry: ${escapeHtml(program.trim())}`,
          html: `
            <div style="font-family:sans-serif;padding:40px;">
              <h2>New Contact Form Submission</h2>
              <p><strong>Name:</strong> ${escapeHtml(name.trim())}</p>
              <p><strong>Email:</strong> ${escapeHtml(email.trim())}</p>
              <p><strong>Program:</strong> ${escapeHtml(program.trim())}</p>
            </div>`,
        }),
      });

      if (!res.ok) {
        console.error('Resend error:', res.status, await res.text());
        return fail('Failed to submit inquiry. Please try again later.', 502);
      }
    }

    return ok({ message: 'Inquiry submitted successfully' }, 201);
  } catch (err) {
    console.error('Contact route error:', err);
    return fail('Internal server error', 500);
  }
}
