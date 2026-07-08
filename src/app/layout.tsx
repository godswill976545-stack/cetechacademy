import '@/styles/globals.css';
import type { Metadata } from 'next';
import { Inter, Space_Grotesk, Roboto_Flex } from 'next/font/google';
import { ClerkProvider } from '@clerk/nextjs';
import StyledJsxRegistry from '@/lib/registry';
import QueryProvider from '@/providers/QueryProvider';
import PostHogProvider from '@/providers/PostHogProvider';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const robotoFlex = Roboto_Flex({
  subsets: ['latin'],
  variable: '--font-roboto-flex',
  display: 'swap',
  axes: ['opsz', 'wght'] as any,
  // Only used by the desktop-only VariableProximity hover effect, so don't
  // preload this large variable font on the critical path (esp. on mobile).
  preload: false,
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://cetechacademy.com';
const SITE_DESCRIPTION =
  'CeTech Academy is a forge for digital craftsmanship — practical, project-driven training in UI/UX, web engineering, data, AI and growth marketing for Africa’s next generation of digital professionals.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'CeTech Academy — Master the Digital Craft',
    template: '%s | CeTech Academy',
  },
  description: SITE_DESCRIPTION,
  applicationName: 'CeTech Academy',
  keywords: [
    'CeTech Academy',
    'tech education Nigeria',
    'UI/UX design course',
    'web development bootcamp',
    'digital marketing training',
    'data analytics course',
    'AI automation training',
    'learn to code Africa',
  ],
  authors: [{ name: 'CeTech Academy' }],
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'CeTech Academy',
    title: 'CeTech Academy — Master the Digital Craft',
    description: SITE_DESCRIPTION,
    images: [{ url: '/images/png/hero_coding.png', width: 1200, height: 630, alt: 'CeTech Academy' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CeTech Academy — Master the Digital Craft',
    description: SITE_DESCRIPTION,
    images: ['/images/png/hero_coding.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  icons: { icon: '/favicon.png', shortcut: '/favicon.png', apple: '/favicon.png' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable} ${robotoFlex.variable}`} suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'EducationalOrganization',
              name: 'CeTech Academy',
              url: SITE_URL,
              logo: `${SITE_URL}/images/png/logo.png`,
              description: SITE_DESCRIPTION,
              sameAs: ['https://www.facebook.com/share/1JBgGiieXV/'],
            }).replace(/</g, '\\u003c'),
          }}
        />
        <ClerkProvider>
          <QueryProvider>
            <PostHogProvider>
              <StyledJsxRegistry>
                {children}
              </StyledJsxRegistry>
            </PostHogProvider>
          </QueryProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
