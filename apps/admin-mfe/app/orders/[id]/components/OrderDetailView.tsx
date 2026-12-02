'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert, Box, Group, SimpleGrid, Stack, Tabs, Text, ThemeIcon, Title } from '@mantine/core';
import {
  IconAlertCircle,
  IconArrowLeft,
  IconCheck,
  IconExternalLink,
  IconGitBranch,
  IconHistory,
  IconReceiptTax,
  IconRefresh,
} from '@tabler/icons-react';
import { useAuth } from '../../../../hooks/useAuth';
import { useAdminOrders, type OrderItem } from '../../../../context/AdminOrdersContext';
import { Badge, Button, Card, EmptyState, Notify, PageSkeleton, orderStatusTone } from '../../../../components/ui';
import { ConfirmUpiModal } from '../../components/ConfirmUpiModal';
import { ConfirmBankModal } from '../../components/ConfirmBankModal';
import { neutral, semantic } from '../../../../styles/tokens';

interface SagaRecord {
  id: string;
  orderId: string;
  sagaType: string;
  idempotencyKey: string;
  status: string;
  currentStep: string;
  errorMessage?: string | null;
  compensatedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export function OrderDetailView({ orderId }: { orderId: string }) {
  const { getAuthToken } = useAuth();
  const { retryOrder, confirmUpi, confirmBank } = useAdminOrders();
  const [order, setOrder] = useState<OrderItem | null>(null);
  const [sagas, setSagas] = useState<SagaRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [upiModalOpen, setUpiModalOpen] = useState(false);
  const [bankModalOpen, setBankModalOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const authToken = await getAuthToken();
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:4000';
      const res = await fetch(`${backendUrl}/api/admin/orders/${encodeURIComponent(orderId)}`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.order) {
        setError(data.error || 'Order record not found.');
      } else {
        setOrder(data.order);
        setSagas(Array.isArray(data.sagas) ? data.sagas : []);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load order details.');
    } finally {
      setLoading(false);
    }
  }, [orderId, getAuthToken]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  if (loading && !order) {
    return <PageSkeleton rows={4} />;
  }

  if (error || !order) {
    return (
      <Stack gap="md">
        <Link href="/orders" style={{ textDecoration: 'none' }}>
          <Button variant="secondary" leftSection={<IconArrowLeft size={16} />}>
            Back to Requests
          </Button>
        </Link>
        <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
          {error || 'Order record unavailable.'}
        </Alert>
      </Stack>
    );
  }

  const checkoutUrl = `${process.env.NEXT_PUBLIC_CHECKOUT_URL || 'http://localhost:3001'}/pay/${order.identifierId}`;

  const handleRetry = async () => {
    const ok = await retryOrder(order.id, 1440);
    if (ok) {
      Notify.success(`Expiry extended +24h for ${order.id}`);
      loadDetail();
    } else {
      Notify.error('Failed to extend order expiry');
    }
  };

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="center" wrap="wrap">
        <Link href="/orders" style={{ textDecoration: 'none' }}>
          <Button variant="secondary" leftSection={<IconArrowLeft size={16} />}>
            Back to Requests
          </Button>
        </Link>
        <Group gap="xs" wrap="wrap">
          {(order.status === 'upi_claimed' || order.status === 'upi_marked_paid') && (
            <Button variant="primary" leftSection={<IconCheck size={16} />} onClick={() => setUpiModalOpen(true)}>
              Confirm UPI
            </Button>
          )}
          {(order.status === 'bank_claimed' || order.status === 'bank_marked_paid') && (
            <Button variant="primary" leftSection={<IconCheck size={16} />} onClick={() => setBankModalOpen(true)}>
              Confirm Bank
            </Button>
          )}
          {order.status === 'expired' && (
            <Button variant="secondary" leftSection={<IconRefresh size={16} />} onClick={handleRetry}>
              Retry +24h
            </Button>
          )}
          <Button
            variant="secondary"
            leftSection={<IconExternalLink size={16} />}
            onClick={() => window.open(checkoutUrl, '_blank', 'noopener,noreferrer')}
          >
            Open Checkout Link
          </Button>
        </Group>
      </Group>

      <Card padding="lg">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Group gap="xs" wrap="wrap">
              <Title order={2} c={neutral.textPrimary}>
                {order.id}
              </Title>
              <Badge tone={orderStatusTone(order.status)} size="md">
                {order.status}
              </Badge>
              {order.isForeign && <Badge tone="info">Foreign Export</Badge>}
              {order.isFreeTrial && <Badge tone="purple">Free Trial</Badge>}
            </Group>
            <Text size="sm" c={neutral.textMuted}>
              Token: {order.identifierId} &bull; Program: {order.programDuration || '1 Month'}
            </Text>
          </Stack>

          <Stack gap={2} align="flex-end">
            <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase">
              Total Invoice Value
            </Text>
            <Text fw={800} size="xl" c={neutral.textPrimary}>
              INR {Number(order.totalAmount || order.baseAmount).toFixed(2)}
            </Text>
          </Stack>
        </Group>
      </Card>

      <Tabs defaultValue="overview" color="amber">
        <Tabs.List mb="md">
          <Tabs.Tab value="overview" leftSection={<IconReceiptTax size={15} />}>
            Tax & Customer
          </Tabs.Tab>
          <Tabs.Tab value="attempts" leftSection={<IconHistory size={15} />}>
            Attempts ({order.attempts.length})
          </Tabs.Tab>
          <Tabs.Tab value="sagas" leftSection={<IconGitBranch size={15} />}>
            Saga Ledger ({sagas.length})
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="overview">
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
            <Card padding="lg">
              <Text fw={700} size="sm" c={neutral.textPrimary} mb="md">
                Customer & Payment Details
              </Text>
              {[
                ['Customer Name', order.customerName || 'Not submitted yet'],
                ['Customer Email', order.customerEmail || 'Not provided'],
                ['Customer Type', order.isForeign ? 'International / Foreign' : 'Indian Domestic'],
                ['Payment Method', order.paymentMethod || 'Not selected'],
                ['UPI Reference', order.upiTransactionId || 'N/A'],
                ['Bank UTR Reference', order.bankReferenceId || 'N/A'],
              ].map(([label, val], idx) => (
                <Box key={label}>
                  {idx > 0 && <Box h={1} w="100%" bg={neutral.border} my={8} />}
                  <Group justify="space-between" wrap="wrap">
                    <Text size="sm" c={neutral.textMuted}>
                      {label}
                    </Text>
                    <Text size="sm" fw={600} c={neutral.textPrimary}>
                      {val}
                    </Text>
                  </Group>
                </Box>
              ))}
            </Card>

            <Card padding="lg">
              <Text fw={700} size="sm" c={neutral.textPrimary} mb="md">
                GST & Settlement Breakdown
              </Text>
              {[
                ['Base Program Amount', `INR ${Number(order.baseAmount).toFixed(2)}`],
                ['GST Rate', `${order.isForeign ? 0 : Number(order.gstRate)}%`],
                ['GST Charged', `INR ${Math.max(0, Number(order.totalAmount) - Number(order.baseAmount)).toFixed(2)}`],
                ['Fixed Razorpay Cut (2%)', `INR ${Number(order.razorpayFee || 0).toFixed(2)}`],
                ['Total Payable', `INR ${Number(order.totalAmount).toFixed(2)}`],
                ['Expiry', order.expiresAt ? new Date(order.expiresAt).toLocaleString() : 'No Expiry'],
              ].map(([label, val], idx) => (
                <Box key={label}>
                  {idx > 0 && <Box h={1} w="100%" bg={neutral.border} my={8} />}
                  <Group justify="space-between" wrap="wrap">
                    <Text size="sm" c={neutral.textMuted}>
                      {label}
                    </Text>
                    <Text size="sm" fw={700} c={neutral.textPrimary}>
                      {val}
                    </Text>
                  </Group>
                </Box>
              ))}
            </Card>
          </SimpleGrid>
        </Tabs.Panel>

        <Tabs.Panel value="attempts">
          <Card padding="lg">
            {order.attempts.length === 0 ? (
              <EmptyState title="No attempts logged" description="No payment platform calls recorded yet for this order." />
            ) : (
              <Stack gap="sm">
                {order.attempts.map((a) => (
                  <Box
                    key={a.id}
                    p="sm"
                    style={{
                      backgroundColor: neutral.surfaceSubtle,
                      border: `1px solid ${neutral.border}`,
                      borderRadius: 8,
                    }}
                  >
                    <Group justify="space-between" wrap="wrap">
                      <Group gap="xs">
                        <Text fw={700} size="sm" tt="uppercase" c={neutral.textPrimary}>
                          {a.platform}
                        </Text>
                        <Badge tone={orderStatusTone(a.status)}>{a.status}</Badge>
                      </Group>
                      <Text size="xs" c={neutral.textMuted}>
                        {new Date(a.createdAt).toLocaleString()}
                      </Text>
                    </Group>
                    {a.referenceData && (
                      <Text size="xs" c={neutral.textSecondary} mt={4}>
                        Reference: {a.referenceData}
                      </Text>
                    )}
                  </Box>
                ))}
              </Stack>
            )}
          </Card>
        </Tabs.Panel>

        <Tabs.Panel value="sagas">
          <Card padding="lg">
            {sagas.length === 0 ? (
              <EmptyState title="No saga executions logged" description="Saga orchestrations will appear here when triggered." />
            ) : (
              <Stack gap="sm">
                {sagas.map((saga) => (
                  <Box
                    key={saga.id}
                    p="sm"
                    style={{
                      backgroundColor: neutral.surfaceSubtle,
                      border: `1px solid ${neutral.border}`,
                      borderRadius: 8,
                    }}
                  >
                    <Group justify="space-between" wrap="wrap" mb={4}>
                      <Group gap="xs">
                        <ThemeIcon size={24} radius="sm" color={saga.status === 'compensated' ? 'red' : 'green'} variant="filled">
                          <IconGitBranch size={14} />
                        </ThemeIcon>
                        <Text fw={700} size="sm" c={neutral.textPrimary}>
                          {saga.sagaType}
                        </Text>
                        <Badge tone={saga.status === 'completed' ? 'success' : saga.status === 'compensated' ? 'danger' : 'warn'}>
                          {saga.status}
                        </Badge>
                      </Group>
                      <Text size="xs" c={neutral.textMuted}>
                        Step: {saga.currentStep}
                      </Text>
                    </Group>
                    <Text size="xs" c={neutral.textSecondary}>
                      Idempotency Key: {saga.idempotencyKey}
                    </Text>
                    {saga.errorMessage && (
                      <Text size="xs" c={semantic.danger} mt={4}>
                        Error: {saga.errorMessage}
                      </Text>
                    )}
                  </Box>
                ))}
              </Stack>
            )}
          </Card>
        </Tabs.Panel>
      </Tabs>

      {upiModalOpen && (
        <ConfirmUpiModal
          order={order}
          onClose={() => setUpiModalOpen(false)}
          onConfirm={async (id, txnId) => {
            const ok = await confirmUpi(id, txnId);
            if (ok) loadDetail();
            return ok;
          }}
        />
      )}

      {bankModalOpen && (
        <ConfirmBankModal
          order={order}
          onClose={() => setBankModalOpen(false)}
          onConfirm={async (id, refId) => {
            const ok = await confirmBank(id, refId);
            if (ok) loadDetail();
            return ok;
          }}
        />
      )}
    </Stack>
  );
}
