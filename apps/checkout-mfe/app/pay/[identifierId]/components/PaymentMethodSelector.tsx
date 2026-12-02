'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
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
  IconBuildingBank,
  IconCheck,
  IconCopy,
  IconCreditCard,
  IconQrcode,
  IconSparkles,
} from '@tabler/icons-react';
import { useCheckoutSession } from '../../../../context/CheckoutContext';
import { Badge, Button, Card, Notify } from '../../../../components/ui';
import { neutral } from '../../../../styles/tokens';

function loadRazorpayCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(false);
      return;
    }
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function PaymentMethodSelector({ onBack }: { onBack: () => void }) {
  const {
    order,
    pricing,
    merchantUpiId,
    bankAccountName,
    bankAccountNumber,
    bankIfsc,
    bankName,
    initiateRazorpayPayment,
    verifyRazorpayPayment,
    submitUpiPaid,
    submitBankPaid,
    activateTrial,
    setStep,
  } = useCheckoutSession();

  const isForeign = Boolean(pricing ? pricing.isForeign : order?.isForeign);
  const [method, setMethod] = useState<'upi' | 'bank_transfer' | 'razorpay'>(
    isForeign ? 'razorpay' : 'upi'
  );
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [bankRefInput, setBankRefInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMethod(isForeign ? 'razorpay' : 'upi');
  }, [isForeign]);

  const payableAmount = pricing
    ? pricing.totalAmount
    : Number(order?.totalAmount || order?.baseAmount || 0);
  const razorpayFee = pricing ? pricing.razorpayFee : Number(order?.razorpayFee || 0);
  const razorpayTotal = pricing ? pricing.razorpayTotal : payableAmount + razorpayFee;

  useEffect(() => {
    if (isForeign || order?.isFreeTrial || !order) return;
    const upiUri = `upi://pay?pa=${encodeURIComponent(merchantUpiId)}&pn=${encodeURIComponent(bankAccountName)}&am=${payableAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(order.id)}`;
    QRCode.toDataURL(upiUri, { width: 220, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [isForeign, order, merchantUpiId, bankAccountName, payableAmount]);

  if (!order) return null;

  if (order.isFreeTrial) {
    return (
      <Card padding="lg">
        <Stack gap="lg" align="center" ta="center" py="md">
          <ThemeIcon size={56} radius="md" color="amber" variant="filled">
            <IconSparkles size={28} />
          </ThemeIcon>
          <Stack gap={6}>
            <Badge tone="purple" size="md">
              Zero-Cost Activation
            </Badge>
            <Title order={2} c={neutral.textPrimary} style={{ fontSize: 22 }}>
              Activate Your Free Trial
            </Title>
            <Text size="sm" c={neutral.textMuted} maw={420}>
              No payment or GST charge applies for this promotional trial period. Click below to activate immediately.
            </Text>
          </Stack>
          {error && (
            <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
              {error}
            </Alert>
          )}
          <Button
            variant="primary"
            size="md"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              const ok = await activateTrial();
              setBusy(false);
              if (!ok) {
                setError('Could not activate free trial.');
                Notify.error('Trial activation failed');
              }
            }}
          >
            Activate Free Trial Now
          </Button>
          <Button variant="ghost" size="sm" onClick={onBack}>
            Back to Member Details
          </Button>
        </Stack>
      </Card>
    );
  }

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(merchantUpiId);
      setCopiedUpi(true);
      Notify.success('UPI ID copied');
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      Notify.error('Unable to copy automatically');
    }
  };

  const handleUpiConfirm = async () => {
    setBusy(true);
    setError(null);
    const ok = await submitUpiPaid();
    setBusy(false);
    if (!ok) {
      setError('Could not record UPI payment claim.');
      Notify.error('Failed to record UPI payment');
    }
  };

  const handleBankConfirm = async () => {
    setBusy(true);
    setError(null);
    const ok = await submitBankPaid(bankRefInput.trim() || undefined);
    setBusy(false);
    if (!ok) {
      setError('Could not record bank transfer claim.');
      Notify.error('Failed to record bank transfer');
    }
  };

  const handleRazorpayCheckout = async () => {
    setBusy(true);
    setError(null);
    try {
      const session = await initiateRazorpayPayment();
      const isMobileDevice =
        typeof window !== 'undefined' &&
        (window.innerWidth < 768 ||
          /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));

      if (isMobileDevice && session.paymentLinkUrl) {
        window.location.href = session.paymentLinkUrl;
        return;
      }

      if (session.orderId && session.keyId) {
        const scriptReady = await loadRazorpayCheckoutScript();
        if (!scriptReady || !(window as any).Razorpay) {
          throw new Error('Could not load Razorpay Checkout.js SDK.');
        }
        const options = {
          key: session.keyId,
          amount: session.amount,
          currency: 'INR',
          name: bankAccountName,
          description: `${order.id} — ${order.programDuration || 'Program'}`,
          order_id: session.orderId,
          prefill: {
            name: order.customerName || '',
            email: order.customerEmail || '',
            contact: order.customerPhone || '',
          },
          theme: {
            color: '#d97706',
          },
          handler: async (response: any) => {
            setStep('verifying_payment');
            await verifyRazorpayPayment(
              response.razorpay_payment_id,
              response.razorpay_order_id,
              response.razorpay_signature
            );
          },
          modal: {
            ondismiss: () => {
              setBusy(false);
            },
          },
        };
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
        setBusy(false);
        return;
      }

      if (session.paymentLinkUrl) {
        window.location.href = session.paymentLinkUrl;
        return;
      }

      throw new Error('Invalid Razorpay checkout session payload.');
    } catch (err: any) {
      const msg = err?.message || 'Unable to start Razorpay checkout.';
      setError(msg);
      Notify.error(msg);
      setBusy(false);
    }
  };

  const methodOptions = isForeign
    ? [
        {
          id: 'razorpay' as const,
          title: 'Razorpay Gateway',
          subtitle: '0% Extra GST • 2% Fixed Cut',
          icon: IconCreditCard,
        },
      ]
    : [
        {
          id: 'upi' as const,
          title: 'UPI Transfer',
          subtitle: 'Instant QR & VPA (0% Fee)',
          icon: IconQrcode,
        },
        {
          id: 'bank_transfer' as const,
          title: 'Direct Bank Transfer',
          subtitle: 'IMPS / NEFT / RTGS (0% Fee)',
          icon: IconBuildingBank,
        },
      ];

  return (
    <Card padding="lg">
      <Stack gap="lg">
        <Group justify="space-between" align="center" wrap="wrap">
          <Stack gap={2}>
            <Title order={2} c={neutral.textPrimary} style={{ fontSize: 20 }}>
              Select Payment Option
            </Title>
            <Text size="xs" c={neutral.textMuted}>
              {isForeign
                ? 'International payments carry 0% extra GST and a fixed 2% Razorpay cut.'
                : 'Select a zero-fee domestic settlement method below.'}
            </Text>
          </Stack>
          <Badge tone={isForeign ? 'info' : 'success'}>
            {isForeign ? 'International Mode' : 'Indian Domestic'}
          </Badge>
        </Group>

        {error && (
          <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
            {error}
          </Alert>
        )}

        <SimpleGrid cols={{ base: 1, sm: methodOptions.length }} spacing="sm">
          {methodOptions.map((opt) => {
            const Icon = opt.icon;
            const selected = method === opt.id;
            return (
              <UnstyledButton
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setMethod(opt.id)}
                style={{
                  width: '100%',
                  minHeight: 68,
                  padding: 14,
                  borderRadius: 10,
                  border: selected ? '2px solid #d97706' : `1px solid ${neutral.border}`,
                  backgroundColor: selected ? '#fffbeb' : neutral.surface,
                  textAlign: 'left',
                }}
              >
                <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
                  <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                    <ThemeIcon size={38} radius="md" color={selected ? 'amber' : 'gray'} variant="filled">
                      <Icon size={20} />
                    </ThemeIcon>
                    <Stack gap={2} style={{ minWidth: 0 }}>
                      <Text fw={700} size="sm" c={neutral.textPrimary}>
                        {opt.title}
                      </Text>
                      <Text size="xs" c={neutral.textMuted}>
                        {opt.subtitle}
                      </Text>
                    </Stack>
                  </Group>
                  {selected && <Badge tone="brand">Active</Badge>}
                </Group>
              </UnstyledButton>
            );
          })}
        </SimpleGrid>

        {!isForeign && method === 'upi' && (
          <Box
            p="md"
            style={{
              backgroundColor: neutral.surfaceSubtle,
              border: `1px solid ${neutral.border}`,
              borderRadius: 10,
            }}
          >
            <Stack gap="md" align="center" ta="center">
              <Text fw={700} size="sm" c={neutral.textPrimary}>
                Scan Dynamic UPI QR or Copy VPA ID
              </Text>
              {qrDataUrl && (
                <Box
                  p="xs"
                  style={{
                    backgroundColor: '#ffffff',
                    border: `1px solid ${neutral.border}`,
                    borderRadius: 8,
                  }}
                >
                  <img src={qrDataUrl} alt="UPI QR Code" width={200} height={200} />
                </Box>
              )}
              <Group gap="xs" justify="center" wrap="wrap">
                <Box
                  px="md"
                  py={8}
                  style={{
                    backgroundColor: '#ffffff',
                    border: `1px solid ${neutral.border}`,
                    borderRadius: 8,
                  }}
                >
                  <Text fw={700} size="sm" c={neutral.textPrimary}>
                    {merchantUpiId}
                  </Text>
                </Box>
                <Button
                  variant="secondary"
                  size="sm"
                  leftSection={copiedUpi ? <IconCheck size={16} /> : <IconCopy size={16} />}
                  onClick={handleCopyUpi}
                >
                  {copiedUpi ? 'Copied' : 'Copy UPI ID'}
                </Button>
              </Group>
              <Button variant="primary" size="md" full loading={busy} onClick={handleUpiConfirm}>
                Done - I Have Paid via UPI
              </Button>
            </Stack>
          </Box>
        )}

        {!isForeign && method === 'bank_transfer' && (
          <Box
            p="md"
            style={{
              backgroundColor: neutral.surfaceSubtle,
              border: `1px solid ${neutral.border}`,
              borderRadius: 10,
            }}
          >
            <Stack gap="md">
              <Text fw={700} size="sm" c={neutral.textPrimary}>
                Direct Bank Transfer Details (NEFT / IMPS / RTGS)
              </Text>
              {[
                ['Beneficiary Name', bankAccountName],
                ['Bank Name', bankName],
                ['Account Number', bankAccountNumber],
                ['IFSC Code', bankIfsc],
                ['Exact Amount', `INR ${payableAmount.toFixed(2)}`],
              ].map(([label, val], idx) => (
                <Box key={label}>
                  {idx > 0 && <Box h={1} w="100%" bg={neutral.border} my={6} />}
                  <Group justify="space-between" wrap="wrap">
                    <Text size="xs" c={neutral.textMuted}>
                      {label}
                    </Text>
                    <Text size="sm" fw={700} c={neutral.textPrimary}>
                      {val}
                    </Text>
                  </Group>
                </Box>
              ))}
              <TextInput
                id="bankReferenceInput"
                label="Transfer Reference / UTR (Optional)"
                value={bankRefInput}
                onChange={(e) => setBankRefInput(e.currentTarget.value)}
                placeholder="Enter UTR or bank reference number"
              />
              <Button variant="primary" size="md" full loading={busy} onClick={handleBankConfirm}>
                Done - I Have Transferred via Bank
              </Button>
            </Stack>
          </Box>
        )}

        {isForeign && (
          <Box
            p="md"
            style={{
              backgroundColor: neutral.surfaceSubtle,
              border: `1px solid ${neutral.border}`,
              borderRadius: 10,
            }}
          >
            <Stack gap="md">
              <Stack gap={6}>
                <Group justify="space-between" wrap="wrap">
                  <Text size="xs" c={neutral.textMuted}>
                    Program Fee
                  </Text>
                  <Text size="xs" fw={600} c={neutral.textSecondary}>
                    INR {(pricing ? pricing.baseAmount : Number(order.baseAmount || 0)).toFixed(2)}
                  </Text>
                </Group>
                <Group justify="space-between" wrap="wrap">
                  <Text size="xs" c={neutral.textMuted}>
                    Extra GST
                  </Text>
                  <Text size="xs" fw={600} c={neutral.textSecondary}>
                    INR 0.00 (0% Export GST)
                  </Text>
                </Group>
                <Group justify="space-between" wrap="wrap">
                  <Text size="xs" c={neutral.textMuted}>
                    Fixed Razorpay Cut (2%)
                  </Text>
                  <Text size="xs" fw={700} c="#b45309">
                    INR {razorpayFee.toFixed(2)}
                  </Text>
                </Group>
                <Box h={1} w="100%" bg={neutral.border} />
                <Group justify="space-between" wrap="wrap">
                  <Text size="sm" fw={700} c={neutral.textPrimary}>
                    International Razorpay Total (incl. 2% Gateway Fee)
                  </Text>
                  <Text size="lg" fw={800} c="#b45309">
                    INR {razorpayTotal.toFixed(2)}
                  </Text>
                </Group>
              </Stack>
              <Button
                variant="primary"
                size="md"
                full
                loading={busy}
                leftSection={<IconCreditCard size={18} />}
                onClick={handleRazorpayCheckout}
              >
                Pay Securely via Razorpay
              </Button>
            </Stack>
          </Box>
        )}

        <Button variant="ghost" size="sm" onClick={onBack}>
          Back to Member Details
        </Button>
      </Stack>
    </Card>
  );
}
