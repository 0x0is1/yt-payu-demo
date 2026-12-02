'use client';

import React, { useState } from 'react';
import { Box, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import {
  IconCheck,
  IconCircleCheck,
  IconCopy,
  IconExternalLink,
  IconPlus,
} from '@tabler/icons-react';
import { Badge, Button, Card, Notify } from '../../components/ui';
import { neutral } from '../../styles/tokens';
import type { GeneratedOrderResult } from './GeneratorForm';

export function GeneratedLinkCard({
  result,
  onReset,
}: {
  result: GeneratedOrderResult | null;
  onReset: () => void;
}) {
  const [copied, setCopied] = useState(false);

  if (!result) {
    return (
      <Card padding="lg">
        <Stack gap="sm" align="flex-start">
          <Badge tone="muted">Ready</Badge>
          <Title order={4} c={neutral.textPrimary}>
            Generated Link Output
          </Title>
          <Text size="sm" c={neutral.textMuted}>
            Submit a payment request on the left to mint an atomic Order ID (`ORD-XXXX`), reserve a paylink token, and distribute the checkout URL.
          </Text>
        </Stack>
      </Card>
    );
  }

  const { order, pricing, paymentLink } = result;
  const expiryLabel = order.expiresAt
    ? new Date(order.expiresAt).toLocaleString()
    : 'No Expiry';
  const gstCharged = pricing
    ? pricing.gstAmount
    : Math.max(0, Number(order.totalAmount || order.baseAmount) - Number(order.baseAmount || 0));
  const rzpFee = pricing ? pricing.razorpayFee : Number(order.razorpayFee || 0);
  const payableTotal = order.isFreeTrial
    ? 0
    : order.isForeign
      ? pricing?.razorpayTotal ?? Number(order.baseAmount) + rzpFee
      : pricing?.totalAmount ?? Number(order.totalAmount || order.baseAmount);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(paymentLink);
      setCopied(true);
      Notify.success('Payment link copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      Notify.error('Copy failed. Select and copy manually.');
    }
  };

  return (
    <Card padding="lg">
      <Stack gap="md">
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="xs">
            <ThemeIcon size={34} radius="md" color="green" variant="filled">
              <IconCircleCheck size={18} />
            </ThemeIcon>
            <Title order={3} c={neutral.textPrimary} style={{ fontSize: 18 }}>
              Payment Link Generated
            </Title>
          </Group>
          <Badge tone="success">Active</Badge>
        </Group>

        <Box
          p="md"
          style={{
            backgroundColor: neutral.surfaceSubtle,
            border: `1px solid ${neutral.border}`,
            borderRadius: 8,
          }}
        >
          <Stack gap={6}>
            <Group justify="space-between" wrap="wrap">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Order Reference
              </Text>
              <Text component="span" fw={700} size="sm" c={neutral.textPrimary}>
                {order.id}
              </Text>
            </Group>
            <Group justify="space-between" wrap="wrap">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Duration
              </Text>
              <Text size="sm" fw={600} c={neutral.textPrimary}>
                {order.programDuration || '1 Month'}
              </Text>
            </Group>
            <Group justify="space-between" wrap="wrap">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Regime
              </Text>
              <Badge tone={order.isForeign ? 'info' : 'brand'}>
                {order.isForeign ? 'Foreign (International)' : 'India (Domestic)'}
              </Badge>
            </Group>
            <Group justify="space-between" wrap="wrap">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Base Amount
              </Text>
              <Text size="sm" fw={700} c={neutral.textPrimary}>
                {order.isFreeTrial ? 'INR 0.00 (Free Trial)' : `INR ${Number(order.baseAmount).toFixed(2)}`}
              </Text>
            </Group>
            <Group justify="space-between" wrap="wrap">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                GST Charged ({order.isFreeTrial || order.isForeign ? 0 : (order.gstRate ?? pricing?.gstRate ?? 5)}%)
              </Text>
              <Text size="sm" fw={600} c={neutral.textPrimary}>
                INR {gstCharged.toFixed(2)}
              </Text>
            </Group>
            {order.isForeign && !order.isFreeTrial && (
              <Group justify="space-between" wrap="wrap">
                <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                  Razorpay Cut (2%)
                </Text>
                <Text size="sm" fw={600} c="#b45309">
                  INR {rzpFee.toFixed(2)}
                </Text>
              </Group>
            )}
            <Group justify="space-between" wrap="wrap">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Customer Payable
              </Text>
              <Text size="sm" fw={800} c="#b45309">
                INR {payableTotal.toFixed(2)}
              </Text>
            </Group>
            <Group justify="space-between" wrap="wrap">
              <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                Expiry
              </Text>
              <Badge tone={order.expiresAt ? 'info' : 'warn'}>{expiryLabel}</Badge>
            </Group>
          </Stack>
        </Box>

        <Box
          p="sm"
          style={{
            backgroundColor: '#fffbeb',
            border: '1px solid #fcd34d',
            borderRadius: 8,
          }}
        >
          <Text size="xs" fw={700} c="#92400e" tt="uppercase" mb={4}>
            Shareable Checkout URL
          </Text>
          <Text
            component="span"
            className="select-all"
            size="sm"
            fw={600}
            c={neutral.textPrimary}
            style={{ wordBreak: 'break-all', display: 'block' }}
          >
            {paymentLink}
          </Text>
        </Box>

        <Group gap="sm" grow>
          <Button
            variant="primary"
            leftSection={copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
            onClick={handleCopy}
          >
            {copied ? 'Copied Link' : 'Copy Link'}
          </Button>
          <Button
            variant="secondary"
            leftSection={<IconExternalLink size={16} />}
            onClick={() => window.open(paymentLink, '_blank', 'noopener,noreferrer')}
          >
            Open Checkout
          </Button>
        </Group>

        <Button variant="ghost" full leftSection={<IconPlus size={16} />} onClick={onReset}>
          Create Another Link
        </Button>
      </Stack>
    </Card>
  );
}
