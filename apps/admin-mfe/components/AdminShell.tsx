'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ActionIcon,
  Avatar,
  Box,
  Center,
  Drawer,
  Group,
  Loader,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import {
  IconChevronsLeft,
  IconChevronsRight,
  IconFileInvoice,
  IconLinkPlus,
  IconLogout,
  IconMenu2,
  IconSettings,
  IconUserShield,
} from '@tabler/icons-react';
import { useAuth } from '../hooks/useAuth';
import { BrandWordmark } from './BrandWordmark';
import { Button } from './ui';
import { neutral } from '../styles/tokens';

const NAV_ITEMS = [
  { href: '/', label: 'Link Generator', icon: IconLinkPlus },
  { href: '/orders', label: 'Requests', icon: IconFileInvoice },
  { href: '/account', label: 'Account', icon: IconUserShield },
  { href: '/settings', label: 'Settings', icon: IconSettings },
];

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'A';
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, loading, logout } = useAuth();
  const [drawerOpened, { open: openDrawer, close: closeDrawer }] = useDisclosure(false);
  const [collapsed, setCollapsed] = React.useState(false);

  const isLoginRoute = pathname === '/login';

  useEffect(() => {
    if (!loading && !isAuthenticated && !isLoginRoute) {
      router.replace('/login');
    } else if (!loading && isAuthenticated && isLoginRoute) {
      router.replace('/');
    }
  }, [loading, isAuthenticated, isLoginRoute, router]);

  if (isLoginRoute) {
    if (loading || isAuthenticated) {
      return (
        <Center mih="100vh" bg={neutral.bg}>
          <Loader color="amber" size="md" />
        </Center>
      );
    }
    return <Box style={{ minHeight: '100vh', backgroundColor: neutral.surface }}>{children}</Box>;
  }

  if (loading || !isAuthenticated || !user) {
    return (
      <Center mih="100vh" bg={neutral.bg}>
        <Loader color="amber" size="md" />
      </Center>
    );
  }

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNavLinks = (isCollapsed: boolean, lightSurface = false, onNavigate?: () => void) => (
    <Box component="nav" aria-label="Primary navigation">
      <Stack gap={6}>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          const linkNode = (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                minHeight: 44,
                padding: '0 14px',
                borderRadius: 8,
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: active ? 700 : 500,
                backgroundColor: active ? '#d97706' : 'transparent',
                color: active || !lightSurface ? '#ffffff' : neutral.textPrimary,
                border: lightSurface && !active ? `1px solid ${neutral.border}` : '1px solid transparent',
                justifyContent: isCollapsed ? 'center' : 'flex-start',
              }}
            >
              <Icon size={18} stroke={2} style={{ flexShrink: 0 }} />
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          );

          if (isCollapsed) {
            return (
              <Tooltip key={item.href} label={item.label} position="right" withinPortal={false}>
                {linkNode}
              </Tooltip>
            );
          }

          return linkNode;
        })}
      </Stack>
    </Box>
  );

  return (
    <div className="fitos-shell">
      <header className="fitos-mobile-topbar">
        <Group gap="sm" wrap="nowrap">
          <ActionIcon
            variant="subtle"
            color="gray"
            onClick={openDrawer}
            aria-label="Open navigation menu"
            style={{ color: '#ffffff', minWidth: 44, minHeight: 44 }}
          >
            <IconMenu2 size={22} />
          </ActionIcon>
          <Link href="/" style={{ textDecoration: 'none' }}>
            <BrandWordmark inverted />
          </Link>
        </Group>
        <Avatar radius="sm" size={32} style={{ backgroundColor: '#ffffff', color: '#0f172a', fontWeight: 700, fontSize: 12 }}>
          {initialsOf(user.name)}
        </Avatar>
      </header>

      <Drawer
        opened={drawerOpened}
        onClose={closeDrawer}
        withinPortal={false}
        size={272}
        title={<BrandWordmark />}
        zIndex={1000}
      >
        <Stack justify="space-between" h="calc(100dvh - 88px)" gap="md">
          {renderNavLinks(false, true, closeDrawer)}
          <Stack gap="sm">
            <Box
              p="sm"
              style={{
                border: `1px solid ${neutral.border}`,
                borderRadius: 8,
                backgroundColor: neutral.surfaceSubtle,
              }}
            >
              <Text size="sm" fw={700} c={neutral.textPrimary}>
                {user.name}
              </Text>
              <Text size="xs" c={neutral.textSecondary} style={{ wordBreak: 'break-all' }}>
                {user.email}
              </Text>
            </Box>
            <Button
              variant="danger"
              full
              leftSection={<IconLogout size={16} />}
              onClick={() => {
                closeDrawer();
                logout();
              }}
            >
              Logout
            </Button>
          </Stack>
        </Stack>
      </Drawer>

      <div className="fitos-body-layout">
        <aside className={`fitos-desktop-sidebar${collapsed ? ' collapsed' : ''}`}>
          <Stack justify="space-between" h="100%" p={collapsed ? 12 : 16} gap="lg">
            <Stack gap="lg">
              <Group justify="space-between" align="center" wrap="nowrap">
                <Link href="/" style={{ textDecoration: 'none' }}>
                  <BrandWordmark inverted compact={collapsed} />
                </Link>
                <UnstyledButton
                  onClick={() => setCollapsed((c) => !c)}
                  aria-label="Toggle sidebar"
                  style={{
                    color: '#cbd5e1',
                    minWidth: 32,
                    minHeight: 32,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 6,
                  }}
                >
                  {collapsed ? <IconChevronsRight size={18} /> : <IconChevronsLeft size={18} />}
                </UnstyledButton>
              </Group>

              <Box h={1} w="100%" bg="#1e293b" />

              {renderNavLinks(collapsed)}
            </Stack>

            <Box
              p={collapsed ? 8 : 12}
              style={{
                backgroundColor: '#1e293b',
                borderRadius: 8,
                border: '1px solid #334155',
              }}
            >
              {!collapsed && (
                <Stack gap={2} mb="xs">
                  <Text size="xs" fw={700} c="#ffffff">
                    {user.name}
                  </Text>
                  <Text size="xs" c="#cbd5e1" style={{ wordBreak: 'break-all' }}>
                    {user.email}
                  </Text>
                </Stack>
              )}
              <Button
                variant="danger"
                size="xs"
                full
                leftSection={<IconLogout size={15} />}
                onClick={logout}
              >
                {collapsed ? '' : 'Logout'}
              </Button>
            </Box>
          </Stack>
        </aside>

        <main className="fitos-main-content">
          <div className="fitos-page-container">{children}</div>
        </main>
      </div>
    </div>
  );
}
