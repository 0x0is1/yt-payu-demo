'use client';

import type { ReactNode } from 'react';
import { Box, Group, Paper, SimpleGrid, Text, ThemeIcon } from '@mantine/core';
import { IconArrowDown, IconArrowUp, IconMinus } from '@tabler/icons-react';
import { neutral, roleAccent, semantic } from '../../styles/tokens';

type Tone = 'success' | 'danger' | 'warn' | 'info' | 'purple' | 'brand' | 'muted';

const TONE_COLOR: Record<Tone, string> = {
  success: semantic.success,
  danger: semantic.danger,
  warn: semantic.warning,
  info: semantic.info,
  purple: '#7c3aed',
  brand: roleAccent.admin,
  muted: neutral.textMuted,
};

export function Stat({
  label,
  value,
  tone = 'brand',
  trend,
  trendDirection,
  icon,
  chart,
  badge,
  onClick,
}: {
  label: string;
  value: ReactNode;
  tone?: Tone;
  trend?: ReactNode;
  trendDirection?: 'up' | 'down' | 'neutral';
  icon?: ReactNode;
  chart?: ReactNode;
  badge?: ReactNode;
  onClick?: () => void;
}) {
  const color = TONE_COLOR[tone];

  return (
    <Paper
      withBorder
      p="md"
      radius="md"
      shadow="xs"
      style={{
        cursor: onClick ? 'pointer' : undefined,
        borderColor: neutral.border,
        backgroundColor: neutral.surface,
      }}
      onClick={onClick}
    >
      <Group justify="space-between" align="flex-start" wrap="nowrap" mb={6}>
        <div>
          <Text size="xs" fw={700} c={neutral.textMuted} tt="uppercase" style={{ letterSpacing: 0.6 }}>
            {label}
          </Text>
          <Text
            fw={800}
            style={{
              color,
              fontSize: 'clamp(1.25rem, 2.5vw, 1.65rem)',
              lineHeight: 1.2,
              marginTop: 4,
            }}
          >
            {value}
          </Text>
        </div>
        <Group gap={8} align="center">
          {chart && <Box>{chart}</Box>}
          {icon && (
            <ThemeIcon
              size={38}
              radius="md"
              variant="filled"
              style={{
                backgroundColor: color,
                color: '#ffffff',
              }}
            >
              {icon}
            </ThemeIcon>
          )}
          {badge}
        </Group>
      </Group>

      {trend && (
        <Group gap={6} mt={6} align="center">
          {trendDirection === 'up' && <IconArrowUp size={14} color={semantic.success} />}
          {trendDirection === 'down' && <IconArrowDown size={14} color={semantic.danger} />}
          {trendDirection === 'neutral' && <IconMinus size={14} color={neutral.textMuted} />}
          <Text size="xs" c={neutral.textSecondary}>
            {trend}
          </Text>
        </Group>
      )}
    </Paper>
  );
}

export function StatGrid({ children, cols = 4 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  return (
    <SimpleGrid cols={{ base: 2, sm: cols === 4 ? 2 : cols, md: cols }} mb="lg" spacing="md">
      {children}
    </SimpleGrid>
  );
}
