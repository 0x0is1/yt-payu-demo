'use client';

import { modals } from '@mantine/modals';
import { Text } from '@mantine/core';
import { neutral } from '../../styles/tokens';

export function confirmAction({
  title,
  message,
  danger = false,
  confirmLabel = 'Confirm',
  onConfirm,
}: {
  title: string;
  message: string;
  danger?: boolean;
  confirmLabel?: string;
  onConfirm: () => void;
}) {
  modals.openConfirmModal({
    title,
    withinPortal: false,
    children: (
      <Text size="sm" c={neutral.textSecondary}>
        {message}
      </Text>
    ),
    labels: { confirm: confirmLabel, cancel: 'Cancel' },
    confirmProps: {
      color: danger ? 'red' : 'amber',
      style: { minHeight: 44, fontWeight: 600 },
    },
    cancelProps: {
      style: { minHeight: 44, fontWeight: 600 },
    },
    onConfirm,
    zIndex: 1000,
  });
}
