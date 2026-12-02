'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { SimpleGrid, Stack } from '@mantine/core';
import { IconListDetails } from '@tabler/icons-react';
import { Button, PageHeader } from '../components/ui';
import { GeneratorForm, type GeneratedOrderResult } from './components/GeneratorForm';
import { GeneratedLinkCard } from './components/GeneratedLinkCard';

export default function GeneratorPage() {
  const [generated, setGenerated] = useState<GeneratedOrderResult | null>(null);

  return (
    <Stack gap="lg">
      <PageHeader
        meta="Merchant Operations"
        title="Payment Request Generator"
        subtitle="Create atomic payment links with automated GST determination and real-time reconciliation."
        actions={
          <Link href="/orders" style={{ textDecoration: 'none' }}>
            <Button variant="secondary" leftSection={<IconListDetails size={16} />}>
              View All Requests
            </Button>
          </Link>
        }
      />

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <GeneratorForm onGenerated={setGenerated} />
        <GeneratedLinkCard result={generated} onReset={() => setGenerated(null)} />
      </SimpleGrid>
    </Stack>
  );
}
