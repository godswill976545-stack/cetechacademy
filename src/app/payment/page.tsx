import type { Metadata } from 'next';
import PaymentPage from '@/component/pages/PaymentPage';

export const metadata: Metadata = {
  title: 'Complete Enrollment',
  description: 'Securely complete your CeTech Academy enrollment.',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PaymentPage />;
}
