import type { Metadata } from 'next';
import AboutPage from '@/component/pages/AboutPage';

export const metadata: Metadata = {
  title: 'About',
  description:
    'CeTech Academy forges the next generation of African digital architects through tactile, project-driven mastery and elite mentorship.',
  alternates: { canonical: '/about' },
};

export default function Page() {
  return <AboutPage />;
}
