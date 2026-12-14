'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      aria-label="Switch between light and dark theme"
      onClick={() => setTheme(resolvedTheme === 'light' ? 'dark' : 'light')}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-fg"
    >
      <Sun className="theme-icon-sun h-[18px] w-[18px]" aria-hidden="true" />
      <Moon className="theme-icon-moon h-[18px] w-[18px]" aria-hidden="true" />
    </button>
  );
}