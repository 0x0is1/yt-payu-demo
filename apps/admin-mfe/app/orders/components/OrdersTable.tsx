'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Group, Stack, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import {
  IconCheck,
  IconClock,
  IconCurrencyRupee,
  IconEye,
  IconFileInvoice,
  IconHistory,
  IconRefresh,
} from '@tabler/icons-react';
import { useAdminOrders, type OrderItem } from '../../../context/AdminOrdersContext';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  FilterBar,
  FilterChip,
  Notify,
  PageSkeleton,
  SearchInput,
  Stat,
  StatGrid,
  orderStatusTone,
  type Column,
} from '../../../components/ui';
import { ConfirmUpiModal } from './ConfirmUpiModal';
import { ConfirmBankModal } from './ConfirmBankModal';
import { AttemptsModal } from './AttemptsModal';
import { neutral } from '../../../styles/tokens';

type FilterTab = 'all' | 'paid' | 'pending_review' | 'created' | 'expired';

function formatStatusLabel(status: string): string {
  if (status === 'paid') return 'Paid';
  if (status === 'trial_active') return 'Trial Active';
  if (status === 'upi_claimed' || status === 'upi_marked_paid') return 'UPI Claimed';
  if (status === 'bank_claimed' || status === 'bank_marked_paid') return 'Bank Claimed';
  if (status === 'expired') return 'Expired';
  return 'Created';
}

function isOrderExpired(order: OrderItem): boolean {
  if (order.status === 'expired') return true;
  if (!order.expiresAt || order.status === 'paid' || order.status === 'trial_active') return false;
  return new Date(order.expiresAt).getTime() < Date.now();
}

function computeOrderAmounts(order: OrderItem) {
  const base = Number(order.baseAmount || 0);
  const totalWithGst = Number(order.totalAmount ?? base);
  const gstCharged = Math.max(0, Math.round((totalWithGst - base) * 100) / 100);
  const razorpayFee = Number(order.razorpayFee || 0);
  const finalWithFees =
    order.paymentMethod === 'razorpay' || order.isForeign
      ? Math.round((totalWithGst + razorpayFee) * 100) / 100
      : totalWithGst;
  return { base, gstCharged, totalWithGst, razorpayFee, finalWithFees };
}

