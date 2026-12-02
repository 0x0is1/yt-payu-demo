'use client';

import type { CSSProperties, MouseEventHandler, ReactNode } from 'react';
import { Button as MantineButton } from '@mantine/core';
import { neutral } from '../../styles/tokens';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'subtle' | 'default';
type Size = 'xs' | 'sm' | 'md' | 'lg';

const VARIANT_PROPS: Record<Variant, { color: string; variant: string }> = {
  primary: { color: 'amber', variant: 'filled' },
  secondary: { color: 'gray', variant: 'default' },
  default: { color: 'gray', variant: 'default' },
  ghost: { color: 'gray', variant: 'subtle' },
  subtle: { color: 'gray', variant: 'subtle' },
  danger: { color: 'red', variant: 'filled' },
  success: { color: 'green', variant: 'filled' },
};

export function Button({
  children,
  variant = 'secondary',
  size = 'sm',
  full = false,
  className = '',
  disabled,
  onClick,
  type = 'button',
  leftSection,
  rightSection,
  loading,
  title,
  style,
}: {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  full?: boolean;
  className?: string;
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  type?: 'button' | 'submit' | 'reset';
  leftSection?: ReactNode;
  rightSection?: ReactNode;
  loading?: boolean;
  title?: string;
  style?: CSSProperties;
}) {
  const { color, variant: mv } = VARIANT_PROPS[variant];
  const isNeutral = variant === 'secondary' || variant === 'default' || variant === 'ghost' || variant === 'subtle';

  return (
    <MantineButton
      className={className}
      color={color}
      variant={mv}
      size={size}
      radius="md"
      fullWidth={full}
      disabled={disabled}
      loading={loading}
      onClick={onClick}
      type={type}
      leftSection={leftSection}
      rightSection={rightSection}
      title={title}
      style={{
        minHeight: size === 'xs' ? 36 : 44,
        fontWeight: 600,
        color: isNeutral ? neutral.textPrimary : '#ffffff',
        ...style,
      }}
    >
      {children}
    </MantineButton>
  );
}
