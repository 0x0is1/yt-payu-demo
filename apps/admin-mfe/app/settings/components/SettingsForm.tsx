'use client';

import React, { useEffect, useState } from 'react';
import { Alert, NativeSelect, PasswordInput, SimpleGrid, Stack, Text, TextInput } from '@mantine/core';
import { IconAlertCircle, IconCircleCheck, IconDeviceFloppy } from '@tabler/icons-react';
import { useAuth } from '../../../hooks/useAuth';
import { Button, Card, Notify, PageSkeleton } from '../../../components/ui';
import { neutral } from '../../../styles/tokens';

const GST_OPTIONS = [
  { label: '5% Default GST', value: '5' },
  { label: '18% Standard GST', value: '18' },
  { label: '0% Exempt', value: '0' },
];

export function SettingsForm() {
  const { getAuthToken } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [merchantName, setMerchantName] = useState('');
  const [merchantUpiId, setMerchantUpiId] = useState('');
  const [defaultGstRate, setDefaultGstRate] = useState('5');
  const [bankAccountName, setBankAccountName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankName, setBankName] = useState('');
  const [razorpayKeyId, setRazorpayKeyId] = useState('');
  const [razorpayKeySecret, setRazorpayKeySecret] = useState('');
  const [razorpayWebhookSecret, setRazorpayWebhookSecret] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const authToken = await getAuthToken();
        if (!authToken) {
          setLoading(false);
          return;
        }
        const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
        const res = await fetch(`${backendUrl}/api/admin/settings`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = await res.json();
        if (active && data.success && data.settings) {
          const s = data.settings;
          setMerchantName(s.merchantName || '');
          setMerchantUpiId(s.merchantUpiId || '');
          setDefaultGstRate(String(s.defaultGstRate ?? 5));
          setBankAccountName(s.bankAccountName || '');
          setBankAccountNumber(s.bankAccountNumber || '');
          setBankIfsc(s.bankIfsc || '');
          setBankName(s.bankName || '');
          setRazorpayKeyId(s.razorpayKeyId || '');
          setRazorpayKeySecret(s.razorpayKeySecret || '');
          setRazorpayWebhookSecret(s.razorpayWebhookSecret || '');
        }
      } catch {
        if (active) setError('Failed to load merchant configuration.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [getAuthToken]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const authToken = await getAuthToken();
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/admin/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          merchantName,
          merchantUpiId,
          defaultGstRate: Number(defaultGstRate),
          bankAccountName,
          bankAccountNumber,
          bankIfsc,
          bankName,
          razorpayKeyId,
          razorpayKeySecret,
          razorpayWebhookSecret,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        const msg = data.error || 'Failed to update merchant settings.';
        setError(msg);
        Notify.error(msg);
      } else {
        const msg = 'Merchant settings updated and saved to database successfully.';
        setSuccessMsg(msg);
        Notify.success('Configuration persisted');
      }
    } catch (err: any) {
      const msg = err?.message || 'Network error updating settings.';
      setError(msg);
      Notify.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <PageSkeleton rows={5} />;
  }

  return (
    <Card padding="lg">
      <form onSubmit={handleSave}>
        <Stack gap="md">
          <Stack gap={2}>
            <Text fw={700} size="md" c={neutral.textPrimary}>
              Merchant Tax, Bank & Gateway Configuration
            </Text>
            <Text size="xs" c={neutral.textMuted}>
              Changes apply across new paylinks, flat domestic GST rules, and Razorpay settlement endpoints.
            </Text>
          </Stack>

          {error && (
            <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
              {error}
            </Alert>
          )}

          {successMsg && (
            <Alert color="green" variant="light" icon={<IconCircleCheck size={18} />}>
              {successMsg}
            </Alert>
          )}

          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
            <TextInput
              id="merchant-name"
              label="Merchant Legal Name"
              value={merchantName}
              onChange={(e) => setMerchantName(e.currentTarget.value)}
              required
            />
            <TextInput
              id="merchant-upi-id"
              label="Merchant UPI ID (VPA)"
              value={merchantUpiId}
              onChange={(e) => setMerchantUpiId(e.currentTarget.value)}
              required
            />
            <NativeSelect
              id="default-gst-rate"
              label="Default Domestic GST Rate"
              value={defaultGstRate}
              onChange={(e) => setDefaultGstRate(e.currentTarget.value)}
              data={GST_OPTIONS}
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              id="bank-account-name"
              label="Bank Beneficiary Name"
              value={bankAccountName}
              onChange={(e) => setBankAccountName(e.currentTarget.value)}
              required
            />
            <TextInput
              id="bank-name"
              label="Bank Name"
              value={bankName}
              onChange={(e) => setBankName(e.currentTarget.value)}
              required
            />
            <TextInput
              id="bank-account-number"
              label="Bank Account Number"
              value={bankAccountNumber}
              onChange={(e) => setBankAccountNumber(e.currentTarget.value)}
              required
            />
            <TextInput
              id="bank-ifsc"
              label="IFSC Code"
              value={bankIfsc}
              onChange={(e) => setBankIfsc(e.currentTarget.value)}
              required
            />
          </SimpleGrid>

          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
            <TextInput
              id="razorpay-key-id"
              label="Razorpay Key ID"
              value={razorpayKeyId}
              onChange={(e) => setRazorpayKeyId(e.currentTarget.value)}
              required
            />
            <PasswordInput
              id="razorpay-key-secret"
              label="Razorpay Key Secret"
              value={razorpayKeySecret}
              onChange={(e) => setRazorpayKeySecret(e.currentTarget.value)}
              required
            />
            <PasswordInput
              id="razorpay-webhook-secret"
              label="Webhook Secret"
              value={razorpayWebhookSecret}
              onChange={(e) => setRazorpayWebhookSecret(e.currentTarget.value)}
              required
            />
          </SimpleGrid>

          <Button
            type="submit"
            variant="primary"
            size="md"
            loading={saving}
            leftSection={<IconDeviceFloppy size={18} />}
          >
            Save Settings
          </Button>
        </Stack>
      </form>
    </Card>
  );
}
