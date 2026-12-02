import React from 'react';
import { Box, Group, Text } from '@mantine/core';

interface BrandWordmarkProps {
  inverted?: boolean;
  subtitle?: string;
  compact?: boolean;
}

export function BrandWordmark({
  inverted = false,
  subtitle = 'by YourTrainer',
  compact = false,
}: BrandWordmarkProps) {
  const titleColor = inverted ? '#ffffff' : '#0f172a';
  const subColor = inverted ? '#cbd5e1' : '#334155';

  return (
    <Group gap={10} wrap="nowrap">
      <img
        src="/logo.png"
        alt="PayLink"
        style={{
          width: 34,
          height: 34,
          borderRadius: 8,
          objectFit: 'cover',
          flexShrink: 0,
        }}
      />
      {!compact && (
        <Box style={{ lineHeight: 1.15 }}>
          <Text fw={800} size="sm" c={titleColor}>
            PayLink
          </Text>
          <Text size="xs" c={subColor} fw={500}>
            {subtitle}
          </Text>
        </Box>
      )}
    </Group>
  );
}
