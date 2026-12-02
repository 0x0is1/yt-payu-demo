'use client';

import React from 'react';
import { Box, Group, SimpleGrid, Text } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import type { CheckoutStep } from '../../../../context/CheckoutContext';
import { Card } from '../../../../components/ui';
import { neutral, semantic } from '../../../../styles/tokens';

const STEPS = [
  { key: 'customer_details', label: 'Member & Regime' },
  { key: 'payment_selection', label: 'Payment Method' },
];

function resolveActiveIndex(step: CheckoutStep): number {
  if (step === 'customer_details') return 0;
  if (step === 'payment_selection' || step === 'verifying_payment') return 1;
  if (step === 'success') return 2;
  return 0;
}

export function CheckoutStepper({ step }: { step: CheckoutStep }) {
  const activeIdx = resolveActiveIndex(step);

  return (
    <Card padding="sm" style={{ marginBottom: 16 }}>
      <SimpleGrid cols={2} spacing="xs">
        {STEPS.map((s, idx) => {
          const completed = idx < activeIdx;
          const active = idx === activeIdx;

          return (
            <Box
              key={s.key}
              px="sm"
              py={8}
              style={{
                minHeight: 44,
                borderRadius: 8,
                border: active
                  ? '2px solid #d97706'
                  : completed
                    ? `1px solid ${semantic.success}`
                    : `1px solid ${neutral.border}`,
                backgroundColor: active
                  ? '#fffbeb'
                  : completed
                    ? '#f0fdf4'
                    : neutral.surfaceSubtle,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Group gap={8} wrap="nowrap" style={{ width: '100%' }}>
                <Box
                  w={24}
                  h={24}
                  style={{
                    borderRadius: 999,
                    backgroundColor: completed
                      ? semantic.success
                      : active
                        ? '#d97706'
                        : neutral.surface,
                    border: `1px solid ${completed ? semantic.success : active ? '#d97706' : neutral.border}`,
                    color: completed || active ? '#ffffff' : neutral.textMuted,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 12,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {completed ? <IconCheck size={14} /> : idx + 1}
                </Box>
                <Text
                  size="xs"
                  fw={active || completed ? 700 : 500}
                  c={active || completed ? neutral.textPrimary : neutral.textMuted}
                  style={{ lineHeight: 1.25 }}
                >
                  {s.label}
                </Text>
              </Group>
            </Box>
          );
        })}
      </SimpleGrid>
    </Card>
  );
}
