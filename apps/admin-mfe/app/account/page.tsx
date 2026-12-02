import React from 'react';
import { Stack } from '@mantine/core';
import { PageHeader } from '../../components/ui';
import { AccountViewer } from './components/AccountViewer';

export const metadata = {
  title: 'Account | PayLink',
};

export default function AccountPage() {
  return (
    <Stack gap="lg">
      <PageHeader
        meta="Identity & Governance"
        title="Administrator Account Viewer"
        subtitle="Inspect active session credentials, merchant registration entity details, and settlement health."
      />
      <AccountViewer />
    </Stack>
  );
}
