'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowLeft, CheckCircle } from 'lucide-react';
import { useSignUp } from '@clerk/nextjs';
import Aurora from '@/component/elements/Aurora';

const RESEND_COOLDOWN = 30; // seconds

function clerkErrorMessage(error: unknown, fallback = 'Verification failed'): string {
  const e = error as { message?: string; longMessage?: string; errors?: { message?: string; longMessage?: string }[] };
  return (
    e?.longMessage || e?.message || e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || fallback
  );
}

export default function VerifyPage() {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN);
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  const [showSuccess, setShowSuccess] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();

  const { signUp } = useSignUp();

  // If there's no in-progress sign-up (e.g. hard refresh cleared it), bounce back.
  useEffect(() => {
    if (signUp && !signUp.emailAddress && signUp.status !== 'complete') {
      router.replace('/signup');
    }
  }, [signUp, router]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Resend cooldown countdown.
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...code];
    next[index] = digit;
    setCode(next);
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const chars = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6).split('');
    const next = [...code];
    chars.forEach((c, i) => { if (i < 6) next[i] = c; });
    setCode(next);
    inputRefs.current[Math.min(chars.length, 5)]?.focus();
  };

  const handleVerify = useCallback(async () => {
    const fullCode = code.join('');
    if (fullCode.length !== 6 || loading || !signUp) return;

    setLoading(true);
    setFeedback({ message: '', type: '' });
    try {
      const { error } = await signUp.verifications.verifyEmailCode({ code: fullCode });
      if (error) {
        setFeedback({ message: clerkErrorMessage(error), type: 'error' });
        setCode(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
        return;
      }

      if (signUp.status === 'complete') {
        // Acknowledge registration: show success modal instead of redirecting to portal.
        // The clerk-webhook handles creating the Supabase user and sending the welcome email.
        setShowSuccess(true);
        return;
      }
      setFeedback({ message: 'Could not verify. Please try again.', type: 'error' });
    } catch (error: unknown) {
      setFeedback({ message: clerkErrorMessage(error), type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [code, loading, signUp]);

  // Auto-submit once all 6 digits are entered.
  useEffect(() => {
    if (code.every((d) => d !== '')) handleVerify();
  }, [code, handleVerify]);

  const handleResend = async () => {
    if (cooldown > 0 || resending || !signUp) return;
    setResending(true);
    setFeedback({ message: '', type: '' });
    try {
      const { error } = await signUp.verifications.sendEmailCode();
      if (error) {
        setFeedback({ message: clerkErrorMessage(error, 'Failed to resend code.'), type: 'error' });
        return;
      }
      setFeedback({ message: 'A new verification code has been sent to your email.', type: 'success' });
      setCooldown(RESEND_COOLDOWN);
    } finally {
      setResending(false);
    }
  };

  const handleDone = () => {
    router.push('/');
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-brand-950 relative overflow-hidden">
        <div className="fixed inset-0 pointer-events-none z-0 opacity-70">
          <Aurora colorStops={['#020617', '#007bff', '#00d2ff']} amplitude={1.0} blend={0.5} />
        </div>

        <div className="relative z-10 max-w-md w-full text-center animate-slide-up">
          <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-6 text-emerald-400 border border-emerald-500/20">
            <CheckCircle className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-4">Registration Successful!</h1>
          <p className="text-slate-400 mb-2">
            Thanks for joining CeTech Academy. Your account has been created and a confirmation email has been sent to your inbox.
          </p>
          <p className="text-slate-400 mb-8">
            You will receive an email shortly with details about the next steps — including the assessment you'll need to complete before proceeding.
          </p>
          <button
            onClick={handleDone}
            className="duo-btn duo-btn-primary w-full py-4 text-base"
          >
            Done
          </button>
          <div className="mt-6">
            <button
              onClick={() => window.location.reload()}
              className="text-slate-500 text-sm hover:text-slate-300 transition-colors"
            >
              Back to Homepage
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-brand-950 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none z-0 opacity-70">
        <Aurora colorStops={['#020617', '#007bff', '#00d2ff']} amplitude={1.0} blend={0.5} />
      </div>

      <div className="relative z-10 max-w-md w-full text-center">
        <div className="mb-12 animate-slide-up">
          <div className="w-20 h-20 rounded-3xl bg-brand-500/10 flex items-center justify-center mx-auto mb-6 text-brand-400 border border-brand-500/20 shadow-inner">
            <ShieldCheck className="w-10 h-10" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-4 font-heading">Verify Your Account</h1>
          <p className="text-slate-400">We've sent a 6-digit verification code to your email. Enter it below to gain access.</p>
        </div>

        <div className="glass-panel p-8 rounded-[2.5rem] border-brand-500/20 shadow-2xl animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <div className="flex justify-center gap-3 mb-10" onPaste={handlePaste}>
            {code.map((digit, i) => (
              <input
                key={i}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                ref={(el) => { inputRefs.current[i] = el; }}
                className="otp-input w-12 h-16 text-center text-2xl font-bold rounded-2xl bg-brand-950/60 border border-brand-500/20 text-white focus:border-accent-400 focus:shadow-[0_0_15px_rgba(0,210,255,0.3)] outline-none transition-all"
                disabled={loading}
              />
            ))}
          </div>

          {feedback.message && (
            <div className={`mb-4 p-3 rounded-xl text-sm ${feedback.type === 'error' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-green-500/10 text-green-400 border border-green-500/20'}`}>
              {feedback.message}
            </div>
          )}

          <button
            onClick={handleVerify}
            disabled={loading || code.some((d) => !d)}
            className="duo-btn duo-btn-lg duo-btn-primary w-full mb-6"
          >
            {loading ? 'Verifying…' : 'Verify Identity'}
          </button>

          <p className="text-slate-500 text-sm mb-6">
            Didn&apos;t receive the code?
            <button
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              className="text-brand-400 hover:text-brand-300 font-bold underline underline-offset-4 transition-colors ml-1 disabled:no-underline disabled:text-slate-600 disabled:cursor-not-allowed"
            >
              {resending ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Code'}
            </button>
          </p>

          <div className="pt-6 border-t border-brand-500/10">
            <Link href="/" className="text-slate-500 hover:text-white text-xs transition-colors flex items-center justify-center gap-2">
              <ArrowLeft className="w-3 h-3" />
              Back to Homepage / Start Over
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
