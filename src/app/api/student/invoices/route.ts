import { requireUser, isAuthFailure } from '@/lib/server/auth';
import { ok, fail } from '@/lib/server/response';

export interface InvoiceItem {
  id: string;
  amount: number;
  currency: string;
  dueDate: string | null;
  status: string;
  paidAt: string | null;
  cohortName: string | null;
}

export async function GET() {
  try {
    const ctx = await requireUser();
    if (isAuthFailure(ctx)) return fail(ctx.error, ctx.status);
    const { admin, user } = ctx;

    const { rows } = await admin.query(
      `SELECT i.id, i.amount, i.currency, i.due_date, i.status, i.paid_at, c.name AS cohort_name
       FROM invoices i
       LEFT JOIN cohorts c ON c.id = i.cohort_id
       WHERE i.student_id = $1
       ORDER BY i.created_at DESC`,
      [user.id]
    );

    const invoices: InvoiceItem[] = rows.map((inv) => ({
      id: inv.id,
      amount: inv.amount,
      currency: inv.currency ?? 'NGN',
      dueDate: inv.due_date ?? null,
      status: inv.status,
      paidAt: inv.paid_at ?? null,
      cohortName: inv.cohort_name ?? null,
    }));

    return ok(invoices);
  } catch (err) {
    console.error('Student invoices error:', err);
    return fail('Internal server error', 500);
  }
}