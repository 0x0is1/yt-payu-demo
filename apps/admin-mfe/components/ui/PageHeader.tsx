'use client';

import type { ReactNode } from 'react';
import { Box, Group, Stack, Text, Title } from '@mantine/core';
import { neutral } from '../../styles/tokens';

export function PageHeader({
  title,
  subtitle,
  meta,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Stack gap="sm" mb="lg">
      <Group justify="space-between" align="flex-start" wrap="wrap" gap="md">
        <Stack gap={4} style={{ minWidth: 0 }}>
          {meta && (
            <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase" style={{ letterSpacing: 0.6 }}>
              {meta}
            </Text>
          )}
          <Title order={1} c={neutral.textPrimary} style={{ fontSize: 'clamp(1.25rem, 2.5vw, 1.65rem)', lineHeight: 1.2 }}>
            {title}
          </Title>
          {subtitle && (
            <Text size="sm" c={neutral.textMuted}>
              {subtitle}
            </Text>
          )}
        </Stack>
        {actions && (
          <Group gap="xs" wrap="wrap">
            {actions}
          </Group>
        )}
      </Group>
      <Box h={1} w="100%" bg={neutral.border} />
    </Stack>
  );
}
