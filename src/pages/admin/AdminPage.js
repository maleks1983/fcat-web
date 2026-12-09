import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router';
import { Group, Select, Stack, Text, Title } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { UsersSection } from './UsersSection';
import { OperationsSection } from './OperationsSection';
import { ProductsSection } from './ProductsSection';
import { FirmwareSection } from './FirmwareSection';
import { BoardTypesSection } from './BoardTypesSection';
import { PlansSection } from './PlansSection';
import { ShiftsSection } from './ShiftsSection';
import { ReportsSection } from './ReportsSection';
import { ClientsSection } from './ClientsSection';
import { WorkJournalSection } from './WorkJournalSection';
import { TablesSection } from './TablesSection';
import { BoxReportsSection, RegistrationsSection, ReplacementsSection, ReworksSection, } from './records/FlashingSections';
import { ADMIN_AREA, sectionsOf } from './adminNav';
const ELEMENTS = {
    tables: _jsx(TablesSection, {}),
    plans: _jsx(PlansSection, {}),
    shifts: _jsx(ShiftsSection, {}),
    'work-journal': _jsx(WorkJournalSection, {}),
    registrations: _jsx(RegistrationsSection, {}),
    'box-reports': _jsx(BoxReportsSection, {}),
    replacements: _jsx(ReplacementsSection, {}),
    reworks: _jsx(ReworksSection, {}),
    clients: _jsx(ClientsSection, {}),
    products: _jsx(ProductsSection, {}),
    operations: _jsx(OperationsSection, {}),
    firmware: _jsx(FirmwareSection, {}),
    'board-types': _jsx(BoardTypesSection, {}),
    users: _jsx(UsersSection, {}),
    reports: _jsx(ReportsSection, {}),
};
/** The sections of one area; the left panel of the app is their menu (on phones, a list here). */
export function SectionsPage({ area }) {
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const phone = useMediaQuery('(max-width: 48em)');
    const sections = sectionsOf(area);
    const current = sections.find((section) => section.path === pathname.split('/')[2]) ?? sections[0];
    return (_jsxs(_Fragment, { children: [_jsxs(Group, { justify: "space-between", align: "flex-end", mb: "md", gap: "sm", children: [_jsxs(Stack, { gap: 0, children: [_jsx(Title, { order: 3, children: current.label }), _jsx(Text, { size: "sm", c: "dimmed", children: current.hint })] }), phone && (_jsx(Select, { value: current.path, onChange: (value) => value && navigate(`${area.base}/${value}`), data: area.groups.map((group) => ({
                            group: group.label,
                            items: group.sections.map((section) => ({ value: section.path, label: section.label })),
                        })), allowDeselect: false, w: "100%", "aria-label": "\u0420\u043E\u0437\u0434\u0456\u043B" }))] }), _jsxs(Routes, { children: [sections.map((section) => (_jsx(Route, { path: section.path, element: ELEMENTS[section.path] }, section.path))), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: sections[0].path, replace: true }) })] })] }));
}
/** Direct edits of the tables: super admin only. */
export default function AdminPage() {
    return _jsx(SectionsPage, { area: ADMIN_AREA });
}
