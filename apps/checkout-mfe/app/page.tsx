import React from 'react';
import { Box, Container, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconCreditCardPay, IconLock, IconShieldCheck } from '@tabler/icons-react';
import { Badge, Card } from '../components/ui';
import { neutral } from '../styles/tokens';

export default function CheckoutLandingPage() {
  return (
    <Container size="sm" py="xl">
      <Card padding="lg">
        <Stack gap="md" align="center" ta="center">
          <ThemeIcon size={56} radius="md" color="amber" variant="filled">
            <IconCreditCardPay size={30} />
          </ThemeIcon>
          <Badge tone="brand">Member Checkout Gateway</Badge>
          <Title order={1} c={neutral.textPrimary} style={{ fontSize: 'clamp(1.35rem, 3vw, 1.8rem)' }}>
            Open Your Merchant Payment Link
          </Title>
          <Text size="sm" c={neutral.textMuted} maw={460}>
            To complete your enrollment payment, use the unique paylink URL shared by your merchant administrator (`/pay/your-link-token`).
          </Text>
          <Box
            w="100%"
            p="md"
            style={{
              backgroundColor: neutral.surfaceSubtle,
              border: `1px solid ${neutral.border}`,
              borderRadius: 8,
            }}
          >
            <Group justify="center" gap="lg" wrap="wrap">
              <Group gap={6}>
                <IconLock size={16} color="#15803d" />
                <Text size="xs" fw={600} c={neutral.textSecondary}>
                  ACID Verified Ledger
                </Text>
              </Group>
              <Group gap={6}>
                <IconShieldCheck size={16} color="#b45309" />
                <Text size="xs" fw={600} c={neutral.textSecondary}>
                  Dynamic Indian GST Engine
                </Text>
              </Group>
            </Group>
          </Box>
        </Stack>
      </Card>
    </Container>
  );
}
