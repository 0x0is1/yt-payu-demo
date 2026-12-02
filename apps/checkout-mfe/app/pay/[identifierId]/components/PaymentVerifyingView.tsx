'use client';

import React from 'react';
import { Alert, Loader, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconAlertCircle, IconRefresh, IconShieldCheck } from '@tabler/icons-react';
import { Button, Card } from '../../../../components/ui';
import { neutral } from '../../../../styles/tokens';

export function PaymentVerifyingView({
  verificationError,
  onRetryVerification,
  onBackToMethods,
}: {
  verificationError: string | null;
  onRetryVerification: () => void;
  onBackToMethods: () => void;
}) {
  return (
    <Card padding="lg">
      <Stack gap="lg" align="center" ta="center" py="lg">
        <ThemeIcon size={56} radius="md" color="amber" variant="light">
          <IconShieldCheck size={30} color="#b45309" />
        </ThemeIcon>

        <Stack gap={4}>
          <Title order={3} c={neutral.textPrimary}>
            Verifying Payment with Gateway
          </Title>
          <Text size="sm" c={neutral.textMuted} maw={420}>
            Please keep this window open while the backend verifies cryptographic signature and ACID settlement status.
          </Text>
        </Stack>

        {!verificationError ? (
          <Loader color="amber" size="md" />
        ) : (
          <Stack gap="md" w="100%" maw={440}>
            <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />} ta="left">
              {verificationError}
            </Alert>
            <Button variant="primary" leftSection={<IconRefresh size={16} />} onClick={onRetryVerification}>
              Retry Verification
            </Button>
            <Button variant="secondary" onClick={onBackToMethods}>
              Return to Payment Options
            </Button>
          </Stack>
        )}
      </Stack>
    </Card>
  );
}
