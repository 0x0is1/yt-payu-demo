'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Paper } from '@mantine/core';
import { neutral, semantic } from '../../styles/tokens';

type Padding = 'none' | 'sm' | 'md' | 'lg';
type Variant = 'default' | 'flat' | 'alert-danger' | 'alert-warn' | 'alert-success' | 'alert-info';

const PAD: Record<Padding, number> = { none: 0, sm: 12, md: 16, lg: 24 };
const ACCENT: Record<Exclude<Variant, 'default' | 'flat'>, { border: string; bg: string }> = {
  'alert-danger': { border: '#fca5a5', bg: semantic.dangerLight },
  'alert-warn': { border: '#fcd34d', bg: semantic.warningLight },
  'alert-success': { border: '#86efac', bg: semantic.successLight },
  'alert-info': { border: '#93c5fd', bg: semantic.infoLight },
};

export function Card({
  children,
  padding = 'md',
  variant = 'default',
  className = '',
  style,
  onClick,
}: {
  children: ReactNode;
  padding?: Padding;
  variant?: Variant;
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}) {
  const alertStyle = variant !== 'default' && variant !== 'flat' ? ACCENT[variant] : undefined;

  return (
    <Paper
      className={className}
      withBorder={variant !== 'flat'}
      radius="md"
      shadow={variant === 'flat' ? undefined : 'xs'}
      style={{
        borderColor: alertStyle ? alertStyle.border : neutral.border,
        backgroundColor: alertStyle ? alertStyle.bg : neutral.surface,
        cursor: onClick ? 'pointer' : undefined,
        ...style,
      }}
      p={PAD[padding]}
      onClick={onClick}
    >
      {children}
    </Paper>
  );
}
