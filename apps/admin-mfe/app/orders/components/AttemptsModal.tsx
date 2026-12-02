'use client';

import React from 'react';
import Link from 'next/link';
import { Box, Group, Stack, Text } from '@mantine/core';
import { IconArrowUpRight } from '@tabler/icons-react';
import type { OrderItem } from '../../../context/AdminOrdersContext';
import { Badge, Button, EmptyState, Modal, orderStatusTone } from '../../../components/ui';
import { neutral } from '../../../styles/tokens';

export function AttemptsModal({
  order,
  onClose,
}: {
  order: OrderItem;
  onClose: () => void;
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title={`Payment Attempts — ${order.id}`}
      size="md"
      footer={
        <Group gap="xs">
          <Link href={`/orders/${order.id}`} style={{ textDecoration: 'none' }} onClick={onClose}>
            <Button variant="primary" rightSection={<IconArrowUpRight size={16} />}>
              Full Order & Saga Viewer
            </Button>
          </Link>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </Group>
      }
    >
      {order.attempts.length === 0 ? (
        <EmptyState
          title="No payment attempts recorded yet"
          description="Payment gateway initializations, manual UPI claims, and NEFT transfers will appear here in chronological order."
        />
      ) : (
        <Stack gap="sm">
          {order.attempts.map((attempt) => (
            <Box
              key={attempt.id}
              p="sm"
              style={{
                backgroundColor: neutral.surfaceSubtle,
                border: `1px solid ${neutral.border}`,
                borderRadius: 8,
              }}
            >
              <Group justify="space-between" align="center" wrap="wrap" mb={4}>
                <Group gap="xs">
                  <Text fw={700} size="sm" tt="uppercase" c={neutral.textPrimary}>
                    {attempt.platform}
                  </Text>
                  <Badge tone={orderStatusTone(attempt.status)}>{attempt.status}</Badge>
                </Group>
                <Text size="xs" c={neutral.textMuted}>
                  {new Date(attempt.createdAt).toLocaleString()}
                </Text>
              </Group>
              {attempt.referenceData && (
                <Text size="xs" c={neutral.textSecondary} style={{ wordBreak: 'break-all' }}>
                  Ref: {attempt.referenceData}
                </Text>
              )}
            </Box>
          ))}
        </Stack>
      )}
    </Modal>
  );
}
