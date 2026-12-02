'use client';

import React from 'react';
import { Box, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconCircleCheck, IconClock, IconSparkles } from '@tabler/icons-react';
import type { OrderData } from '../../../../context/CheckoutContext';
import { Badge, Card } from '../../../../components/ui';
import { neutral, semantic } from '../../../../styles/tokens';

export function PaymentStatusScreen({ order }: { order: OrderData }) {
  const isTrial =
    Boolean(order.isFreeTrial) ||
    order.paymentMethod === 'free_trial' ||
    order.status === 'trial_active';
  const isUpiPending = order.status === 'upi_claimed' || order.status === 'upi_marked_paid';
  const isBankPending = order.status === 'bank_claimed' || order.status === 'bank_marked_paid';
  const isPending = isUpiPending || isBankPending;
  const transactionRef =
    order.razorpayPaymentId || order.upiTransactionId || order.bankReferenceId;
  const gstCharged = isTrial || order.isForeign
    ? 0
    : Math.max(0, Number(order.totalAmount || order.baseAmount) - Number(order.baseAmount || 0));
  const rzpFee = Number(order.razorpayFee || 0);
  const settledTotal = isTrial
    ? 0
    : order.paymentMethod === 'razorpay' || order.isForeign
      ? Number(order.totalAmount || order.baseAmount || 0) + rzpFee
      : Number(order.totalAmount || order.baseAmount || 0);

  const heading = isTrial
    ? 'Free Trial Activated'
    : isUpiPending
      ? 'UPI Payment Submitted'
      : isBankPending
        ? 'Bank Transfer Submitted'
        : 'Payment Successful';

  const badgeLabel = isTrial
    ? 'Trial Active'
    : isPending
      ? 'Verification Pending'
      : 'Paid / Confirmed';

  const subtitle = isTrial
    ? 'Your zero-cost trial membership is now active.'
    : isPending
      ? 'We received your transfer claim. Your administrator is reconciling the transaction reference.'
      : 'Your payment is verified and settled on the merchant ledger.';

  return (
    <Card padding="lg">
      <Stack gap="lg" align="center" ta="center" py="md">
        <ThemeIcon
          size={64}
          radius="md"
          color={isPending ? 'amber' : 'green'}
          variant="filled"
        >
          {isTrial ? (
            <IconSparkles size={32} />
          ) : isPending ? (
            <IconClock size={32} />
          ) : (
            <IconCircleCheck size={32} />
          )}
        </ThemeIcon>

        <Stack gap={6} align="center">
          <Badge tone={isPending ? 'warn' : 'success'} size="md">
            {badgeLabel}
          </Badge>
          <Title order={3} c={neutral.textPrimary} style={{ fontSize: 22 }}>
            {heading}
          </Title>
          <Text size="sm" c={neutral.textMuted} maw={440}>
            {subtitle}
          </Text>
        </Stack>

        <Box
          w="100%"
          p="md"
          style={{
            backgroundColor: neutral.surfaceSubtle,
            border: `1px solid ${neutral.border}`,
            borderRadius: 8,
            textAlign: 'left',
          }}
        >
          <Stack gap="xs">
            <Group justify="space-between">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Order Reference
              </Text>
              <Text size="sm" fw={700} c={neutral.textPrimary}>
                {order.id}
              </Text>
            </Group>
            <Group justify="space-between">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Program Duration
              </Text>
              <Text size="sm" fw={600} c={neutral.textPrimary}>
                {order.programDuration || '1 Month'}
              </Text>
            </Group>
            <Group justify="space-between">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                GST Charged
              </Text>
              <Text size="sm" fw={600} c={neutral.textPrimary}>
                INR {gstCharged.toFixed(2)}
              </Text>
            </Group>
            {(order.isForeign || rzpFee > 0) && !isTrial && (
              <Group justify="space-between">
                <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                  Razorpay Cut (2%)
                </Text>
                <Text size="sm" fw={600} c={neutral.textPrimary}>
                  INR {rzpFee.toFixed(2)}
                </Text>
              </Group>
            )}
            <Group justify="space-between">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Amount Settled
              </Text>
              <Text size="sm" fw={800} c={isPending ? '#b45309' : semantic.onLight.success}>
                INR {settledTotal.toFixed(2)}
              </Text>
            </Group>
            {order.customerName && (
              <Group justify="space-between">
                <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                  Member Name
                </Text>
                <Text size="sm" fw={600} c={neutral.textPrimary}>
                  {order.customerName}
                </Text>
              </Group>
            )}
            {transactionRef && (
              <Group justify="space-between">
                <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                  Transaction Reference
                </Text>
                <Text size="sm" fw={700} c={neutral.textPrimary}>
                  {transactionRef}
                </Text>
              </Group>
            )}
          </Stack>
        </Box>
      </Stack>
    </Card>
  );
}
