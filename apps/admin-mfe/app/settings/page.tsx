import React from 'react';
import { Grid, GridCol, Stack } from '@mantine/core';
import { PageHeader } from '../../components/ui';
import { SettingsForm } from './components/SettingsForm';
import { TestCredentialsCard } from './components/TestCredentialsCard';

export const metadata = {
  title: 'Settings | PayLink',
};

export default function SettingsPage() {
  return (
    <Stack gap="lg">
      <PageHeader
        meta="System Administration"
        title="Merchant Settings & System Configuration"
        subtitle="Configure registered tax origin state, UPI & NEFT settlement endpoints, and test gateway diagnostics."
      />
      <Grid gutter="lg">
        <GridCol span={{ base: 12, lg: 8 }}>
          <SettingsForm />
        </GridCol>
        <GridCol span={{ base: 12, lg: 4 }}>
          <TestCredentialsCard />
        </GridCol>
      </Grid>
    </Stack>
  );
}
