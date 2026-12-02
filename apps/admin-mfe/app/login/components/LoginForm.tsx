'use client';

import React, { useState } from 'react';
import {
  Alert,
  Box,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconAlertCircle,
  IconArrowRight,
  IconBolt,
  IconLock,
  IconReceiptTax,
  IconShieldCheck,
} from '@tabler/icons-react';
import { useAuth } from '../../../hooks/useAuth';
import { BrandWordmark } from '../../../components/BrandWordmark';
import { Button, Card, Notify } from '../../../components/ui';
import { neutral } from '../../../styles/tokens';

const HIGHLIGHTS = [
  {
    icon: IconReceiptTax,
    title: 'Automated GST Engine',
    detail: 'Real-time intra-state CGST/SGST, inter-state IGST, and zero-rated export rules.',
  },
  {
    icon: IconShieldCheck,
    title: 'ACID & Saga Orchestration',
    detail: 'Idempotent Razorpay checkout links, automatic rollback compensation, and full audit logs.',
  },
  {
    icon: IconBolt,
    title: 'Instant Reconciliation',
    detail: 'Reconcile UPI claims, direct bank transfers, and webhook captures from one workspace.',
  },
];

export function LoginForm() {
  const { login, error: authContextError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await login(email.trim(), password);
    setLoading(false);
    if (!res.success) {
      const msg = res.error || 'Authentication failed';
      setError(msg);
      Notify.error(msg, 'Sign-in failed');
    } else {
      Notify.success('Signed in to PayLink');
    }
  };

  return (
    <div className="fitos-login-grid">
      <Box className="fitos-login-left">
        <Stack gap="xl">
          <BrandWordmark inverted />
          <Stack gap="md" mt="md">
            <Title order={1} c="#ffffff" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', lineHeight: 1.15 }}>
              Unified Paylink Operations & Reconciliation
            </Title>
            <Text size="md" c="#cbd5e1" maw={460}>
              Generate GST-compliant payment links, verify domestic UPI & NEFT settlements, and monitor Razorpay webhook captures.
            </Text>
          </Stack>

          <Stack gap="md" mt="md">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <Group key={item.title} align="flex-start" wrap="nowrap" gap="md">
                  <ThemeIcon size={40} radius="md" color="amber" variant="filled">
                    <Icon size={20} stroke={2} />
                  </ThemeIcon>
                  <Stack gap={2}>
                    <Text fw={700} size="sm" c="#ffffff">
                      {item.title}
                    </Text>
                    <Text size="xs" c="#cbd5e1" maw={420}>
                      {item.detail}
                    </Text>
                  </Stack>
                </Group>
              );
            })}
          </Stack>
        </Stack>

        <Group gap="sm">
          <IconLock size={16} color="#fbbf24" />
          <Text size="xs" c="#cbd5e1">
            PayLink by YourTrainer &bull; Protected by Firebase Auth
          </Text>
        </Group>
      </Box>

      <Box className="fitos-login-right">
        <Box w="100%" maw={430}>
          <Box className="fitos-login-mobile-brand">
            <BrandWordmark />
          </Box>

          <Card padding="lg">
            <Stack gap="lg">
              <Stack gap={6}>
                <Group gap="xs">
                  <ThemeIcon size={32} radius="md" color="amber" variant="light">
                    <IconShieldCheck size={18} color="#b45309" />
                  </ThemeIcon>
                  <Text size="xs" fw={700} c="#b45309" tt="uppercase" style={{ letterSpacing: 0.6 }}>
                    Admin Access
                  </Text>
                </Group>
                <Title order={3} c={neutral.textPrimary}>
                  Merchant Administrator Login
                </Title>
                <Text size="sm" c={neutral.textMuted}>
                  Sign in with your administrator credentials to manage orders, reconciliation, and settings.
                </Text>
              </Stack>

              {(error || authContextError) && (
                <Alert
                  color="red"
                  variant="light"
                  icon={<IconAlertCircle size={18} />}
                  title="Authentication Error"
                >
                  {error || authContextError}
                </Alert>
              )}

              <form onSubmit={handleSubmit}>
                <Stack gap="md">
                  <TextInput
                    id="admin-email"
                    label="Administrator Email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.currentTarget.value)}
                    placeholder="admin@payflow.internal"
                    autoComplete="email"
                  />

                  <PasswordInput
                    id="admin-password"
                    label="Password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.currentTarget.value)}
                    placeholder="Enter administrator password"
                    autoComplete="current-password"
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    full
                    loading={loading}
                    rightSection={<IconArrowRight size={18} />}
                  >
                    Sign In as Administrator
                  </Button>
                </Stack>
              </form>
            </Stack>
          </Card>
        </Box>
      </Box>
    </div>
  );
}
