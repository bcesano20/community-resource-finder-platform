import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return <main className="mx-auto flex min-h-screen flex-col">{children}</main>;
}
