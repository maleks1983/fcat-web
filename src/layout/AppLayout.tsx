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
  ThemeIcon,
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
import { useAuth } from "../auth/auth";
import { GlobalSearch } from "../components/GlobalSearch";
import { useLiveUpdates } from "../api/live";
import { isGroup, visibleEntries, visibleItems } from "../navigation";
import type { NavItem } from "../navigation";
import { areaOf } from "../pages/admin/adminNav";
import classes from "./AppLayout.module.css";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function isActive(item: NavItem, pathname: string): boolean {
  if (item.path === "/") return pathname === "/";
  return [item.path, ...(item.also ?? [])].some((path) => pathname.startsWith(path));
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout, hasRole } = useAuth();
  const { pathname } = useLocation();
  const [opened, { toggle, close }] = useDisclosure();
  const isMobile = useMediaQuery("(max-width: 48em)");
  const live = useLiveUpdates(Boolean(user));
  const { setColorScheme } = useMantineColorScheme();
  const scheme = useComputedColorScheme("light");

  const entries = visibleEntries(hasRole);
  const items = visibleItems(hasRole);
  // In the admin panel or the reference data the left panel is that area's menu, with a way back.
  const pathArea = areaOf(pathname);
  const area = pathArea && hasRole(...pathArea.roles) ? pathArea : null;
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
            {(hasRole("ADMIN") || hasRole("WAREHOUSE_KEEPER")) && <GlobalSearch />}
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
                    <Text size="sm" fw={600} lineClamp={1} visibleFrom="md">
                      {user?.fullName}
                    </Text>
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
          {area ? (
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
              {area.groups.map((group) => (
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
                      to={`${area.base}/${section.path}`}
                      label={section.label}
                      leftSection={section.icon}
                      active={pathname.startsWith(`${area.base}/${section.path}`)}
                      onClick={close}
                      className={classes.navLink}
                    />
                  ))}
                </Stack>
              ))}
            </Stack>
          ) : (
            <Stack gap={4}>
              {entries.map((entry) => {
                const link = (item: NavItem) => (
                  <NavLink
                    key={item.path}
                    component={RouterNavLink}
                    to={item.path}
                    end={item.path === "/"}
                    label={item.label}
                    leftSection={item.icon}
                    active={isActive(item, pathname)}
                    onClick={close}
                    className={classes.navLink}
                  />
                );
                if (!isGroup(entry)) return link(entry);
                // A section (Основне виробництво, Кастомізація): its pages under it, unfolded, in its accent colour.
                return (
                  <NavLink
                    key={entry.label}
                    label={entry.label}
                    leftSection={
                      entry.color ? (
                        <ThemeIcon variant="light" color={entry.color} size={26} radius="md">
                          {entry.icon}
                        </ThemeIcon>
                      ) : (
                        entry.icon
                      )
                    }
                    c={entry.color ? `var(--mantine-color-${entry.color}-light-color)` : undefined}
                    defaultOpened
                    childrenOffset={14}
                    className={classes.navLink}
                    fw={700}
                  >
                    <Stack
                      gap={2}
                      mt={2}
                      pl={4}
                      style={entry.color ? { borderLeft: `2px solid var(--mantine-color-${entry.color}-light-hover)` } : undefined}
                    >
                      {entry.items.map(link)}
                    </Stack>
                  </NavLink>
                );
              })}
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
        <div className={classes.content}>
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
                data-active={isActive(item, pathname) || undefined}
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
