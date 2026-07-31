'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useSignUp, useSignIn } from '@clerk/nextjs';
import { signupSchema, loginSchema, TRACKS } from '@/utils/validationSchema';
import * as yup from 'yup';
import Aurora from '@/component/elements/Aurora';

type FieldErrors = Partial<Record<'firstName' | 'lastName' | 'email' | 'password' | 'track' | 'age', string>>;

function clerkErrorMessage(error: unknown, fallback = 'Authentication failed'): string {
  const e = error as { message?: string; longMessage?: string; errors?: { message?: string; longMessage?: string }[] };
  return (
    e?.longMessage || e?.message || e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || fallback
  );
}

function generateSecurePassword(): string {
  return crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
}

export default function AuthPage({ type }: { type: 'login' | 'signup' }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSignup = type === 'signup';

  // State
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [track, setTrack] = useState('');
  const [age, setAge] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ message: '', type: '' });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const { signUp } = useSignUp();
  const { signIn } = useSignIn();

  // Autofill track from URL query param (e.g. /signup?track=webeng)
  useEffect(() => {
    if (isSignup) {
      const t = searchParams.get('track');
      if (t && TRACKS.some((tk) => tk.value === t)) {
        setTrack(t);
      }
    }
  }, [searchParams, isSignup]);

  const validate = async (): Promise<boolean> => {
    try {
      if (isSignup) {
        await signupSchema.validate(
          { firstName, lastName, email, track, age: age === '' ? undefined : Number(age) },
          { abortEarly: false }
        );
      } else {
        await loginSchema.validate({ email, password }, { abortEarly: false });
      }
      setFieldErrors({});
      return true;
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const errs: FieldErrors = {};
        err.inner.forEach((e) => {
          if (e.path && !errs[e.path as keyof FieldErrors]) {
            errs[e.path as keyof FieldErrors] = e.message;
          }
        });
        setFieldErrors(errs);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setFeedback({ message: '', type: '' });

    if (!(await validate())) return;

    setLoading(true);
    try {
      if (isSignup) {
        if (!signUp) throw new Error('Auth is still loading, please retry.');

        const generatedPassword = generateSecurePassword();

        const { error: createErr } = await signUp.password({
          emailAddress: email.trim(),
          password: generatedPassword,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          unsafeMetadata: {
            track,
            age: age === '' ? null : Number(age),
          },
        });
        if (createErr) {
          setFeedback({ message: clerkErrorMessage(createErr), type: 'error' });
          return;
        }

        const { error: sendErr } = await signUp.verifications.sendEmailCode();
        if (sendErr) {
          setFeedback({ message: clerkErrorMessage(sendErr, 'Failed to send verification code'), type: 'error' });
          return;
        }

        router.push('/verify');
        return;
      }

      if (!signIn) throw new Error('Auth is still loading, please retry.');

      const { error: signInErr } = await signIn.password({
        identifier: email.trim(),
        password,
      });
      if (signInErr) {
        setFeedback({ message: clerkErrorMessage(signInErr), type: 'error' });
        return;
      }

      if (signIn.status === 'complete') {
        await signIn.finalize({ navigate: () => router.push('/portal') });
        return;
      }

      setFeedback({ message: 'Additional verification required. Check your email.', type: 'error' });
    } catch (error: unknown) {
      setFeedback({ message: clerkErrorMessage(error), type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-950 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none z-0 opacity-70">
        <Aurora colorStops={['#020617', '#007bff', '#00d2ff']} amplitude={1.0} blend={0.5} />
      </div>

      <div className="relative z-10 w-full max-w-md animate-slide-up">
        <div className="text-center mb-10">
          <Link href="/" className="inline-block group mb-6">
            <Image src="/images/png/logo.png" alt="CeTech Academy" width={100} height={100} className="h-20 w-auto transition-transform duration-500 group-hover:scale-110" />
          </Link>
          <h1 className="text-3xl font-bold text-white mb-2">{isSignup ? 'Get Started' : 'Welcome Back'}</h1>
          <p className="text-slate-400">{isSignup ? 'Join the elite forge of digital architects' : 'Continue your journey to mastery'}</p>
        </div>

        <div className="glass-panel rounded-3xl p-8 border-brand-500/20 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {isSignup ? (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">First Name</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="input-field w-full px-5 py-4 rounded-2xl"
                      placeholder="John"
                      autoComplete="given-name"
                    />
                    {fieldErrors.firstName && <p className="text-red-400 text-xs mt-2 ml-1">{fieldErrors.firstName}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Last Name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="input-field w-full px-5 py-4 rounded-2xl"
                      placeholder="Doe"
                      autoComplete="family-name"
                    />
                    {fieldErrors.lastName && <p className="text-red-400 text-xs mt-2 ml-1">{fieldErrors.lastName}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field w-full px-5 py-4 rounded-2xl"
                    placeholder="name@example.com"
                    autoComplete="email"
                  />
                  {fieldErrors.email && <p className="text-red-400 text-xs mt-2 ml-1">{fieldErrors.email}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Track</label>
                  <select
                    value={track}
                    onChange={(e) => setTrack(e.target.value)}
                    className="input-field w-full px-5 py-4 rounded-2xl bg-brand-950/60 border border-brand-500/20 text-white focus:border-accent-400 outline-none transition-all"
                  >
                    <option value="" disabled>Select a track</option>
                    {TRACKS.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                  {fieldErrors.track && <p className="text-red-400 text-xs mt-2 ml-1">{fieldErrors.track}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Age (optional)</label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="input-field w-full px-5 py-4 rounded-2xl"
                    placeholder="18"
                    autoComplete="bday-year"
                    min="13"
                    max="120"
                  />
                  {fieldErrors.age && <p className="text-red-400 text-xs mt-2 ml-1">{fieldErrors.age}</p>}
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field w-full px-5 py-4 rounded-2xl"
                    placeholder="name@example.com"
                    autoComplete="email"
                  />
                  {fieldErrors.email && <p className="text-red-400 text-xs mt-2 ml-1">{fieldErrors.email}</p>}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-field w-full px-5 py-4 rounded-2xl"
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                  {fieldErrors.password && <p className="text-red-400 text-xs mt-2 ml-1">{fieldErrors.password}</p>}
                </div>
              </>
            )}

            <div id="clerk-captcha" className="clerk-captcha" />

            <button
              type="submit"
              disabled={loading}
              className={`duo-btn duo-btn-primary w-full py-4 text-base ${feedback.type === 'error' ? 'error' : ''}`}
            >
              {loading ? 'Processing…' : isSignup ? 'Create Account' : 'Sign In'}
            </button>

            {feedback.message && (
              <div className={`auth-feedback visible ${feedback.type}`}>{feedback.message}</div>
            )}
          </form>

          <div className="mt-8 pt-8 border-t border-slate-800 text-center">
            <p className="text-slate-500 text-sm">
              {isSignup ? 'Already have an account?' : "Don't have an account?"}
              <Link href={isSignup ? '/login' : '/signup'} className="text-brand-400 font-bold ml-2 hover:text-brand-300 transition-colors">
                {isSignup ? 'Sign In' : 'Get Started'}
              </Link>
            </p>
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link href="/" className="text-slate-500 text-sm hover:text-slate-300 transition-colors">Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
