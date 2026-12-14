'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useState, type InputHTMLAttributes, type KeyboardEvent } from 'react';
import { TextField } from './ui';

export function PasswordField({
  onKeyDown,
  onKeyUp,
  onBlur,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  invalid?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  function track(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState('CapsLock'));
  }

  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      warning={capsLock ? 'Caps Lock is on' : undefined}
      onKeyDown={(e) => {
        track(e);
        onKeyDown?.(e);
      }}
      onKeyUp={(e) => {
        track(e);
        onKeyUp?.(e);
      }}
      onBlur={(e) => {
        setCapsLock(false);
        onBlur?.(e);
      }}
      trailing={
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted transition-colors hover:text-fg"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}