export function OrdersTable() {
  const { orders, loading, fetchOrders, retryOrder, confirmUpi, confirmBank } = useAdminOrders();
  const isMobile = useMediaQuery('(max-width: 768px)', false, { getInitialValueInEffect: true });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterTab>('all');
  const [upiModalOrder, setUpiModalOrder] = useState<OrderItem | null>(null);
  const [bankModalOrder, setBankModalOrder] = useState<OrderItem | null>(null);
  const [attemptsOrder, setAttemptsOrder] = useState<OrderItem | null>(null);

  const stats = useMemo(() => {
    const paidOrders = orders.filter((o) => o.status === 'paid' || o.status === 'trial_active');
    const pendingCount = orders.filter(
      (o) =>
        o.status === 'upi_claimed' ||
        o.status === 'bank_claimed' ||
        o.status === 'upi_marked_paid' ||
        o.status === 'bank_marked_paid'
    ).length;
    const totalGstCharged = orders.reduce((acc, o) => acc + computeOrderAmounts(o).gstCharged, 0);
    const totalRazorpayFees = orders.reduce(
      (acc, o) =>
        acc + (o.paymentMethod === 'razorpay' || o.isForeign ? computeOrderAmounts(o).razorpayFee : 0),
      0
    );
    const expiredCount = orders.filter((o) => isOrderExpired(o)).length;
    return {
      total: orders.length,
      paidCount: paidOrders.length,
      pendingCount,
      expiredCount,
      totalGstCharged,
      totalRazorpayFees,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const expired = isOrderExpired(order);
      if (statusFilter === 'paid' && order.status !== 'paid' && order.status !== 'trial_active') {
        return false;
      }
      if (
        statusFilter === 'pending_review' &&
        order.status !== 'upi_claimed' &&
        order.status !== 'bank_claimed' &&
        order.status !== 'upi_marked_paid' &&
        order.status !== 'bank_marked_paid'
      ) {
        return false;
      }
      if (statusFilter === 'created' && (order.status !== 'created' || expired)) {
        return false;
      }
      if (statusFilter === 'expired' && !expired) {
        return false;
      }

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        order.id.toLowerCase().includes(q) ||
        order.identifierId.toLowerCase().includes(q) ||
        (order.customerName || '').toLowerCase().includes(q) ||
        (order.customerEmail || '').toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter]);

  const handleRetry = async (orderId: string) => {
    const ok = await retryOrder(orderId, 1440);
    if (ok) {
      Notify.success(`Extended expiry (+24h) for ${orderId}`);
    } else {
      Notify.error(`Could not extend ${orderId}`);
    }
  };

  if (loading && orders.length === 0) {
    return <PageSkeleton rows={5} />;
  }

  const columns: Column<OrderItem>[] = [
    {
      key: 'id',
      header: 'Order ID',
      render: (order) => (
        <Stack gap={2}>
          <Link
            href={`/orders/${order.id}`}
            style={{ fontWeight: 700, color: '#0f172a', textDecoration: 'none' }}
          >
            {order.id}
          </Link>
          <Text size="xs" c={neutral.textMuted}>
            {order.programDuration || '1 Month'}
          </Text>
        </Stack>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (order) => (
        <Stack gap={2}>
          <Text size="sm" fw={600} c={neutral.textPrimary}>
            {order.customerName || 'Awaiting Customer'}
          </Text>
          <Text size="xs" c={neutral.textMuted}>
            {order.isForeign ? 'International (0% Extra GST)' : 'Domestic India'}
          </Text>
        </Stack>
      ),
    },
    {
      key: 'amounts',
      header: 'Base, GST & Razorpay Fee',
      render: (order) => {
        const { base, gstCharged, razorpayFee, finalWithFees } = computeOrderAmounts(order);
        return (
          <Stack gap={2}>
            <Text size="sm" fw={700} c={neutral.textPrimary}>
              {order.isFreeTrial ? 'Free Trial (INR 0.00)' : `INR ${base.toFixed(2)}`}
            </Text>
            <Text size="xs" c={neutral.textMuted}>
              GST: INR {gstCharged.toFixed(2)} &bull; RZP Fee: INR {razorpayFee.toFixed(2)}
            </Text>
            <Text size="xs" fw={700} c="#b45309">
              Total: INR {finalWithFees.toFixed(2)}
            </Text>
          </Stack>
        );
      },
    },
    {
      key: 'status',
      header: 'Status & Expiry',
      render: (order) => {
        const expired = isOrderExpired(order);
        const displayStatus = expired ? 'expired' : order.status;
        return (
          <Stack gap={4} align="flex-start">
            <Badge tone={orderStatusTone(displayStatus)}>{formatStatusLabel(displayStatus)}</Badge>
            <Text size="xs" c={neutral.textMuted}>
              {order.expiresAt ? new Date(order.expiresAt).toLocaleDateString() : 'No Expiry'}
            </Text>
          </Stack>
        );
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (order) => {
        const expired = isOrderExpired(order);
        return (
          <Group gap={6} justify="flex-end" wrap="wrap">
            {(order.status === 'upi_claimed' || order.status === 'upi_marked_paid') && (
              <Button size="xs" variant="primary" onClick={() => setUpiModalOrder(order)}>
                Confirm UPI
              </Button>
            )}
            {(order.status === 'bank_claimed' || order.status === 'bank_marked_paid') && (
              <Button size="xs" variant="primary" onClick={() => setBankModalOrder(order)}>
                Confirm Bank
              </Button>
            )}
            {expired && (
              <Button
                size="xs"
                variant="secondary"
                leftSection={<IconRefresh size={14} />}
                onClick={() => handleRetry(order.id)}
              >
                Retry +24h
              </Button>
            )}
            <Button
              size="xs"
              variant="secondary"
              leftSection={<IconHistory size={14} />}
              onClick={() => setAttemptsOrder(order)}
            >
              Attempts ({order.attempts.length})
            </Button>
            <Link href={`/orders/${order.id}`} style={{ textDecoration: 'none' }}>
              <Button size="xs" variant="ghost" leftSection={<IconEye size={14} />}>
                View
              </Button>
            </Link>
          </Group>
        );
      },
    },
  ];

  return (
    <Stack gap="lg">
      <StatGrid cols={4}>
        <Stat label="Total Requests" value={stats.total} tone="brand" icon={<IconFileInvoice size={18} />} />
        <Stat label="Paid & Trials" value={stats.paidCount} tone="success" icon={<IconCheck size={18} />} />
        <Stat
          label="GST Charged"
          value={`INR ${stats.totalGstCharged.toFixed(2)}`}
          tone="warn"
          icon={<IconClock size={18} />}
        />
        <Stat
          label="Razorpay Fees"
          value={`INR ${stats.totalRazorpayFees.toFixed(2)}`}
          tone="info"
          icon={<IconCurrencyRupee size={18} />}
        />
      </StatGrid>

      <Card padding="md">
        <FilterBar>
          <SearchInput
            value={search}
            onChange={setSearch}
            onClear={() => setSearch('')}
            placeholder="Search Order ID, customer name, email..."
          />
          <Button variant="secondary" leftSection={<IconRefresh size={16} />} onClick={fetchOrders}>
            Refresh
          </Button>
        </FilterBar>

        <Group gap="xs" wrap="wrap" mb="md">
          <FilterChip label="All" count={orders.length} active={statusFilter === 'all'} onClick={() => setStatusFilter('all')} />
          <FilterChip label="Paid" count={stats.paidCount} active={statusFilter === 'paid'} onClick={() => setStatusFilter('paid')} />
          <FilterChip
            label="Pending Review"
            count={stats.pendingCount}
            active={statusFilter === 'pending_review'}
            onClick={() => setStatusFilter('pending_review')}
          />
          <FilterChip label="Active Links" active={statusFilter === 'created'} onClick={() => setStatusFilter('created')} />
          <FilterChip
            label="Expired"
            count={stats.expiredCount}
            active={statusFilter === 'expired'}
            onClick={() => setStatusFilter('expired')}
          />
        </Group>

        {!isMobile ? (
          <DataTable
            rows={filteredOrders}
            columns={columns}
            rowKey={(o) => o.id}
            empty={
              <EmptyState
                title="No matching payment requests"
                description="Generate a new paylink or clear active search filters."
              />
            }
          />
        ) : (
          <Stack gap="sm">
            {filteredOrders.length === 0 ? (
              <EmptyState
                title="No matching payment requests"
                description="Generate a new paylink or clear active search filters."
              />
            ) : (
              filteredOrders.map((order) => {
                const expired = isOrderExpired(order);
                const displayStatus = expired ? 'expired' : order.status;
                const { base, gstCharged, razorpayFee, finalWithFees } = computeOrderAmounts(order);
                return (
                  <Card key={order.id} padding="md">
                    <Stack gap="sm">
                      <Group justify="space-between" align="center">
                        <Link href={`/orders/${order.id}`} style={{ fontWeight: 700, color: '#0f172a', textDecoration: 'none' }}>
                          {order.id}
                        </Link>
                        <Badge tone={orderStatusTone(displayStatus)}>{formatStatusLabel(displayStatus)}</Badge>
                      </Group>
                      <Group justify="space-between">
                        <Text size="sm" fw={600} c={neutral.textPrimary}>
                          {order.customerName || 'Awaiting Customer'}
                        </Text>
                        <Text size="sm" fw={700} c={neutral.textPrimary}>
                          INR {base.toFixed(2)}
                        </Text>
                      </Group>
                      <Text size="xs" c={neutral.textMuted}>
                        {order.programDuration || '1 Month'} &bull; GST: INR {gstCharged.toFixed(2)} &bull; RZP Fee: INR {razorpayFee.toFixed(2)}
                      </Text>
                      <Group justify="space-between">
                        <Text size="xs" c={neutral.textMuted}>
                          {order.expiresAt ? new Date(order.expiresAt).toLocaleDateString() : 'No Expiry'}
                        </Text>
                        <Text size="xs" fw={700} c="#b45309">
                          Total: INR {finalWithFees.toFixed(2)}
                        </Text>
                      </Group>
                      <Group gap="xs" wrap="wrap">
                        {(order.status === 'upi_claimed' || order.status === 'upi_marked_paid') && (
                          <Button size="xs" variant="primary" onClick={() => setUpiModalOrder(order)}>
                            Confirm UPI
                          </Button>
                        )}
                        {(order.status === 'bank_claimed' || order.status === 'bank_marked_paid') && (
                          <Button size="xs" variant="primary" onClick={() => setBankModalOrder(order)}>
                            Confirm Bank
                          </Button>
                        )}
                        {expired && (
                          <Button size="xs" variant="secondary" onClick={() => handleRetry(order.id)}>
                            Retry +24h
                          </Button>
                        )}
                        <Button size="xs" variant="secondary" onClick={() => setAttemptsOrder(order)}>
                          Attempts ({order.attempts.length})
                        </Button>
                      </Group>
                    </Stack>
                  </Card>
                );
              })
            )}
          </Stack>
        )}
      </Card>

      {upiModalOrder && (
        <ConfirmUpiModal order={upiModalOrder} onClose={() => setUpiModalOrder(null)} onConfirm={confirmUpi} />
      )}
      {bankModalOrder && (
        <ConfirmBankModal order={bankModalOrder} onClose={() => setBankModalOrder(null)} onConfirm={confirmBank} />
      )}
      {attemptsOrder && <AttemptsModal order={attemptsOrder} onClose={() => setAttemptsOrder(null)} />}
    </Stack>
  );
}
