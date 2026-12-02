'use client';

import type { MouseEventHandler, ReactNode } from 'react';
import { ActionIcon, Tooltip } from '@mantine/core';

export function IconButton({
  label,
  icon,
  onClick,
  tone = 'gray',
  variant = 'subtle',
  disabled = false,
}: {
  label: string;
  icon: ReactNode;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  tone?: string;
  variant?: 'subtle' | 'filled' | 'light' | 'default';
  disabled?: boolean;
}) {
  return (
    <Tooltip label={label} withinPortal={false}>
      <ActionIcon
        aria-label={label}
        color={tone}
        variant={variant}
        onClick={onClick}
        disabled={disabled}
        radius="md"
        style={{ minWidth: 44, minHeight: 44 }}
      >
        {icon}
      </ActionIcon>
    </Tooltip>
  );
}
