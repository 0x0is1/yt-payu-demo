'use client';

import React from 'react';
import { Box, Group, Stack, Text } from '@mantine/core';
import { IconReceiptTax, IconShieldCheck } from '@tabler/icons-react';
import type { OrderData, PricingData } from '../../../../context/CheckoutContext';
import { Badge, Card } from '../../../../components/ui';
import { neutral } from '../../../../styles/tokens';

export function OrderSummarySidebar({
  order,
  pricing,
}: {
  order: OrderData;
  pricing: PricingData | null;
}) {
  const isFree = Boolean(order.isFreeTrial || pricing?.isFreeTrial);
  const isForeign = Boolean(pricing ? pricing.isForeign : order.isForeign);
  const baseAmt = pricing ? pricing.baseAmount : Number(order.baseAmount || 0);
  const taxRate = pricing ? pricing.gstRate : isForeign || isFree ? 0 : Number(order.gstRate || 5);
  const gstAmt = pricing
    ? pricing.gstAmount
    : isForeign || isFree
      ? 0
      : Math.max(0, Number(order.totalAmount || baseAmt) - baseAmt);
  const razorpayFee = pricing ? pricing.razorpayFee : Number(order.razorpayFee || 0);
  const finalPayable = isFree
    ? 0
    : isForeign
      ? pricing?.razorpayTotal ?? baseAmt + razorpayFee
      : pricing?.totalAmount ?? baseAmt + gstAmt;

  const noteText = isFree
    ? 'Zero-cost promotional activation. No payment required.'
    : isForeign
      ? '0% extra GST applies. Fixed 2% Razorpay gateway fee shown above.'
      : 'Zero gateway fee on domestic UPI & direct bank transfers.';

  return (
    <Card padding="md">
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="xs">
            <IconReceiptTax size={18} color="#b45309" />
            <Text fw={700} size="sm" c={neutral.textPrimary}>
              Order Summary
            </Text>
          </Group>
          <Badge tone={isFree ? 'purple' : 'brand'}>{order.programDuration || '1 Month'}</Badge>
        </Group>

        <Box h={1} w="100%" bg={neutral.border} />

        <Stack gap={6}>
          <Group justify="space-between">
            <Text size="xs" c={neutral.textMuted}>
              Order Reference
            </Text>
            <Text size="xs" fw={700} c={neutral.textPrimary}>
              {order.id}
            </Text>
          </Group>
          <Group justify="space-between">
            <Text size="xs" c={neutral.textMuted}>
              Billing Regime
            </Text>
            <Badge tone={isForeign ? 'info' : 'success'}>
              {isForeign ? 'International' : 'India Domestic'}
            </Badge>
          </Group>
          <Group justify="space-between">
            <Text size="sm" c={neutral.textSecondary}>
              Program Fee
            </Text>
            <Text size="sm" fw={600} c={neutral.textPrimary}>
              INR {baseAmt.toFixed(2)}
            </Text>
          </Group>
          <Group justify="space-between">
            <Text size="xs" c={neutral.textMuted}>
              GST Charged ({taxRate}%)
            </Text>
            <Text size="xs" fw={600} c={neutral.textSecondary}>
              {isForeign ? 'INR 0.00 (0% Extra GST)' : `INR ${gstAmt.toFixed(2)}`}
            </Text>
          </Group>
          {isForeign && !isFree && (
            <Group justify="space-between">
              <Text size="xs" c={neutral.textMuted}>
                Fixed Razorpay Cut (2%)
              </Text>
              <Text size="xs" fw={700} c="#b45309">
                INR {razorpayFee.toFixed(2)}
              </Text>
            </Group>
          )}
        </Stack>

        <Box h={1} w="100%" bg={neutral.border} />

        <Group justify="space-between" align="baseline">
          <Text fw={700} size="sm" c={neutral.textPrimary}>
            Payable Total
          </Text>
          <Text fw={800} size="lg" c="#b45309">
            INR {finalPayable.toFixed(2)}
          </Text>
        </Group>

        <Box
          p="xs"
          style={{
            backgroundColor: neutral.surfaceSubtle,
            border: `1px solid ${neutral.border}`,
            borderRadius: 8,
          }}
        >
          <Group gap={6} align="center" wrap="nowrap">
            <IconShieldCheck size={16} color="#16a34a" style={{ flexShrink: 0 }} />
            <Text size="xs" c={neutral.textMuted}>
              {noteText}
            </Text>
          </Group>
        </Box>
      </Stack>
    </Card>
  );
}
