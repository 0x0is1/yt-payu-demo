'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Box, Group, RingProgress, SimpleGrid, Stack, Tabs, Text, ThemeIcon } from '@mantine/core';
import {
  IconCheck,
  IconKey,
  IconLogout,
  IconSettings,
  IconShieldCheck,
  IconUserShield,
} from '@tabler/icons-react';
import { useAuth } from '../../../hooks/useAuth';
import { useAdminOrders } from '../../../context/AdminOrdersContext';
import { Badge, Button, Card, Notify, Stat, StatGrid } from '../../../components/ui';
import { neutral, semantic } from '../../../styles/tokens';

interface SettingsSummary {
  merchantName: string;
  merchantUpiId: string;
  bankName: string;
  defaultGstRate: number;
  razorpayKeyId: string;
}

export function AccountViewer() {
  const { user, token, logout, getAuthToken } = useAuth();
  const { orders } = useAdminOrders();
  const [settings, setSettings] = useState<SettingsSummary | null>(null);
  const [testingRazorpay, setTestingRazorpay] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const authToken = await getAuthToken();
      if (!authToken) return;
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      fetch(`${backendUrl}/api/admin/settings`, {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((res) => res.json())
        .then((data) => {
          if (active && data.success && data.settings) {
            setSettings(data.settings);
          }
        })
        .catch(() => null);
    })();
    return () => {
      active = false;
    };
  }, [getAuthToken]);

  const totalOrders = orders.length;
  const settledOrders = orders.filter((o) => o.status === 'paid' || o.status === 'trial_active').length;
  const settlementRate = totalOrders > 0 ? Math.round((settledOrders / totalOrders) * 100) : 100;
  const settledVolume = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const handleVerifyRazorpay = async () => {
    setTestingRazorpay(true);
    try {
      const authToken = await getAuthToken();
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/admin/settings/test-razorpay`, {
        method: 'POST',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const data = await res.json();
      if (data.success) {
        Notify.success(data.message || 'Razorpay API reachable');
      } else {
        Notify.error(data.error || 'Razorpay health check failed');
      }
    } catch {
      Notify.error('Network error verifying Razorpay gateway');
    } finally {
      setTestingRazorpay(false);
    }
  };

  return (
    <Stack gap="lg">
      <Card padding="lg">
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <Group gap="md" wrap="wrap">
            <ThemeIcon size={54} radius="md" color="amber" variant="filled">
              <IconUserShield size={28} />
            </ThemeIcon>
            <Stack gap={4}>
              <Group gap="xs" wrap="wrap">
                <Text fw={800} size="lg" c={neutral.textPrimary}>
                  {user?.name || 'Merchant Administrator'}
                </Text>
                <Badge tone="success">Active Session</Badge>
                <Badge tone="warn">Administrator</Badge>
              </Group>
              <Text size="sm" c={neutral.textMuted}>
                {user?.email || ''}
              </Text>
            </Stack>
          </Group>

          <Group gap="xs" wrap="wrap">
            <Link href="/settings" style={{ textDecoration: 'none' }}>
              <Button variant="secondary" leftSection={<IconSettings size={16} />}>
                Edit Settings
              </Button>
            </Link>
            <Button variant="danger" leftSection={<IconLogout size={16} />} onClick={logout}>
              Logout
            </Button>
          </Group>
        </Group>
      </Card>

      <StatGrid cols={3}>
        <Stat
          label="Total Orders"
          value={totalOrders}
          tone="brand"
          trend="Tracked in ledger"
          trendDirection="neutral"
        />
        <Stat
          label="Settled Orders"
          value={settledOrders}
          tone="success"
          trend={`${settlementRate}% completion`}
          trendDirection="up"
        />
        <Stat
          label="Settled Volume"
          value={`INR ${settledVolume.toFixed(0)}`}
          tone="warn"
          trend="Inclusive of GST"
          trendDirection="up"
        />
      </StatGrid>

      <Tabs defaultValue="overview" color="amber">
        <Tabs.List mb="md">
          <Tabs.Tab value="overview">Account Overview</Tabs.Tab>
          <Tabs.Tab value="security">Session & Security</Tabs.Tab>
          <Tabs.Tab value="settlements">Gateway Profile</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="overview">
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
            <Card padding="lg">
              <Group justify="space-between" align="center" wrap="nowrap">
                <Stack gap={4}>
                  <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
                    Reconciliation Efficiency
                  </Text>
                  <Text fw={800} size="xl" c={neutral.textPrimary}>
                    {settlementRate}% Settled
                  </Text>
                  <Text size="xs" c={neutral.textMuted}>
                    {settledOrders} of {totalOrders} links completed or trial-activated
                  </Text>
                </Stack>
                <RingProgress
                  size={104}
                  thickness={10}
                  sections={[{ value: settlementRate, color: semantic.success }]}
                  label={
                    <Text ta="center" fw={800} size="sm" c={neutral.textPrimary}>
                      {settlementRate}%
                    </Text>
                  }
                />
              </Group>
            </Card>

            <Card padding="lg">
              <Stack gap="xs">
                <Text fw={700} size="sm" c={neutral.textPrimary}>
                  Merchant Identity
                </Text>
                {[
                  ['Entity Name', settings?.merchantName || 'PayLink Merchant'],
                  ['Settlement Bank', settings?.bankName || 'Configured in Settings'],
                  ['Default Domestic GST Rate', `${settings?.defaultGstRate ?? 5}%`],
                ].map(([label, value], idx) => (
                  <Box key={label}>
                    {idx > 0 && <Box h={1} w="100%" bg={neutral.border} my={6} />}
                    <Group justify="space-between">
                      <Text size="sm" c={neutral.textMuted}>
                        {label}
                      </Text>
                      <Text size="sm" fw={600} c={neutral.textPrimary}>
                        {value}
                      </Text>
                    </Group>
                  </Box>
                ))}
              </Stack>
            </Card>
          </SimpleGrid>
        </Tabs.Panel>

        <Tabs.Panel value="security">
          <Card padding="lg">
            <Stack gap="md">
              <Group gap="xs">
                <ThemeIcon size={32} radius="md" color="green" variant="light">
                  <IconShieldCheck size={18} color={semantic.success} />
                </ThemeIcon>
                <Text fw={700} size="sm" c={neutral.textPrimary}>
                  Cryptographic Controls & Firebase Session
                </Text>
              </Group>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                <Box
                  p="sm"
                  style={{
                    border: `1px solid ${neutral.border}`,
                    borderRadius: 8,
                    backgroundColor: neutral.surfaceSubtle,
                  }}
                >
                  <Group gap="xs" mb={4}>
                    <IconKey size={16} color="#b45309" />
                    <Text size="xs" fw={700} tt="uppercase" c={neutral.textMuted}>
                      Firebase Bearer Session
                    </Text>
                  </Group>
                  <Text size="sm" fw={600} c={neutral.textPrimary}>
                    {token ? `Verified (${token.slice(0, 14)}...)` : 'No active token'}
                  </Text>
                </Box>
                <Box
                  p="sm"
                  style={{
                    border: `1px solid ${neutral.border}`,
                    borderRadius: 8,
                    backgroundColor: neutral.surfaceSubtle,
                  }}
                >
                  <Group gap="xs" mb={4}>
                    <IconCheck size={16} color={semantic.success} />
                    <Text size="xs" fw={700} tt="uppercase" c={neutral.textMuted}>
                      Webhook Signature
                    </Text>
                  </Group>
                  <Text size="sm" fw={600} c={neutral.textPrimary}>
                    HMAC-SHA256 Enforced
                  </Text>
                </Box>
              </SimpleGrid>
            </Stack>
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="settlements">
          <Card padding="lg">
            <Stack gap="md">
              <Group justify="space-between" wrap="wrap">
                <Stack gap={2}>
                  <Text fw={700} size="sm" c={neutral.textPrimary}>
                    Razorpay API Connectivity
                  </Text>
                  <Text size="xs" c={neutral.textMuted}>
                    Key ID: {settings?.razorpayKeyId || 'rzp_test_2xGYyaqTbp0HNw'} &bull; UPI: {settings?.merchantUpiId || 'payu-demo@okhdfcbank'}
                  </Text>
                </Stack>
                <Button variant="primary" loading={testingRazorpay} onClick={handleVerifyRazorpay}>
                  Verify Gateway Now
                </Button>
              </Group>
            </Stack>
          </Card>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
