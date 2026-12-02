'use client';

import type { ReactNode } from 'react';
import { ActionIcon, Button, Chip, Group, NativeSelect, TextInput } from '@mantine/core';
import { IconSearch, IconX } from '@tabler/icons-react';

export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <Group gap="sm" mb="md" wrap="wrap" align="center">
      {children}
    </Group>
  );
}

export function SearchInput({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = 'Search requests...',
  withButton = false,
  buttonLabel = 'Search',
  autoFocus = false,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: (v: string) => void;
  onClear?: () => void;
  placeholder?: string;
  withButton?: boolean;
  buttonLabel?: string;
  autoFocus?: boolean;
}) {
  return (
    <Group gap={6} style={{ flex: 1, minWidth: 220 }} wrap="nowrap">
      <TextInput
        style={{ flex: 1 }}
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onSubmit) onSubmit(value);
          if (e.key === 'Escape' && onClear) onClear();
        }}
        placeholder={placeholder}
        autoFocus={autoFocus}
        leftSection={<IconSearch size={16} />}
        rightSection={
          value && onClear ? (
            <ActionIcon variant="subtle" color="gray" size="sm" onClick={onClear} aria-label="Clear search">
              <IconX size={14} />
            </ActionIcon>
          ) : undefined
        }
        aria-label={placeholder}
      />
      {withButton && onSubmit && (
        <Button onClick={() => onSubmit(value)} leftSection={<IconSearch size={16} />}>
          {buttonLabel}
        </Button>
      )}
    </Group>
  );
}

export function SelectField({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (v: string) => void;
  options: { label: string; value: string }[];
}) {
  return (
    <NativeSelect
      id={id}
      label={label}
      value={value}
      onChange={(e) => onChange(e.currentTarget.value)}
      data={options}
    />
  );
}

export function FilterChip({
  label,
  active,
  onClick,
  count,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  count?: number;
}) {
  return (
    <Chip checked={Boolean(active)} onChange={onClick} variant="filled" color="amber" radius="sm">
      {label}
      {count !== undefined ? ` (${count})` : ''}
    </Chip>
  );
}
