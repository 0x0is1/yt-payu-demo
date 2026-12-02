'use client';

import React, { useState } from 'react';
import { Alert, Box, Group, Stack, Text, TextInput } from '@mantine/core';
import { IconAlertCircle, IconBuildingBank } from '@tabler/icons-react';
import type { OrderItem } from '../../../context/AdminOrdersContext';
import { Button, Modal, Notify } from '../../../components/ui';
import { neutral } from '../../../styles/tokens';

export function ConfirmBankModal({
  order,
  onClose,
  onConfirm,
}: {
  order: OrderItem;
  onClose: () => void;
  onConfirm: (orderId: string, bankReferenceId: string) => Promise<boolean>;
}) {
  const [bankRefId, setBankRefId] = useState(order.bankReferenceId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankRefId.trim() || bankRefId.trim().length < 4) {
      setError('Enter a valid NEFT / IMPS / RTGS UTR reference (minimum 4 characters).');
      return;
    }

    setLoading(true);
    setError(null);
    const ok = await onConfirm(order.id, bankRefId.trim());
    setLoading(false);
    if (ok) {
      Notify.success(`Bank transfer verified for ${order.id}`);
      onClose();
    } else {
      setError('Failed to verify bank transfer.');
      Notify.error('Failed to verify bank transfer.');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Confirm Direct Bank Transfer"
      size="sm"
      footer={
        <Group gap="xs">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="success"
            loading={loading}
            leftSection={<IconBuildingBank size={16} />}
            onClick={handleSubmit}
          >
            Confirm Bank Settlement
          </Button>
        </Group>
      }
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <Box
            p="sm"
            style={{
              backgroundColor: neutral.surfaceSubtle,
              border: `1px solid ${neutral.border}`,
              borderRadius: 8,
            }}
          >
            <Stack gap={4}>
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Order Reference: {order.id}
              </Text>
              <Text size="sm" fw={700} c={neutral.textPrimary}>
                Transfer Amount: INR {Number(order.totalAmount || order.baseAmount).toFixed(2)}
              </Text>
              <Text size="xs" c={neutral.textSecondary}>
                Customer: {order.customerName || 'Guest Member'}
              </Text>
            </Stack>
          </Box>

          {error && (
            <Alert color="red" variant="light" icon={<IconAlertCircle size={16} />}>
              {error}
            </Alert>
          )}

          <TextInput
            id="bankRefId"
            label="Bank Transfer UTR / Reference ID"
            value={bankRefId}
            onChange={(e) => setBankRefId(e.currentTarget.value)}
            placeholder="e.g. NEFT20261202001122"
            required
          />
        </Stack>
      </form>
    </Modal>
  );
}
