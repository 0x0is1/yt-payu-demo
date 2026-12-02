'use client';

import { Skeleton as MantineSkeleton, Stack } from '@mantine/core';

export function CheckoutSkeleton() {
  return (
    <Stack gap="md">
      <MantineSkeleton height={48} radius="md" />
      <MantineSkeleton height={240} radius="md" />
    </Stack>
  );
}
