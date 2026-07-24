'use client';

import React from 'react';
import {
  CreditCard,
  Clock,
  CheckCircle,
  AlertCircle,
  Receipt,
  TrendingUp,
  Calendar,
} from 'lucide-react';
import { useUser } from '@clerk/nextjs';
import { useStudentInvoices } from '@/hooks';
import type { InvoiceItem } from '@/services/api/student/student.types';

/**
 * F4 — Billing & Payments
 * F4.1 Itemized fee breakdown: total tuition, instalment schedule, amounts paid, amount due
 * F4.6 Automated reminders (visual)
 * F4.7 Receipts downloadable
 */

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: currency === 'NGN' ? 'NGN' : currency === 'GHS' ? 'GHS' : 'XOF',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function getStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'paid':
      return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    case 'pending':
      return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    case 'overdue':
      return 'bg-red-500/10 text-red-400 border-red-500/20';
    default:
      return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
  }
}

function getStatusIcon(status: string) {
  switch (status.toLowerCase()) {
    case 'paid':
      return <CheckCircle className="w-4 h-4 text-emerald-400" />;
    case 'pending':
      return <Clock className="w-4 h-4 text-blue-400" />;
    case 'overdue':
      return <AlertCircle className="w-4 h-4 text-red-400" />;
    default:
      return <Receipt className="w-4 h-4 text-slate-400" />;
  }
}

export default function BillingPage() {
  const { user } = useUser();
  const { data: invoices = [] as InvoiceItem[], isLoading } = useStudentInvoices(!!user);

  const totalPaid = invoices
    .filter((inv: InvoiceItem) => inv.status === 'paid')
    .reduce((sum: number, inv: InvoiceItem) => sum + Number(inv.amount), 0);

  const totalPending = invoices
    .filter((inv: InvoiceItem) => inv.status !== 'paid')
    .reduce((sum: number, inv: InvoiceItem) => sum + Number(inv.amount), 0);

  const totalAmount = invoices.reduce((sum: number, inv: InvoiceItem) => sum + Number(inv.amount), 0);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-pulse text-sm font-bold uppercase tracking-widest text-slate-400">
          Loading billing information…
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-panel rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-brand-500/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-brand-400" />
            </div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {totalAmount > 0 ? formatCurrency(totalAmount, invoices[0]?.currency || 'NGN') : '—'}
          </div>
        </div>

        <div className="surface-panel rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Paid</span>
          </div>
          <div className="text-2xl font-bold text-emerald-400">
            {totalPaid > 0 ? formatCurrency(totalPaid, invoices[0]?.currency || 'NGN') : '—'}
          </div>
        </div>

        <div className="surface-panel rounded-xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-blue-400" />
            </div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Pending</span>
          </div>
          <div className="text-2xl font-bold text-blue-400">
            {totalPending > 0 ? formatCurrency(totalPending, invoices[0]?.currency || 'NGN') : '—'}
          </div>
        </div>
      </div>

      {/* Invoice List */}
      <div className="surface-panel rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-white/5">
          <h3 className="text-lg font-bold text-white">Invoice History</h3>
          <p className="text-sm text-slate-400 mt-1">Your fee breakdown and payment records</p>
        </div>

        {invoices.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <Receipt className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-sm">No invoices found yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {invoices.map((invoice: InvoiceItem) => (
              <div
                key={invoice.id}
                className="p-6 flex flex-col sm:flex-row sm:items-center gap-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-4 flex-1">
                  {getStatusIcon(invoice.status)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-white">
                        {invoice.cohortName || 'Tuition Fee'}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getStatusColor(
                          invoice.status
                        )}`}
                      >
                        {invoice.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-400">
                      {invoice.dueDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          Due: {new Date(invoice.dueDate).toLocaleDateString()}
                        </span>
                      )}
                      {invoice.paidAt && (
                        <span className="flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          Paid: {new Date(invoice.paidAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-lg font-bold text-white">
                    {formatCurrency(Number(invoice.amount), invoice.currency)}
                  </div>
                  {invoice.status === 'pending' && (
                    <button className="mt-2 duo-btn duo-btn-primary duo-btn-sm text-xs">
                      <CreditCard className="w-3 h-3 mr-1" />
                      Pay Now
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Payment Policy Note — F4.5 */}
      <div className="surface-panel rounded-xl p-6">
        <h4 className="text-sm font-bold text-white mb-2">Payment Policy</h4>
        <p className="text-xs text-slate-400 leading-relaxed">
          Portal access is granted upon payment of the first installment. Subsequent overdue
          installments will trigger soft-lock reminders but will not interrupt active learning sessions.
          Please keep your payments up to date to maintain full access.
        </p>
      </div>
    </div>
  );
}
