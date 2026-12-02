'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Group,
  NativeSelect,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  UnstyledButton,
} from '@mantine/core';
import {
  IconAlertCircle,
  IconBolt,
  IconCurrencyRupee,
  IconGlobe,
  IconLinkPlus,
  IconMapPin,
} from '@tabler/icons-react';
import { useAuth } from '../../hooks/useAuth';
import { Badge, Button, Card, Notify } from '../../components/ui';
import { neutral } from '../../styles/tokens';

const DURATION_OPTIONS = [
  { label: '1 Month', value: '1 Month' },
  { label: '2 Months', value: '2 Months' },
  { label: '3 Months', value: '3 Months' },
  { label: '6 Months', value: '6 Months' },
  { label: '12 Months', value: '12 Months' },
  { label: 'Free Trial', value: 'Free Trial' },
];

const EXPIRY_OPTIONS = [
  { label: '30 Minutes', value: '30' },
  { label: '2 Hours', value: '120' },
  { label: '24 Hours', value: '1440' },
  { label: '7 Days', value: '10080' },
  { label: 'No Expiry', value: '0' },
];

const AMOUNT_PRESETS = [500, 1000, 2500, 5000];

export interface GeneratedOrderResult {
  order: {
    id: string;
    identifierId: string;
    baseAmount: number;
    gstRate?: number;
    totalAmount?: number;
    razorpayFee?: number;
    isForeign?: boolean;
    programDuration?: string;
    isFreeTrial?: boolean;
    status: string;
    expiresAt?: string | null;
  };
  pricing?: {
    gstRate: number;
    gstAmount: number;
    totalAmount: number;
    razorpayFee: number;
    razorpayTotal: number;
    isForeign: boolean;
  };
  paymentLink: string;
}

