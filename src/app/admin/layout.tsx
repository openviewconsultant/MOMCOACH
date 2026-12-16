import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Administración | The Mom Coach',
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
