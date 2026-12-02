'use client';

import type { ReactNode } from 'react';
import { Table as MantineTable } from '@mantine/core';
import { neutral } from '../../styles/tokens';

export interface Column<T> {
  key: string;
  header: ReactNode;
  align?: 'left' | 'right' | 'center';
  render: (row: T) => ReactNode;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  empty,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
}) {
  if (rows.length === 0 && empty) {
    return <>{empty}</>;
  }

  return (
    <MantineTable.ScrollContainer minWidth={820}>
      <MantineTable highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
        <MantineTable.Thead style={{ backgroundColor: neutral.surfaceSubtle }}>
          <MantineTable.Tr>
            {columns.map((col) => (
              <MantineTable.Th
                key={col.key}
                style={{
                  textAlign: col.align ?? 'left',
                  fontSize: 12,
                  fontWeight: 700,
                  color: neutral.textMuted,
                  textTransform: 'uppercase',
                  letterSpacing: 0.4,
                }}
              >
                {col.header}
              </MantineTable.Th>
            ))}
          </MantineTable.Tr>
        </MantineTable.Thead>
        <MantineTable.Tbody>
          {rows.map((row) => (
            <MantineTable.Tr key={rowKey(row)}>
              {columns.map((col) => (
                <MantineTable.Td key={col.key} style={{ textAlign: col.align ?? 'left' }}>
                  {col.render(row)}
                </MantineTable.Td>
              ))}
            </MantineTable.Tr>
          ))}
        </MantineTable.Tbody>
      </MantineTable>
    </MantineTable.ScrollContainer>
  );
}
