'use client';

import React, { useState } from 'react';
import { Alert, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconAlertCircle, IconCircleCheck, IconPlugConnected } from '@tabler/icons-react';
import { useAuth } from '../../../hooks/useAuth';
import { Button, Card, Notify } from '../../../components/ui';
import { neutral } from '../../../styles/tokens';

export function TestCredentialsCard() {
  const { getAuthToken } = useAuth();
  const [testingRazorpay, setTestingRazorpay] = useState(false);
  const [razorpayStatus, setRazorpayStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleTestRazorpay = async () => {
    setTestingRazorpay(true);
    setRazorpayStatus(null);
    try {
      const authToken = await getAuthToken();
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/admin/settings/test-razorpay`, {
        method: 'POST',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const msg = data.message || 'Razorpay API connectivity verified successfully.';
        setRazorpayStatus({ ok: true, msg });
        Notify.success('Gateway check passed');
      } else {
        const msg = data.error || 'Razorpay API verification failed.';
        setRazorpayStatus({ ok: false, msg });
        Notify.error('Gateway check failed');
      }
    } catch (err: any) {
      const msg = err?.message || 'Network error testing Razorpay connection.';
      setRazorpayStatus({ ok: false, msg });
      Notify.error('Network connection failed');
    } finally {
      setTestingRazorpay(false);
    }
  };

  return (
    <Card padding="lg">
      <Stack gap="md">
        <Stack gap={2}>
          <Text fw={700} size="md" c={neutral.textPrimary}>
            Connectivity Diagnostics
          </Text>
          <Text size="xs" c={neutral.textMuted}>
            Verify live credentials with Razorpay before issuing high-value payment links.
          </Text>
        </Stack>

        <Button
          variant="secondary"
          full
          loading={testingRazorpay}
          leftSection={
            <ThemeIcon size={22} radius="sm" color="amber" variant="light">
              <IconPlugConnected size={14} color="#b45309" />
            </ThemeIcon>
          }
          onClick={handleTestRazorpay}
        >
          Test Razorpay Connection
        </Button>

        {razorpayStatus && (
          <Alert
            color={razorpayStatus.ok ? 'green' : 'red'}
            variant="light"
            icon={razorpayStatus.ok ? <IconCircleCheck size={16} /> : <IconAlertCircle size={16} />}
          >
            {razorpayStatus.msg}
          </Alert>
        )}
      </Stack>
    </Card>
  );
}
