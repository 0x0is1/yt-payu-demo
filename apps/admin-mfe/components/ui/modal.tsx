'use client';

import type { ReactNode } from 'react';
import { ActionIcon, Box, Group, Modal as MantineModal, ScrollArea, Title } from '@mantine/core';
import { IconX } from '@tabler/icons-react';
import { neutral } from '../../styles/tokens';

type Size = 'sm' | 'md' | 'lg';

const SIZE_PX: Record<Size, number> = { sm: 440, md: 580, lg: 760 };

export function Modal({
  open,
  opened,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}: {
  open?: boolean;
  opened?: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: Size;
}) {
  const isOpened = opened !== undefined ? opened : Boolean(open);

  return (
    <MantineModal
      opened={isOpened}
      onClose={onClose}
      withinPortal={false}
      withCloseButton={false}
      size={SIZE_PX[size]}
      radius="md"
      padding={0}
      zIndex={1000}
      styles={{
        root: { zIndex: 1000 },
        body: { padding: 0, display: 'flex', flexDirection: 'column', maxHeight: '85vh', color: neutral.textPrimary },
        content: {
          display: 'flex',
          flexDirection: 'column',
          maxWidth: 'calc(100vw - 24px)',
          margin: '0 auto',
          color: neutral.textPrimary,
          backgroundColor: neutral.surface,
          border: `1px solid ${neutral.border}`,
        },
      }}
    >
      {title !== undefined && (
        <Box>
          <Group justify="space-between" px="md" py="sm" wrap="nowrap">
            <Title order={3} style={{ color: neutral.textPrimary, fontSize: 16, fontWeight: 700 }}>
              {title}
            </Title>
            <ActionIcon
              variant="subtle"
              color="gray"
              onClick={onClose}
              aria-label="Close modal"
              style={{ minWidth: 44, minHeight: 44 }}
            >
              <IconX size={18} />
            </ActionIcon>
          </Group>
          <Box h={1} w="100%" bg={neutral.border} />
        </Box>
      )}
      <ScrollArea.Autosize mah="70vh" style={{ flex: '1 1 auto' }}>
        <Box p="md" c={neutral.textPrimary}>
          {children}
        </Box>
      </ScrollArea.Autosize>
      {footer && (
        <Box>
          <Box h={1} w="100%" bg={neutral.border} />
          <Group justify="flex-end" px="md" py="sm" gap="xs">
            {footer}
          </Group>
        </Box>
      )}
    </MantineModal>
  );
}
