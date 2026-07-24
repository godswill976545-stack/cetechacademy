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

    const { data, error } = await admin
      .from('invoices')
      .select(`
        id, amount, currency, due_date, status, paid_at,
        cohorts ( name )
      `)
      .eq('student_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Invoices fetch error:', error);
      return fail('Failed to load invoices', 500);
    }

    const invoices: InvoiceItem[] = (data || []).map((inv) => ({
      id: inv.id,
      amount: inv.amount,
      currency: inv.currency ?? 'NGN',
      dueDate: inv.due_date ?? null,
      status: inv.status,
      paidAt: inv.paid_at ?? null,
      cohortName: (inv.cohorts as { name?: string } | null)?.name ?? null,
    }));

    return ok(invoices);
  } catch (err) {
    console.error('Student invoices error:', err);
    return fail('Internal server error', 500);
  }
}
