import type { ReactNode } from "react";
import { NavLink as RouterNavLink, useLocation } from "react-router";
import {
  ActionIcon,
  AppShell,
  Avatar,
  Badge,
  Burger,
  Group,
  Menu,
  NavLink,
  ScrollArea,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
  useComputedColorScheme,
  useMantineColorScheme,
} from "@mantine/core";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import {
  IconArrowLeft,
  IconDots,
  IconLogout,
  IconMoon,
  IconSun,
  IconWifi,
  IconWifiOff,
} from "@tabler/icons-react";
import { useAuth } from "../auth/AuthContext";
import { useLiveUpdates } from "../api/live";
import { visibleItems } from "../navigation";
import { ADMIN_GROUPS } from "../pages/admin/adminNav";
import { ROLE_LABELS } from "../lib/labels";
import classes from "./AppLayout.module.css";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** Pages of wide tables: they get the whole width of the screen. */
/** Pages that use the whole width of a wide screen; the home page ("/") too. */
const WIDE_PAGES = ["/admin", "/orders", "/work-log", "/board-history"];

function isActive(path: string, pathname: string): boolean {
  return path === "/" ? pathname === "/" : pathname.startsWith(path);
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout, hasRole } = useAuth();
  const { pathname } = useLocation();
  const [opened, { toggle, close }] = useDisclosure();
  const isMobile = useMediaQuery("(max-width: 48em)");
  const live = useLiveUpdates(Boolean(user));
  const { setColorScheme } = useMantineColorScheme();
  const scheme = useComputedColorScheme("light");

  const items = visibleItems(hasRole);
  // In the admin panel the left panel is the admin menu, with a way back.
  const inAdmin = pathname.startsWith("/admin");
  const bottomItems = items.filter((item) => item.mobile).slice(0, 4);

  const themeToggle = (
    <Tooltip label={scheme === "dark" ? "Світла тема" : "Темна тема"}>
      <ActionIcon
        variant="default"
        size="lg"
        onClick={() => setColorScheme(scheme === "dark" ? "light" : "dark")}
        aria-label="Змінити тему"
      >
        {scheme === "dark" ? <IconSun size={18} /> : <IconMoon size={18} />}
      </ActionIcon>
    </Tooltip>
  );

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 250, breakpoint: "sm", collapsed: { mobile: !opened } }}
      footer={
        isMobile
          ? { height: "calc(64px + env(safe-area-inset-bottom))" }
          : undefined
      }
      padding={{ base: "sm", sm: "lg" }}
    >
      <AppShell.Header className={classes.header}>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            <Burger
              opened={opened}
              onClick={toggle}
              hiddenFrom="sm"
              size="sm"
            />
            <Group gap={8} wrap="nowrap">
              <img src="/favicon.svg" alt="" width={30} height={30} />
              <Text fw={800} fz="lg" lts={-0.3}>
                FCat
              </Text>
              <Text c="dimmed" fz="sm" visibleFrom="xs">
                Operations
              </Text>
            </Group>
          </Group>

          <Group gap="sm" wrap="nowrap">
            <Tooltip
              label={live ? "Живі оновлення увімкнені" : "Немає живих оновлень"}
            >
              <Badge
                variant="light"
                color={live ? "teal" : "gray"}
                leftSection={
                  live ? <IconWifi size={12} /> : <IconWifiOff size={12} />
                }
                visibleFrom="sm"
              >
                {live ? "Online" : "Offline"}
              </Badge>
            </Tooltip>
            {themeToggle}
            <Menu position="bottom-end" width={240} shadow="md">
              <Menu.Target>
                <UnstyledButton className={classes.user} aria-label="Профіль">
                  <Group gap={8} wrap="nowrap">
                    <Avatar color="brand" radius="xl" size={34}>
                      {initials(user?.fullName ?? "")}
                    </Avatar>
                    <Stack gap={0} visibleFrom="md" style={{ lineHeight: 1.1 }}>
                      <Text size="sm" fw={600} lineClamp={1}>
                        {user?.fullName}
                      </Text>
                      <Text size="xs" c="dimmed" lineClamp={1}>
                        {user?.roles
                          .map((role) => ROLE_LABELS[role] ?? role)
                          .join(", ")}
                      </Text>
                    </Stack>
                  </Group>
                </UnstyledButton>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Label>{user?.fullName}</Menu.Label>
                <Menu.Item disabled>{user?.username}</Menu.Item>
                <Menu.Divider />
                <Menu.Item
                  color="red"
                  leftSection={<IconLogout size={16} />}
                  onClick={() => void logout()}
                >
                  Вийти
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="sm">
        <AppShell.Section grow component={ScrollArea}>
          {inAdmin ? (
            <Stack gap={2}>
              <NavLink
                component={RouterNavLink}
                to="/"
                label="Назад до роботи"
                leftSection={<IconArrowLeft size={20} />}
                onClick={close}
                className={classes.navLink}
                c="dimmed"
              />
              {ADMIN_GROUPS.map((group) => (
                <Stack key={group.label} gap={2} mt="sm">
                  <Text
                    size="xs"
                    fw={700}
                    c="dimmed"
                    tt="uppercase"
                    px="sm"
                    pb={2}
                  >
                    {group.label}
                  </Text>
                  {group.sections.map((section) => (
                    <NavLink
                      key={section.path}
                      component={RouterNavLink}
                      to={`/admin/${section.path}`}
                      label={section.label}
                      leftSection={section.icon}
                      active={pathname.startsWith(`/admin/${section.path}`)}
                      onClick={close}
                      className={classes.navLink}
                    />
                  ))}
                </Stack>
              ))}
            </Stack>
          ) : (
            <Stack gap={4}>
              {items.map((item) => (
                <NavLink
                  key={item.path}
                  component={RouterNavLink}
                  to={item.path}
                  end={item.path === "/"}
                  label={item.label}
                  leftSection={item.icon}
                  active={isActive(item.path, pathname)}
                  onClick={close}
                  className={classes.navLink}
                />
              ))}
            </Stack>
          )}
        </AppShell.Section>
        <AppShell.Section>
          <Text size="xs" c="dimmed" ta="center" py="xs">
            FCat Operations
          </Text>
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        <div
          className={classes.content}
          data-wide={
            pathname === "/" || WIDE_PAGES.some((path) => pathname.startsWith(path)) || undefined
          }
        >
          {children}
        </div>
      </AppShell.Main>

      {isMobile && (
        <AppShell.Footer className={classes.bottomBar}>
          <Group grow gap={0} h={64} wrap="nowrap">
            {bottomItems.map((item) => (
              <UnstyledButton
                key={item.path}
                component={RouterNavLink}
                to={item.path}
                end={item.path === "/"}
                className={classes.tab}
                data-active={isActive(item.path, pathname) || undefined}
                onClick={close}
              >
                {item.icon}
                <span>{item.short}</span>
              </UnstyledButton>
            ))}
            {items.length > bottomItems.length && (
              <UnstyledButton
                className={classes.tab}
                onClick={toggle}
                data-active={opened || undefined}
              >
                <IconDots size={20} />
                <span>Ще</span>
              </UnstyledButton>
            )}
          </Group>
        </AppShell.Footer>
      )}
    </AppShell>
  );
}
