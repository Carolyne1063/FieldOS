import type { ReactNode } from 'react';
import { AuthProvider } from '../../lib/auth';

export default function SessionLayout({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
