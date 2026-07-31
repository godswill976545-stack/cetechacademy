import type { Metadata } from 'next';
import { Suspense } from 'react';
import AuthPage from '@/component/pages/AuthPage';

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in to your CeTech Academy account and continue your journey to mastery.',
  alternates: { canonical: '/login' },
};

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <AuthPage type="login" />
    </Suspense>
  );
}