export function GeneratorForm({
  onGenerated,
}: {
  onGenerated: (result: GeneratedOrderResult) => void;
}) {
  const { getAuthToken } = useAuth();
  const [nextOrderId, setNextOrderId] = useState<string>('ORD-...');
  const [programDuration, setProgramDuration] = useState<string>('1 Month');
  const [customerRegime, setCustomerRegime] = useState<'india' | 'foreign'>('india');
  const [amount, setAmount] = useState<string>('1000');
  const [expiry, setExpiry] = useState<string>('1440');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFreeTrial = programDuration === 'Free Trial';
  const isForeign = customerRegime === 'foreign';

  const loadNextOrderId = useCallback(async () => {
    try {
      const authToken = await getAuthToken();
      if (!authToken) return;
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/orders/next-id`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (data.success && data.nextOrderId) {
        setNextOrderId(data.nextOrderId);
      }
    } catch {
      setNextOrderId('Auto');
    }
  }, [getAuthToken]);

  useEffect(() => {
    loadNextOrderId();
  }, [loadNextOrderId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = isFreeTrial ? 0 : Number(amount);
    if (!isFreeTrial && (Number.isNaN(parsedAmount) || parsedAmount <= 0)) {
      setError('Enter a valid base amount greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const authToken = await getAuthToken();
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/orders/generate-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          baseAmount: parsedAmount,
          programDuration,
          isFreeTrial,
          isForeign,
          country: isForeign ? 'International' : 'India',
          nationality: isForeign ? 'Foreign' : 'Indian',
          expiryMinutes: Number(expiry),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const msg = data.error || 'Failed to generate payment link';
        setError(msg);
        Notify.error(msg, 'Generation failed');
      } else {
        onGenerated({
          order: data.order,
          pricing: data.pricing,
          paymentLink: data.paymentLink,
        });
        Notify.success(`Paylink ${data.order.id} created`, 'Payment Link Ready');
        loadNextOrderId();
      }
    } catch (err: any) {
      const msg = err?.message || 'Network error generating link';
      setError(msg);
      Notify.error(msg, 'Connection Error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card padding="lg">
      <Stack gap="lg">
        <Group justify="space-between" align="center" wrap="wrap">
          <Stack gap={2}>
            <Text fw={700} size="md" c={neutral.textPrimary}>
              Create Payment Link
            </Text>
            <Text size="xs" c={neutral.textMuted}>
              Select Domestic India (flat GST, UPI/Bank) or Foreign (0% extra GST, fixed 2% Razorpay cut).
            </Text>
          </Stack>
          <Badge tone="brand" size="md">
            Queue Ready ({nextOrderId.replace('ORD-', '#')})
          </Badge>
        </Group>

        {error && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <Stack gap={6}>
              <Text size="sm" fw={600} c={neutral.textPrimary}>
                Customer Billing Regime
              </Text>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                <UnstyledButton
                  type="button"
                  onClick={() => setCustomerRegime('india')}
                  aria-pressed={customerRegime === 'india'}
                  style={{
                    width: '100%',
                    minHeight: 58,
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: customerRegime === 'india' ? '2px solid #d97706' : `1px solid ${neutral.border}`,
                    backgroundColor: customerRegime === 'india' ? '#fffbeb' : neutral.surface,
                    textAlign: 'left',
                  }}
                >
                  <Group gap={8} wrap="nowrap">
                    <IconMapPin size={18} color={customerRegime === 'india' ? '#b45309' : '#334155'} />
                    <Stack gap={2} style={{ minWidth: 0 }}>
                      <Text size="sm" fw={700} c={neutral.textPrimary}>
                        India (Domestic)
                      </Text>
                      <Text size="xs" c={neutral.textMuted}>
                        Flat GST • UPI & Bank Transfer
                      </Text>
                    </Stack>
                  </Group>
                </UnstyledButton>

                <UnstyledButton
                  type="button"
                  onClick={() => setCustomerRegime('foreign')}
                  aria-pressed={customerRegime === 'foreign'}
                  style={{
                    width: '100%',
                    minHeight: 58,
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: customerRegime === 'foreign' ? '2px solid #d97706' : `1px solid ${neutral.border}`,
                    backgroundColor: customerRegime === 'foreign' ? '#fffbeb' : neutral.surface,
                    textAlign: 'left',
                  }}
                >
                  <Group gap={8} wrap="nowrap">
                    <IconGlobe size={18} color={customerRegime === 'foreign' ? '#b45309' : '#334155'} />
                    <Stack gap={2} style={{ minWidth: 0 }}>
                      <Text size="sm" fw={700} c={neutral.textPrimary}>
                        Foreign (International)
                      </Text>
                      <Text size="xs" c={neutral.textMuted}>
                        0% Extra GST • 2% Razorpay Cut
                      </Text>
                    </Stack>
                  </Group>
                </UnstyledButton>
              </SimpleGrid>
            </Stack>

            <NativeSelect
              id="programDuration"
              label="Program Duration"
              value={programDuration}
              onChange={(e) => {
                const val = e.currentTarget.value;
                setProgramDuration(val);
                if (val === 'Free Trial') {
                  setAmount('0');
                } else if (amount === '0') {
                  setAmount('1000');
                }
              }}
              data={DURATION_OPTIONS}
            />

            <Stack gap="xs">
              <TextInput
                id="amount"
                label="Base Amount (INR)"
                type="text"
                inputMode="decimal"
                disabled={isFreeTrial}
                value={isFreeTrial ? '0' : amount}
                onChange={(e) => setAmount(e.currentTarget.value)}
                placeholder="2500"
                leftSection={<IconCurrencyRupee size={16} />}
                required={!isFreeTrial}
              />
              {!isFreeTrial && (
                <Group gap={6} wrap="wrap">
                  {AMOUNT_PRESETS.map((preset) => (
                    <Button
                      key={preset}
                      size="xs"
                      variant={amount === String(preset) ? 'primary' : 'secondary'}
                      onClick={() => setAmount(String(preset))}
                    >
                      INR {preset}
                    </Button>
                  ))}
                </Group>
              )}
            </Stack>

            <NativeSelect
              id="expiry"
              label="Link Expiry Window"
              value={expiry}
              onChange={(e) => setExpiry(e.currentTarget.value)}
              data={EXPIRY_OPTIONS}
            />

            <Box
              p="sm"
              style={{
                backgroundColor: neutral.surfaceSubtle,
                border: `1px solid ${neutral.border}`,
                borderRadius: 8,
              }}
            >
              <Group gap="xs" align="center">
                <IconBolt size={16} color="#b45309" />
                <Text size="xs" c={neutral.textSecondary} fw={500}>
                  {isForeign
                    ? 'Link pre-configured for Foreign payer: 0% Extra GST + fixed 2% Razorpay gateway cut.'
                    : 'Link pre-configured for India Domestic payer: configured flat GST + UPI & Bank Transfer.'}
                </Text>
              </Group>
            </Box>

            <Button
              type="submit"
              variant="primary"
              size="md"
              full
              loading={submitting}
              leftSection={<IconLinkPlus size={18} />}
            >
              Generate Pay Link
            </Button>
          </Stack>
        </form>
      </Stack>
    </Card>
  );
}
