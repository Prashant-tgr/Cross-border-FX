'use client';

import { usePathname } from 'next/navigation';
import Script from 'next/script';

export function AnalyticsScripts() {
  const pathname = usePathname();
  if (pathname === '/handoff') return null;

  return (
    <>
      <Script src="https://www.googletagmanager.com/gtag/js?id=G-3LHSTPD9KB" strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-3LHSTPD9KB');
        `}
      </Script>
    </>
  );
}
