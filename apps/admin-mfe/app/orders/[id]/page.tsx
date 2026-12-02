import React from 'react';
import { Stack } from '@mantine/core';
import { PageHeader } from '../../../components/ui';
import { OrderDetailView } from './components/OrderDetailView';

export const metadata = {
  title: 'Order Detail | PayLink',
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Stack gap="lg">
      <PageHeader
        meta="ACID & Saga Audit"
        title={`Order Inspector — ${id}`}
        subtitle="Inspect tax compliance breakdowns, gateway attempts, and persisted saga compensation states."
      />
      <OrderDetailView orderId={id} />
    </Stack>
  );
}
