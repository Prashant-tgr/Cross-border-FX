import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Treasury Routing Workspace',
  description:
    'Authenticated cross-border FX routing workspace, multi-rail spread matrix, commercial supplier directory, and transfer audit dashboard.',
  alternates: {
    canonical: `${SITE_URL}/app`,
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function WorkspaceLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
