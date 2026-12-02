import { createTheme } from '@mantine/core';
import type { MantineColorsTuple } from '@mantine/core';

export const indigo: MantineColorsTuple = [
  '#eef2ff',
  '#e0e7ff',
  '#c7d2fe',
  '#a5b4fc',
  '#818cf8',
  '#6366f1',
  '#4f46e5',
  '#4338ca',
  '#3730a3',
  '#312e81',
];

export const teal: MantineColorsTuple = [
  '#f0fdfa',
  '#ccfbf1',
  '#99f6e4',
  '#5eead4',
  '#2dd4bf',
  '#14b8a6',
  '#0d9488',
  '#0f766e',
  '#115e59',
  '#134e4a',
];

export const amber: MantineColorsTuple = [
  '#fffbeb',
  '#fef3c7',
  '#fde68a',
  '#fcd34d',
  '#fbbf24',
  '#f59e0b',
  '#d97706',
  '#b45309',
  '#92400e',
  '#78350f',
];

export const gray: MantineColorsTuple = [
  '#f8fafc',
  '#f1f5f9',
  '#e2e8f0',
  '#cbd5e1',
  '#94a3b8',
  '#64748b',
  '#475569',
  '#334155',
  '#1e293b',
  '#0f172a',
];

export const neutral = {
  bg: '#f7f7f8',
  surface: '#ffffff',
  surfaceSubtle: '#f8fafc',
  border: '#e2e8f0',
  borderStrong: '#cbd5e1',
  textPrimary: '#0f172a',
  textSecondary: '#1e293b',
  textMuted: '#334155',
} as const;

export const semantic = {
  success: '#16a34a',
  successLight: '#dcfce7',
  danger: '#dc2626',
  dangerLight: '#fee2e2',
  warning: '#d97706',
  warningLight: '#fef3c7',
  info: '#2563eb',
  infoLight: '#dbeafe',
  onLight: {
    success: '#15803d',
    info: '#1d4ed8',
    warning: '#92400e',
    danger: '#b91c1c',
  },
} as const;

export const roleAccent = {
  admin: '#0f172a',
  merchant: '#0f766e',
  settlement: '#b45309',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pageGutter: 24,
} as const;

export const radius = {
  sm: 6,
  md: 8,
  lg: 10,
  xl: 14,
  pill: 999,
} as const;

export const shadows = {
  xs: '0 1px 2px rgba(15, 23, 42, 0.04)',
  sm: '0 1px 3px rgba(15, 23, 42, 0.06)',
  md: '0 4px 12px rgba(15, 23, 42, 0.08)',
  lg: '0 10px 24px rgba(15, 23, 42, 0.12)',
} as const;

export const theme = createTheme({
  primaryColor: 'amber',
  colors: {
    indigo,
    teal,
    amber,
    gray,
  },
  fontFamily: 'var(--font-inter), Inter, system-ui, -apple-system, sans-serif',
  headings: {
    fontFamily: 'var(--font-inter), Inter, system-ui, -apple-system, sans-serif',
    fontWeight: '700',
  },
  defaultRadius: 'md',
  components: {
    Button: {
      defaultProps: {
        radius: 'md',
      },
      styles: {
        root: {
          minHeight: '44px',
          fontWeight: 600,
        },
      },
    },
    InputWrapper: {
      styles: {
        label: {
          fontSize: '0.8125rem',
          fontWeight: 600,
          color: '#0f172a',
          marginBottom: '4px',
        },
      },
    },
    TextInput: {
      styles: {
        input: {
          minHeight: '44px',
          color: '#0f172a',
          borderColor: '#e2e8f0',
        },
      },
    },
    PasswordInput: {
      styles: {
        input: {
          minHeight: '44px',
          color: '#0f172a',
          borderColor: '#e2e8f0',
        },
      },
    },
    NumberInput: {
      styles: {
        input: {
          minHeight: '44px',
          color: '#0f172a',
          borderColor: '#e2e8f0',
        },
      },
    },
    NativeSelect: {
      styles: {
        input: {
          minHeight: '44px',
          color: '#0f172a',
          borderColor: '#e2e8f0',
        },
      },
    },
    Card: {
      defaultProps: {
        radius: 'lg',
        withBorder: true,
      },
      styles: {
        root: {
          borderColor: '#e2e8f0',
          backgroundColor: '#ffffff',
        },
      },
    },
    Modal: {
      defaultProps: {
        withinPortal: false,
        radius: 'lg',
      },
    },
    Drawer: {
      defaultProps: {
        withinPortal: false,
      },
    },
    Tooltip: {
      defaultProps: {
        withinPortal: false,
      },
    },
  },
});
