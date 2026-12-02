'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Badge as MantineBadge } from '@mantine/core';

export type BadgeTone =
  | 'success'
  | 'danger'
  | 'warn'
  | 'info'
  | 'purple'
  | 'muted'
  | 'brand';

const TONE_COLOR: Record<BadgeTone, string> = {
  success: 'green',
  danger: 'red',
  warn: 'amber',
  info: 'blue',
  purple: 'grape',
  muted: 'gray',
  brand: 'indigo',
};

export function Badge({
  children,
  tone = 'muted',
  className = '',
  size = 'sm',
  style,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  style?: CSSProperties;
}) {
  return (
    <MantineBadge
      className={className}
      color={TONE_COLOR[tone]}
      variant="filled"
      radius="sm"
      size={size}
      style={{
        flexShrink: 0,
        whiteSpace: 'nowrap',
        maxWidth: 'none',
        ...style,
      }}
      styles={{
        root: {
          flexShrink: 0,
          whiteSpace: 'nowrap',
          maxWidth: 'none',
        },
        label: {
          overflow: 'visible',
          textOverflow: 'clip',
          whiteSpace: 'nowrap',
        },
      }}
    >
      {children}
    </MantineBadge>
  );
}

export function orderStatusTone(status?: string | null): BadgeTone {
  const s = (status || '').toLowerCase();
  if (s === 'paid' || s === 'trial_active') return 'success';
  if (s === 'upi_claimed' || s === 'bank_claimed' || s === 'upi_marked_paid' || s === 'bank_marked_paid' || s === 'attempted') {
    return 'warn';
  }
  if (s === 'expired' || s === 'failed') return 'danger';
  if (s === 'created' || s === 'pending') return 'info';
  return 'muted';
}
