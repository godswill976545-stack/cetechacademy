import type { Metadata } from 'next';
import VerifyPage from '@/component/pages/VerifyPage';

export const metadata: Metadata = {
  title: 'Verify Your Account',
  robots: { index: false, follow: false },
};

export default function Verify() {
  return <VerifyPage />;
}
