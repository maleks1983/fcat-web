import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card, Code, CopyButton, Group, SegmentedControl, SimpleGrid, Skeleton, Stack, Text, TextInput, Tooltip, } from '@mantine/core';
import { IconCopy, IconDownload, IconPlus, IconSearch } from '@tabler/icons-react';
import { firmwareApi, keys } from '../api/endpoints';
import { useAuth } from '../auth/auth';
import { PageHeader } from '../components/common';
import { EmptyState } from '../components/Section';
import { MCU_LABELS, WORK_MODE_LABELS } from '../lib/labels';
import { formatTimer, matchesSearch } from '../lib/format';
import { notifyError } from '../lib/notify';
import { FirmwareForm } from './admin/FirmwareSection';
export default function FirmwareLibraryPage() {
    const { isAdmin } = useAuth();
    const query = useQuery({ queryKey: keys.firmware, queryFn: firmwareApi.list });
    const [search, setSearch] = useState('');
    const [mcu, setMcu] = useState('all');
    const [adding, setAdding] = useState(false);
    const list = useMemo(() => (query.data ?? [])
        .filter((fw) => mcu === 'all' || fw.mcuType === mcu)
        .filter((fw) => matchesSearch(search, fw.name, fw.description, fw.fileName))
        .sort((a, b) => a.name.localeCompare(b.name, 'uk', { numeric: true })), [query.data, search, mcu]);
    return (_jsxs(Stack, { gap: "lg", children: [_jsx(PageHeader, { title: "\u041F\u0440\u043E\u0448\u0438\u0432\u043A\u0438", description: "\u0411\u0456\u0431\u043B\u0456\u043E\u0442\u0435\u043A\u0430 \u043F\u0440\u043E\u0448\u0438\u0432\u043E\u043A \u0434\u043B\u044F \u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F", actions: 
                // Flashers see this page too, but only an admin manages the library.
                isAdmin && (_jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setAdding(true), children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0443" })) }), _jsxs(Group, { gap: "sm", wrap: "wrap", children: [_jsx(TextInput, { leftSection: _jsx(IconSearch, { size: 16 }), placeholder: "\u041F\u043E\u0448\u0443\u043A \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438", value: search, onChange: (event) => setSearch(event.currentTarget.value), style: { flex: 1, minWidth: 220, maxWidth: 400 } }), _jsx(SegmentedControl, { value: mcu, onChange: setMcu, data: [
                            { value: 'all', label: 'Усі' },
                            { value: 'C011', label: 'C011' },
                            { value: 'G030', label: 'G030' },
                        ] })] }), query.isLoading ? (_jsx(SimpleGrid, { cols: { base: 1, sm: 2, lg: 3 }, children: Array.from({ length: 6 }, (_, index) => (_jsx(Skeleton, { height: 170, radius: "lg" }, index))) })) : list.length === 0 ? (_jsx(EmptyState, { icon: _jsx(IconSearch, { size: 28, color: "var(--mantine-color-dimmed)" }), text: "\u041F\u0440\u043E\u0448\u0438\u0432\u043E\u043A \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E" })) : (_jsx(SimpleGrid, { cols: { base: 1, sm: 2, lg: 3 }, children: list.map((fw) => (_jsx(FirmwareCard, { firmware: fw }, fw.id))) })), adding && _jsx(FirmwareForm, { firmware: null, onClose: () => setAdding(false) })] }));
}
function FirmwareCard({ firmware: fw }) {
    const [busy, setBusy] = useState(false);
    const params = [
        fw.safetyTimerSeconds !== null && `Таймер безпеки ${formatTimer(fw.safetyTimerSeconds)}`,
        fw.combatModeActivationTimeSeconds !== null && `Активація ${formatTimer(fw.combatModeActivationTimeSeconds)}`,
        fw.selfDestructionTimeSeconds !== null && `Самоліквідація ${formatTimer(fw.selfDestructionTimeSeconds)}`,
        fw.inertialActivationEnabled &&
            `Інерційне${fw.inertialActivationSensitivityG ? ` ${fw.inertialActivationSensitivityG} G` : ''}`,
        fw.impactActivationThresholdMilliG != null &&
            `Поріг ${fw.impactActivationThresholdMilliG / 1000} G`,
        fw.activatorSelfInitiationTimerSeconds != null &&
            `Самоініціація ${formatTimer(fw.activatorSelfInitiationTimerSeconds)}`,
        fw.signalLastSeenTimeoutEnabled && 'Контроль втрати сигналу 5 с',
    ].filter(Boolean);
    return (_jsx(Card, { withBorder: true, padding: "md", radius: "lg", children: _jsxs(Stack, { gap: "xs", h: "100%", children: [_jsxs(Group, { gap: 6, children: [fw.mcuType && (_jsx(Badge, { variant: "light", tt: "none", children: MCU_LABELS[fw.mcuType] })), fw.workMode && (_jsx(Badge, { variant: "outline", color: "gray", tt: "none", children: WORK_MODE_LABELS[fw.workMode] }))] }), _jsx(Text, { fw: 700, lh: 1.3, children: fw.name }), fw.description && (_jsx(Text, { size: "sm", c: "dimmed", lineClamp: 3, children: fw.description })), params.length > 0 && (_jsx(Group, { gap: 4, children: params.map((param) => (_jsx(Badge, { size: "sm", variant: "default", tt: "none", fw: 500, children: param }, param))) })), _jsx("div", { style: { flex: 1 } }), fw.dataChecksumSha256 && (_jsxs(Group, { gap: 4, wrap: "nowrap", children: [_jsx(Code, { style: { flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, children: fw.dataChecksumSha256 }), _jsx(CopyButton, { value: fw.dataChecksumSha256, children: ({ copied, copy }) => (_jsx(Tooltip, { label: copied ? 'Скопійовано' : 'Копіювати SHA-256', children: _jsx(Button, { size: "compact-xs", variant: "subtle", color: copied ? 'teal' : 'gray', onClick: copy, children: _jsx(IconCopy, { size: 14 }) }) })) })] })), _jsxs(Button, { variant: "light", leftSection: _jsx(IconDownload, { size: 16 }), loading: busy, onClick: async () => {
                        setBusy(true);
                        try {
                            await firmwareApi.download(fw);
                        }
                        catch (error) {
                            notifyError(error, 'Не вдалося завантажити');
                        }
                        finally {
                            setBusy(false);
                        }
                    }, children: ["\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438 ", fw.fileName ? `(${fw.fileName})` : ''] })] }) }));
}
