'use client';

import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Group,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core';
import {
  IconAlertCircle,
  IconArrowRight,
  IconGlobe,
  IconMapPin,
  IconReceiptTax,
  IconUserCheck,
} from '@tabler/icons-react';
import type { OrderData, PricingData } from '../../../../context/CheckoutContext';
import { Badge, Button, Card } from '../../../../components/ui';
import { neutral } from '../../../../styles/tokens';

export function CustomerPrefillForm({
  order,
  pricing,
  initialName,
  initialEmail,
  onForeignChange,
  onContinue,
}: {
  order: OrderData;
  pricing: PricingData | null;
  initialName: string;
  initialEmail: string;
  onForeignChange: (isForeign: boolean) => Promise<void>;
  onContinue: (name: string, email: string, isForeign: boolean) => Promise<boolean>;
}) {
  const [name, setName] = useState(initialName || order.customerName || '');
  const [email, setEmail] = useState(initialEmail || order.customerEmail || '');
  const [isForeign, setIsForeign] = useState(
    Boolean(pricing?.isForeign ?? order.isForeign)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pricing) {
      setIsForeign(Boolean(pricing.isForeign));
    }
  }, [pricing]);

  const handleRegimeSwitch = async (foreignVal: boolean) => {
    setIsForeign(foreignVal);
    await onForeignChange(foreignVal);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your full name to continue.');
      return;
    }
    setError(null);
    setBusy(true);
    const ok = await onContinue(name.trim(), email.trim(), isForeign);
    setBusy(false);
    if (!ok) {
      setError('Could not save your details. Please try again.');
    }
  };

  const baseAmt = pricing ? pricing.baseAmount : Number(order.baseAmount || 0);
  const gstRate = pricing ? pricing.gstRate : Number(order.gstRate || 5);
  const gstAmt = pricing ? pricing.gstAmount : isForeign || order.isFreeTrial ? 0 : Math.round(baseAmt * gstRate) / 100;
  const rzpFee = pricing ? pricing.razorpayFee : Math.round(baseAmt * 0.02 * 100) / 100;
  const payable = order.isFreeTrial
    ? 0
    : isForeign
      ? pricing?.razorpayTotal ?? baseAmt + rzpFee
      : pricing?.totalAmount ?? baseAmt + gstAmt;

  return (
    <Card padding="lg">
      <Stack gap="lg">
        <Group justify="space-between" align="flex-start" wrap="wrap">
          <Group gap="sm">
            <ThemeIcon size={40} radius="md" color="amber" variant="light">
              <IconUserCheck size={20} color="#b45309" />
            </ThemeIcon>
            <Stack gap={2}>
              <Title order={2} c={neutral.textPrimary} style={{ fontSize: 20 }}>
                Member Registration
              </Title>
              <Text size="xs" c={neutral.textMuted}>
                Enter your details and confirm your billing regime before payment.
              </Text>
            </Stack>
          </Group>
          <Badge tone={order.isFreeTrial ? 'purple' : 'brand'}>
            {order.programDuration || '1 Month'}
          </Badge>
        </Group>

        {error && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <TextInput
              id="custName"
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.currentTarget.value)}
              placeholder="Aarav Sharma"
              required
            />

            <TextInput
              id="custEmail"
              label="Email Address (for Receipt)"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.currentTarget.value)}
              placeholder="aarav@example.com"
            />

            <Stack gap={6}>
              <Text size="sm" fw={600} c={neutral.textPrimary}>
                Customer Billing Regime
              </Text>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                <UnstyledButton
                  type="button"
                  onClick={() => handleRegimeSwitch(false)}
                  aria-pressed={!isForeign}
                  style={{
                    width: '100%',
                    minHeight: 62,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: !isForeign ? '2px solid #d97706' : `1px solid ${neutral.border}`,
                    backgroundColor: !isForeign ? '#fffbeb' : neutral.surface,
                    textAlign: 'left',
                  }}
                >
                  <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                    <Group gap={8} wrap="nowrap" style={{ minWidth: 0 }}>
                      <IconMapPin size={18} color={!isForeign ? '#b45309' : '#334155'} style={{ flexShrink: 0 }} />
                      <Stack gap={2} style={{ minWidth: 0 }}>
                        <Text size="sm" fw={700} c={neutral.textPrimary}>
                          India Domestic
                        </Text>
                        <Text size="xs" c={neutral.textMuted}>
                          {order.isFreeTrial ? '0% Tax • Free Trial' : `Flat GST • UPI & Bank`}
                        </Text>
                      </Stack>
                    </Group>
                    {!isForeign && <Badge tone="brand">Active</Badge>}
                  </Group>
                </UnstyledButton>

                <UnstyledButton
                  type="button"
                  onClick={() => handleRegimeSwitch(true)}
                  aria-pressed={isForeign}
                  style={{
                    width: '100%',
                    minHeight: 62,
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: isForeign ? '2px solid #d97706' : `1px solid ${neutral.border}`,
                    backgroundColor: isForeign ? '#fffbeb' : neutral.surface,
                    textAlign: 'left',
                  }}
                >
                  <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                    <Group gap={8} wrap="nowrap" style={{ minWidth: 0 }}>
                      <IconGlobe size={18} color={isForeign ? '#b45309' : '#334155'} style={{ flexShrink: 0 }} />
                      <Stack gap={2} style={{ minWidth: 0 }}>
                        <Text size="sm" fw={700} c={neutral.textPrimary}>
                          Foreign / International Customer
                        </Text>
                        <Text size="xs" c={neutral.textMuted}>
                          0% Extra GST • 2% Razorpay Cut
                        </Text>
                      </Stack>
                    </Group>
                    {isForeign && <Badge tone="info">Active</Badge>}
                  </Group>
                </UnstyledButton>
              </SimpleGrid>
            </Stack>

            <Box
              p="sm"
              style={{
                backgroundColor: neutral.surfaceSubtle,
                border: `1px solid ${neutral.border}`,
                borderRadius: 8,
              }}
            >
              <Stack gap={6}>
                <Group justify="space-between" wrap="wrap" gap="xs">
                  <Group gap={6}>
                    <IconReceiptTax size={16} color="#b45309" />
                    <Text size="xs" fw={700} c={neutral.textPrimary}>
                      {order.isFreeTrial
                        ? 'Zero-Cost Free Trial'
                        : isForeign
                          ? '0% Extra GST • Fixed 2% Razorpay Cut'
                          : `Flat ${gstRate}% GST • 0% Gateway Fee`}
                    </Text>
                  </Group>
                  <Text size="sm" fw={800} c="#b45309">
                    INR {payable.toFixed(2)}
                  </Text>
                </Group>
                {!order.isFreeTrial && isForeign && (
                  <Text size="xs" c={neutral.textMuted}>
                    Base: INR {baseAmt.toFixed(2)} &bull; Extra GST: INR 0.00 &bull; Fixed Razorpay Cut (2%): INR {rzpFee.toFixed(2)}
                  </Text>
                )}
                {!order.isFreeTrial && !isForeign && (
                  <Text size="xs" c={neutral.textMuted}>
                    Base: INR {baseAmt.toFixed(2)} &bull; GST ({gstRate}%): INR {gstAmt.toFixed(2)}
                  </Text>
                )}
              </Stack>
            </Box>

            <Button
              type="submit"
              variant="primary"
              size="md"
              full
              loading={busy}
              rightSection={<IconArrowRight size={18} />}
            >
              Proceed to Payment Options
            </Button>
          </Stack>
        </form>
      </Stack>
    </Card>
  );
}
