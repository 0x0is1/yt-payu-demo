'use client';

import { Skeleton as MantineSkeleton, Stack } from '@mantine/core';

export function PageSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <Stack gap="md">
      <MantineSkeleton height={32} width="45%" radius="md" />
      <MantineSkeleton height={120} radius="md" />
      {Array.from({ length: rows }).map((_, i) => (
        <MantineSkeleton key={i} height={56} radius="md" />
      ))}
    </Stack>
  );
}
