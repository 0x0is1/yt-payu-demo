'use client';

import React, { useState } from 'react';
import { Alert, Box, Group, Stack, Text, TextInput } from '@mantine/core';
import { IconAlertCircle, IconCheck } from '@tabler/icons-react';
import type { OrderItem } from '../../../context/AdminOrdersContext';
import { Button, Modal, Notify } from '../../../components/ui';
import { neutral } from '../../../styles/tokens';

export function ConfirmUpiModal({
  order,
  onClose,
  onConfirm,
}: {
  order: OrderItem;
  onClose: () => void;
  onConfirm: (orderId: string, upiTxnId: string) => Promise<boolean>;
}) {
  const [txnId, setTxnId] = useState(order.upiTransactionId || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txnId.trim() || txnId.trim().length < 4) {
      setError('Enter a valid UPI Transaction ID / UTR (minimum 4 characters).');
      return;
    }

    setLoading(true);
    setError(null);
    const ok = await onConfirm(order.id, txnId.trim());
    setLoading(false);
    if (ok) {
      Notify.success(`UPI receipt confirmed for ${order.id}`);
      onClose();
    } else {
      setError('Failed to confirm UPI payment.');
      Notify.error('Failed to confirm UPI payment.');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Confirm Manual UPI Payment"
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
            leftSection={<IconCheck size={16} />}
            onClick={handleSubmit}
          >
            Confirm Receipt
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
                Total Receivable: INR {Number(order.totalAmount || order.baseAmount).toFixed(2)}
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
            id="txnId"
            label="UPI Transaction ID / UTR"
            value={txnId}
            onChange={(e) => setTxnId(e.currentTarget.value)}
            placeholder="e.g. UPI-9988776655"
            required
          />
        </Stack>
      </form>
    </Modal>
  );
}
