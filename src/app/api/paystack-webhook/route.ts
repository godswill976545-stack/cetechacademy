import { getPool } from '@/lib/neon/server';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const signature = req.headers.get('x-paystack-signature');
    const secret = process.env.PAYSTACK_SECRET;

    const body = await req.text();

    if (!secret) {
      console.error('PAYSTACK_SECRET is not configured');
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    if (!signature) {
      return NextResponse.json({ error: 'Missing signature header' }, { status: 401 });
    }

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-512' },
      false,
      ['verify']
    );
    const expectedSignature = Array.from(
      new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(body)))
    ).map(b => b.toString(16).padStart(2, '0')).join('');

    if (signature !== expectedSignature) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const payload = JSON.parse(body);

    if (payload.event === 'charge.success') {
      const reference = payload.data.reference;
      const status = payload.data.status;
      const email = payload.data.customer?.email;

      if (reference && email && status === 'success') {
        const pool = getPool();

        const userResult = await pool.query(
          'SELECT id FROM users WHERE email = $1',
          [email]
        );

        if (userResult.rows.length > 0) {
          await pool.query(
            'UPDATE users SET payment_status = $1 WHERE id = $2',
            ['paid', userResult.rows[0].id]
          );
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}