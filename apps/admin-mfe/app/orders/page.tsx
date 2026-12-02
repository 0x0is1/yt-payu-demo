import React from 'react';
import Link from 'next/link';
import { Stack } from '@mantine/core';
import { IconLinkPlus } from '@tabler/icons-react';
import { Button, PageHeader } from '../../components/ui';
import { OrdersTable } from './components/OrdersTable';

export const metadata = {
  title: 'Requests | PayLink',
};

export default function OrdersPage() {
  return (
    <Stack gap="lg">
      <PageHeader
        meta="Settlement Ledger"
        title="Payment Requests & Reconciliation"
        subtitle="Monitor live checkout claims, reconcile UPI & bank UTRs, and inspect saga transaction logs."
        actions={
          <Link href="/" style={{ textDecoration: 'none' }}>
            <Button variant="primary" leftSection={<IconLinkPlus size={16} />}>
              New Pay Link
            </Button>
          </Link>
        }
      />
      <OrdersTable />
    </Stack>
  );
}
