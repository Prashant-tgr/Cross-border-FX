import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import {
  SITE_URL,
  SITE_NAME,
  SITE_DESCRIPTION,
  organizationSchema,
  websiteSchema,
} from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export const viewport: Viewport = {
  themeColor: '#020617',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: '%s | Cross-Border FX',
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    'cross-border payment software',
    'B2B international payments',
    'FX routing software',
    'FX spread monitoring',
    'international supplier payments',
    'treasury management software',
    'currency conversion optimization',
    'cross-border payment costs',
    'SWIFT vs local payment rails',
    'international business remittance',
  ],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
   return (
    <html lang="en" className="h-full antialiased dark scroll-smooth">
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-100">
        <JsonLd data={[organizationSchema(), websiteSchema()]} />

        {/* Google Analytics 4 */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-3LHSTPD9KB"
          strategy="afterInteractive"
        />

        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-3LHSTPD9KB');
          `}
        </Script>

        {children}
      </body>
    </html>
  );
}
