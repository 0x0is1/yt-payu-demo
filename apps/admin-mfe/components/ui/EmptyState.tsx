'use client';

import type { ReactNode } from 'react';
import { Box, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { neutral } from '../../styles/tokens';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <Box
      py="xl"
      px="lg"
      style={{
        textAlign: 'center',
        border: `1px solid ${neutral.border}`,
        borderRadius: 10,
        backgroundColor: neutral.surface,
      }}
    >
      <Stack align="center" gap="xs">
        {icon && (
          <ThemeIcon size={44} radius="md" color="gray" variant="light">
            {icon}
          </ThemeIcon>
        )}
        <Title order={4} c={neutral.textPrimary}>
          {title}
        </Title>
        {description && (
          <Text size="sm" c={neutral.textMuted} maw={420}>
            {description}
          </Text>
        )}
        {action && <Box mt="xs">{action}</Box>}
      </Stack>
    </Box>
  );
}
