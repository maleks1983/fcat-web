import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { NavLink as RouterNavLink, useLocation } from "react-router";
import { ActionIcon, AppShell, Avatar, Badge, Burger, Group, Menu, NavLink, ScrollArea, Stack, Text, Tooltip, UnstyledButton, useComputedColorScheme, useMantineColorScheme, } from "@mantine/core";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import { IconArrowLeft, IconDots, IconLogout, IconMoon, IconSun, IconWifi, IconWifiOff, } from "@tabler/icons-react";
import { useAuth } from "../auth/auth";
import { useLiveUpdates } from "../api/live";
import { isGroup, visibleEntries, visibleItems } from "../navigation";
import { areaOf } from "../pages/admin/adminNav";
import classes from "./AppLayout.module.css";
function initials(name) {
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");
}
function isActive(item, pathname) {
    if (item.path === "/")
        return pathname === "/";
    return [item.path, ...(item.also ?? [])].some((path) => pathname.startsWith(path));
}
export function AppLayout({ children }) {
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
    const themeToggle = (_jsx(Tooltip, { label: scheme === "dark" ? "Світла тема" : "Темна тема", children: _jsx(ActionIcon, { variant: "default", size: "lg", onClick: () => setColorScheme(scheme === "dark" ? "light" : "dark"), "aria-label": "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0442\u0435\u043C\u0443", children: scheme === "dark" ? _jsx(IconSun, { size: 18 }) : _jsx(IconMoon, { size: 18 }) }) }));
    return (_jsxs(AppShell, { header: { height: 60 }, navbar: { width: 250, breakpoint: "sm", collapsed: { mobile: !opened } }, footer: isMobile
            ? { height: "calc(64px + env(safe-area-inset-bottom))" }
            : undefined, padding: { base: "sm", sm: "lg" }, children: [_jsx(AppShell.Header, { className: classes.header, children: _jsxs(Group, { h: "100%", px: "md", justify: "space-between", wrap: "nowrap", children: [_jsxs(Group, { gap: "sm", wrap: "nowrap", children: [_jsx(Burger, { opened: opened, onClick: toggle, hiddenFrom: "sm", size: "sm" }), _jsxs(Group, { gap: 8, wrap: "nowrap", children: [_jsx("img", { src: "/favicon.svg", alt: "", width: 30, height: 30 }), _jsx(Text, { fw: 800, fz: "lg", lts: -0.3, children: "FCat" }), _jsx(Text, { c: "dimmed", fz: "sm", visibleFrom: "xs", children: "Operations" })] })] }), _jsxs(Group, { gap: "sm", wrap: "nowrap", children: [_jsx(Tooltip, { label: live ? "Живі оновлення увімкнені" : "Немає живих оновлень", children: _jsx(Badge, { variant: "light", color: live ? "teal" : "gray", leftSection: live ? _jsx(IconWifi, { size: 12 }) : _jsx(IconWifiOff, { size: 12 }), visibleFrom: "sm", children: live ? "Online" : "Offline" }) }), themeToggle, _jsxs(Menu, { position: "bottom-end", width: 240, shadow: "md", children: [_jsx(Menu.Target, { children: _jsx(UnstyledButton, { className: classes.user, "aria-label": "\u041F\u0440\u043E\u0444\u0456\u043B\u044C", children: _jsxs(Group, { gap: 8, wrap: "nowrap", children: [_jsx(Avatar, { color: "brand", radius: "xl", size: 34, children: initials(user?.fullName ?? "") }), _jsx(Text, { size: "sm", fw: 600, lineClamp: 1, visibleFrom: "md", children: user?.fullName })] }) }) }), _jsxs(Menu.Dropdown, { children: [_jsx(Menu.Label, { children: user?.fullName }), _jsx(Menu.Item, { disabled: true, children: user?.username }), _jsx(Menu.Divider, {}), _jsx(Menu.Item, { color: "red", leftSection: _jsx(IconLogout, { size: 16 }), onClick: () => void logout(), children: "\u0412\u0438\u0439\u0442\u0438" })] })] })] })] }) }), _jsxs(AppShell.Navbar, { p: "sm", children: [_jsx(AppShell.Section, { grow: true, component: ScrollArea, children: area ? (_jsxs(Stack, { gap: 2, children: [_jsx(NavLink, { component: RouterNavLink, to: "/", label: "\u041D\u0430\u0437\u0430\u0434 \u0434\u043E \u0440\u043E\u0431\u043E\u0442\u0438", leftSection: _jsx(IconArrowLeft, { size: 20 }), onClick: close, className: classes.navLink, c: "dimmed" }), area.groups.map((group) => (_jsxs(Stack, { gap: 2, mt: "sm", children: [_jsx(Text, { size: "xs", fw: 700, c: "dimmed", tt: "uppercase", px: "sm", pb: 2, children: group.label }), group.sections.map((section) => (_jsx(NavLink, { component: RouterNavLink, to: `${area.base}/${section.path}`, label: section.label, leftSection: section.icon, active: pathname.startsWith(`${area.base}/${section.path}`), onClick: close, className: classes.navLink }, section.path)))] }, group.label)))] })) : (_jsx(Stack, { gap: 4, children: entries.map((entry) => {
                                const link = (item) => (_jsx(NavLink, { component: RouterNavLink, to: item.path, end: item.path === "/", label: item.label, leftSection: item.icon, active: isActive(item, pathname), onClick: close, className: classes.navLink }, item.path));
                                if (!isGroup(entry))
                                    return link(entry);
                                // A section (Продакшн, Кастомізація): its pages under it, unfolded.
                                return (_jsx(NavLink, { label: entry.label, leftSection: entry.icon, defaultOpened: true, childrenOffset: 14, className: classes.navLink, fw: 700, children: _jsx(Stack, { gap: 2, mt: 2, children: entry.items.map(link) }) }, entry.label));
                            }) })) }), _jsx(AppShell.Section, { children: _jsx(Text, { size: "xs", c: "dimmed", ta: "center", py: "xs", children: "FCat Operations" }) })] }), _jsx(AppShell.Main, { children: _jsx("div", { className: classes.content, children: children }) }), isMobile && (_jsx(AppShell.Footer, { className: classes.bottomBar, children: _jsxs(Group, { grow: true, gap: 0, h: 64, wrap: "nowrap", children: [bottomItems.map((item) => (_jsxs(UnstyledButton, { component: RouterNavLink, to: item.path, end: item.path === "/", className: classes.tab, "data-active": isActive(item, pathname) || undefined, onClick: close, children: [item.icon, _jsx("span", { children: item.short })] }, item.path))), items.length > bottomItems.length && (_jsxs(UnstyledButton, { className: classes.tab, onClick: toggle, "data-active": opened || undefined, children: [_jsx(IconDots, { size: 20 }), _jsx("span", { children: "\u0429\u0435" })] }))] }) }))] }));
}
