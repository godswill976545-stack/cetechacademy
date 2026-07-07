import type { Metadata } from 'next';
import AuthPage from '@/component/pages/AuthPage';

export const metadata: Metadata = {
  title: 'Create Account',
  description: 'Join CeTech Academy — the elite forge of digital architects.',
  alternates: { canonical: '/signup' },
};

export default function SignupPage() {
  return <AuthPage type="signup" />;
}
