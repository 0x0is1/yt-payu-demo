'use client';

import { notifications } from '@mantine/notifications';

export const Notify = {
  success: (message: string, title = 'Completed') =>
    notifications.show({
      title,
      message,
      color: 'green',
      autoClose: 3500,
    }),
  error: (message: string, title = 'Error') =>
    notifications.show({
      title,
      message,
      color: 'red',
      autoClose: 5000,
    }),
  info: (message: string, title = 'Update') =>
    notifications.show({
      title,
      message,
      color: 'amber',
      autoClose: 3500,
    }),
};
