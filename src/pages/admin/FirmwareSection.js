import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ActionIcon, Badge, Button, Code, Divider, FileInput, Group, Modal, NumberInput, Select, SimpleGrid, Stack, Switch, Text, Textarea, TextInput, Tooltip, } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useMediaQuery } from '@mantine/hooks';
import { IconArchive, IconArchiveOff, IconDownload, IconFileUpload, IconPlus } from '@tabler/icons-react';
import { boardTypesApi, firmwareApi, keys } from '../../api/endpoints';
import { DataTable } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { DurationInput } from '../../components/DurationInput';
import { formatTimer } from '../../lib/format';
import { MCU_LABELS, WORK_MODE_LABELS, toOptions } from '../../lib/labels';
import { useAction } from '../../lib/mutations';
import { confirmAction, notifyError } from '../../lib/notify';
import { boardFirmwareProfile, buildFcat2FirmwareName } from '../../lib/firmwareProfiles';
const MCU_OPTIONS = toOptions(MCU_LABELS);
const MODE_OPTIONS = toOptions(WORK_MODE_LABELS);
/** The backend replaces every field on update: always send the whole record. */
function toSave(fw) {
    const { id: _id, fileName: _file, dataChecksumSha256: _sum, archived: _archived, ...rest } = fw;
    return rest;
}
export function FirmwareSection() {
    const [showArchived, setShowArchived] = useState(false);
    const query = useQuery({
        queryKey: showArchived ? [...keys.firmware, 'with-archived'] : keys.firmware,
        queryFn: showArchived ? firmwareApi.listWithArchived : firmwareApi.list,
    });
    const [editing, setEditing] = useState(null);
    const update = useAction(({ id, dto }) => firmwareApi.update(id, dto), { invalidate: [keys.firmware, keys.products], success: 'Збережено' });
    const archiveAction = useAction(firmwareApi.archive, {
        invalidate: [keys.firmware, keys.products],
        success: 'Прошивку перенесено в архів',
    });
    const restore = useAction(firmwareApi.restore, {
        invalidate: [keys.firmware, keys.products],
        success: 'Прошивку повернено в бібліотеку',
    });
    /** Firmware is never deleted: boards flashed with it keep it. */
    const archive = async (fw) => {
        const confirmed = await confirmAction({
            title: 'Перенести прошивку в архів?',
            message: `«${fw.name}» зникне з бібліотеки, і нею більше не можна буде шити. Прошиті нею плати збережуть свою прошивку.`,
            confirmLabel: 'В архів',
        });
        if (confirmed)
            await archiveAction.run(fw.id).catch(() => undefined);
    };
    const columns = [
        {
            key: 'name',
            label: 'Назва',
            editor: { type: 'text' },
            render: (fw) => (_jsxs(Group, { gap: 6, wrap: "nowrap", children: [_jsx(Text, { size: "sm", children: fw.name }), fw.archived && (_jsx(Badge, { size: "xs", color: "gray", variant: "light", children: "\u0410\u0440\u0445\u0456\u0432" }))] })),
        },
        { key: 'boardTypeName', label: 'Тип плати', render: (fw) => fw.boardTypeName || '—', hideOnMobile: true },
        {
            key: 'mcuType',
            label: 'МК',
            editor: { type: 'select', options: MCU_OPTIONS, clearable: true },
            render: (fw) => fw.mcuType ? (_jsx(Badge, { variant: "light", tt: "none", children: MCU_LABELS[fw.mcuType] })) : ('—'),
        },
        {
            key: 'workMode',
            label: 'Режим',
            editor: { type: 'select', options: MODE_OPTIONS, clearable: true },
            render: (fw) => (fw.workMode ? WORK_MODE_LABELS[fw.workMode] : '—'),
        },
        {
            key: 'safetyTimerSeconds',
            label: 'Таймер безпеки',
            editor: { type: 'duration' },
            render: (fw) => formatTimer(fw.safetyTimerSeconds),
            hideOnMobile: true,
        },
        {
            key: 'selfDestructionTimeSeconds',
            label: 'Самоліквідація',
            editor: { type: 'duration' },
            render: (fw) => formatTimer(fw.selfDestructionTimeSeconds),
            hideOnMobile: true,
        },
        { key: 'inertialActivationEnabled', label: 'Інерційне', editor: { type: 'boolean' } },
        {
            key: 'fileName',
            label: 'Файл',
            render: (fw) => (_jsx(Text, { size: "xs", ff: "monospace", c: "dimmed", lineClamp: 1, maw: 220, children: fw.fileName || '—' })),
            hideOnMobile: true,
        },
        {
            key: 'description',
            label: 'Опис',
            editor: { type: 'textarea' },
            render: (fw) => (_jsx(Text, { size: "sm", lineClamp: 2, maw: 280, children: fw.description || '—' })),
            hideOnMobile: true,
        },
    ];
    return (_jsxs(_Fragment, { children: [_jsx(DataTable, { rows: query.data, loading: query.isLoading, error: query.error, columns: columns, rowKey: (fw) => fw.id, initialSort: { key: 'name', direction: 'asc' }, searchPlaceholder: "\u041F\u043E\u0448\u0443\u043A \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438", onCellSave: (fw, key, value) => update.run({ id: fw.id, dto: { ...toSave(fw), [key]: value } }).then(() => undefined), rowActions: (fw) => (_jsxs(RowActions, { onEdit: fw.archived ? undefined : () => setEditing(fw), children: [_jsx(Tooltip, { label: "\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438 .hex", children: _jsx(ActionIcon, { variant: "subtle", color: "teal", onClick: () => firmwareApi.download(fw).catch((error) => notifyError(error)), "aria-label": "\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438", children: _jsx(IconDownload, { size: 18 }) }) }), fw.archived ? (_jsx(Tooltip, { label: "\u041F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438 \u0432 \u0431\u0456\u0431\u043B\u0456\u043E\u0442\u0435\u043A\u0443", children: _jsx(ActionIcon, { variant: "subtle", onClick: () => restore.run(fw.id).catch(() => undefined), "aria-label": "\u041F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438 \u0432 \u0431\u0456\u0431\u043B\u0456\u043E\u0442\u0435\u043A\u0443", children: _jsx(IconArchiveOff, { size: 18 }) }) })) : (_jsx(Tooltip, { label: "\u0412 \u0430\u0440\u0445\u0456\u0432", children: _jsx(ActionIcon, { variant: "subtle", color: "orange", onClick: () => archive(fw), "aria-label": "\u0412 \u0430\u0440\u0445\u0456\u0432", children: _jsx(IconArchive, { size: 18 }) }) }))] })), toolbar: _jsxs(Group, { children: [_jsx(Switch, { label: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0430\u0440\u0445\u0456\u0432", checked: showArchived, onChange: (event) => setShowArchived(event.currentTarget.checked) }), _jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setEditing('new'), children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0443" })] }) }), editing && (_jsx(FirmwareForm, { firmware: editing === 'new' ? null : editing, onClose: () => setEditing(null) }))] }));
}
const num = (value) => value === '' || value === null || value === undefined ? null : Number(value);
export function FirmwareForm({ firmware, onClose }) {
    const isPhone = useMediaQuery('(max-width: 36em)');
    const boardTypes = useQuery({ queryKey: keys.boardTypes, queryFn: boardTypesApi.list });
    const save = useAction((dto) => (firmware ? firmwareApi.update(firmware.id, dto) : firmwareApi.create(dto)), { invalidate: [keys.firmware, keys.products], success: 'Прошивку збережено' });
    const form = useForm({
        initialValues: {
            file: null,
            name: firmware?.name ?? '',
            description: firmware?.description ?? '',
            mcuType: firmware?.mcuType ?? null,
            workMode: firmware?.workMode ?? null,
            safetyTimerSeconds: firmware?.safetyTimerSeconds ?? '',
            combatModeActivationTimeSeconds: firmware?.combatModeActivationTimeSeconds ?? '',
            powerButtonHoldTimeSeconds: firmware?.powerButtonHoldTimeSeconds ?? '',
            selfDestructionTimeSeconds: firmware?.selfDestructionTimeSeconds ?? '',
            inertialActivationEnabled: Boolean(firmware?.inertialActivationEnabled),
            highPassFilterEnabled: Boolean(firmware?.highPassFilterEnabled),
            inertialActivationSensitivityG: firmware?.inertialActivationSensitivityG ?? '',
            disarmResetsSelfInitiation: firmware ? Boolean(firmware.disarmResetsSelfInitiation) : true,
            signalLostResetsSelfInitiation: Boolean(firmware?.signalLostResetsSelfInitiation),
            extendedModeOnly: Boolean(firmware?.extendedModeOnly),
            accelerometerEnabled: Boolean(firmware?.accelerometerEnabled),
            noSelfInitiation: Boolean(firmware?.noSelfInitiation),
            useExternalSwitch: Boolean(firmware?.useExternalSwitch),
            impactActivationThresholdMilliG: firmware?.impactActivationThresholdMilliG ?? '',
            activatorSelfInitiationTimerSeconds: firmware?.activatorSelfInitiationTimerSeconds ?? '',
            activationDelaySeconds: firmware?.activationDelaySeconds ?? '',
            preArmMinDurationSeconds: firmware?.preArmMinDurationSeconds ?? '',
            signalLastSeenTimeoutEnabled: Boolean(firmware?.signalLastSeenTimeoutEnabled),
            boardTypeId: firmware?.boardTypeId ? String(firmware.boardTypeId) : null,
        },
        validate: {
            file: (value) => (!firmware && !value ? 'Оберіть файл прошивки' : null),
            boardTypeId: (value) => (!value ? 'Оберіть тип плати' : null),
        },
    });
    const values = form.values;
    const selectedBoardType = useMemo(() => (boardTypes.data ?? []).find((type) => String(type.id) === values.boardTypeId), [boardTypes.data, values.boardTypeId]);
    const isFcat2 = boardFirmwareProfile(selectedBoardType) === 'FCAT2';
    const generatedFcat2Name = buildFcat2FirmwareName(values);
    const combat = values.combatModeActivationTimeSeconds !== '';
    const inertial = values.inertialActivationEnabled;
    const submit = form.onSubmit(async (v) => {
        if (isFcat2) {
            const required = [
                ['impactActivationThresholdMilliG', v.impactActivationThresholdMilliG],
                ['powerButtonHoldTimeSeconds', v.powerButtonHoldTimeSeconds],
                ['safetyTimerSeconds', v.safetyTimerSeconds],
                ['activatorSelfInitiationTimerSeconds', v.activatorSelfInitiationTimerSeconds],
                ['activationDelaySeconds', v.activationDelaySeconds],
                ['preArmMinDurationSeconds', v.preArmMinDurationSeconds],
            ];
            let invalid = false;
            for (const [field, value] of required) {
                if (value === '') {
                    form.setFieldError(field, 'Вкажіть значення');
                    invalid = true;
                }
            }
            if (invalid)
                return;
        }
        try {
            await save.run({
                file: v.file,
                name: isFcat2 ? buildFcat2FirmwareName(v) : v.name.trim(),
                description: v.description || null,
                mcuType: isFcat2 ? 'C011' : v.mcuType,
                workMode: isFcat2 ? null : v.workMode,
                safetyTimerSeconds: num(v.safetyTimerSeconds),
                combatModeActivationTimeSeconds: isFcat2 ? null : num(v.combatModeActivationTimeSeconds),
                powerButtonHoldTimeSeconds: num(v.powerButtonHoldTimeSeconds),
                selfDestructionTimeSeconds: isFcat2 ? null : num(v.selfDestructionTimeSeconds),
                inertialActivationEnabled: isFcat2 ? false : v.inertialActivationEnabled,
                highPassFilterEnabled: !isFcat2 && v.inertialActivationEnabled && v.highPassFilterEnabled,
                inertialActivationSensitivityG: !isFcat2 && v.inertialActivationEnabled ? num(v.inertialActivationSensitivityG) : null,
                disarmResetsSelfInitiation: isFcat2 ? v.disarmResetsSelfInitiation : combat && v.disarmResetsSelfInitiation,
                signalLostResetsSelfInitiation: !isFcat2 && combat && v.signalLostResetsSelfInitiation,
                extendedModeOnly: isFcat2 && v.extendedModeOnly,
                accelerometerEnabled: isFcat2 && v.accelerometerEnabled,
                noSelfInitiation: isFcat2 && v.noSelfInitiation,
                useExternalSwitch: isFcat2 && v.useExternalSwitch,
                impactActivationThresholdMilliG: isFcat2 ? num(v.impactActivationThresholdMilliG) : null,
                activatorSelfInitiationTimerSeconds: isFcat2 ? num(v.activatorSelfInitiationTimerSeconds) : null,
                activationDelaySeconds: isFcat2 ? num(v.activationDelaySeconds) : null,
                preArmMinDurationSeconds: isFcat2 ? num(v.preArmMinDurationSeconds) : null,
                signalLastSeenTimeoutEnabled: isFcat2 && v.signalLastSeenTimeoutEnabled,
                boardTypeId: v.boardTypeId ? Number(v.boardTypeId) : null,
            });
            onClose();
        }
        catch {
            /* shown */
        }
    });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: firmware ? 'Редагування прошивки' : 'Нова прошивка', size: "xl", fullScreen: isPhone, children: _jsx("form", { onSubmit: submit, children: _jsxs(Stack, { children: [firmware?.dataChecksumSha256 ? (_jsx(Text, { size: "xs", c: "dimmed", children: "\u0424\u0430\u0439\u043B \u0437\u043C\u0456\u043D\u0438\u0442\u0438 \u043D\u0435 \u043C\u043E\u0436\u043D\u0430, \u0431\u043E \u043D\u0438\u043C \u0443\u0436\u0435 \u043C\u043E\u0433\u043B\u0438 \u043F\u0440\u043E\u0448\u0438\u0442\u0438 \u043F\u043B\u0430\u0442\u0438. \u041D\u043E\u0432\u0438\u0439 \u0444\u0430\u0439\u043B \u0434\u043E\u0434\u0430\u0439\u0442\u0435 \u044F\u043A \u043D\u043E\u0432\u0443 \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0443." })) : (_jsx(FileInput, { label: "\u0424\u0430\u0439\u043B \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438", withAsterisk: !firmware, placeholder: firmware?.fileName ?? 'Оберіть .hex файл', leftSection: _jsx(IconFileUpload, { size: 16 }), accept: ".hex,.bin", clearable: true, ...form.getInputProps('file') })), firmware?.dataChecksumSha256 && (_jsxs(Text, { size: "xs", c: "dimmed", children: ["SHA-256: ", _jsx(Code, { children: firmware.dataChecksumSha256 })] })), _jsxs(SimpleGrid, { cols: { base: 1, sm: 3 }, children: [_jsx(Select, { label: "\u0422\u0438\u043F \u043F\u043B\u0430\u0442\u0438", data: (boardTypes.data ?? []).map((type) => ({ value: String(type.id), label: type.name })), searchable: true, withAsterisk: true, ...form.getInputProps('boardTypeId') }), _jsx(TextInput, { label: "\u041D\u0430\u0437\u0432\u0430", placeholder: "\u041F\u043E\u0440\u043E\u0436\u043D\u044F \u2014 \u0437 \u043D\u0430\u0437\u0432\u0438 \u0444\u0430\u0439\u043B\u0443", value: isFcat2 ? generatedFcat2Name : values.name, readOnly: isFcat2, description: isFcat2 ? 'Формується автоматично з параметрів FCAT2.' : undefined, onChange: (event) => form.setFieldValue('name', event.currentTarget.value) }), isFcat2 ? (_jsx(TextInput, { label: "\u041C\u0456\u043A\u0440\u043E\u043A\u043E\u043D\u0442\u0440\u043E\u043B\u0435\u0440", value: "STM32C011", readOnly: true })) : (_jsx(Select, { label: "\u041C\u0456\u043A\u0440\u043E\u043A\u043E\u043D\u0442\u0440\u043E\u043B\u0435\u0440", data: MCU_OPTIONS, clearable: true, ...form.getInputProps('mcuType') })), !isFcat2 && _jsx(Select, { label: "\u0420\u0435\u0436\u0438\u043C \u0440\u043E\u0431\u043E\u0442\u0438", data: MODE_OPTIONS, clearable: true, ...form.getInputProps('workMode') })] }), _jsx(Textarea, { label: "\u041E\u043F\u0438\u0441", autosize: true, minRows: 2, ...form.getInputProps('description') }), isFcat2 ? (_jsxs(_Fragment, { children: [_jsx(Divider, { label: "\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u0438 FCAT2", labelPosition: "left" }), _jsxs(Group, { gap: "xl", children: [_jsx(Switch, { label: "\u041B\u0438\u0448\u0435 Extended Mode", ...form.getInputProps('extendedModeOnly', { type: 'checkbox' }) }), _jsx(Switch, { label: "\u0410\u043A\u0441\u0435\u043B\u0435\u0440\u043E\u043C\u0435\u0442\u0440", ...form.getInputProps('accelerometerEnabled', { type: 'checkbox' }) }), _jsx(Switch, { label: "\u0411\u0435\u0437 \u0441\u0430\u043C\u043E\u0456\u043D\u0456\u0446\u0456\u0430\u0446\u0456\u0457", ...form.getInputProps('noSelfInitiation', { type: 'checkbox' }) }), _jsx(Switch, { label: "\u0417\u043E\u0432\u043D\u0456\u0448\u043D\u0456\u0439 \u043F\u0435\u0440\u0435\u043C\u0438\u043A\u0430\u0447", ...form.getInputProps('useExternalSwitch', { type: 'checkbox' }) }), _jsx(Switch, { label: "\u0420\u043E\u0437\u0437\u0431\u0440\u043E\u0454\u043D\u043D\u044F \u0441\u043A\u0438\u0434\u0430\u0454 \u0441\u0430\u043C\u043E\u0456\u043D\u0456\u0446\u0456\u0430\u0446\u0456\u044E", ...form.getInputProps('disarmResetsSelfInitiation', { type: 'checkbox' }) }), _jsx(Switch, { label: "\u041A\u043E\u043D\u0442\u0440\u043E\u043B\u044C \u0432\u0442\u0440\u0430\u0442\u0438 \u0441\u0438\u0433\u043D\u0430\u043B\u0443 (5 \u0441)", ...form.getInputProps('signalLastSeenTimeoutEnabled', { type: 'checkbox' }) })] }), _jsxs(SimpleGrid, { cols: { base: 2, sm: 3 }, children: [_jsx(NumberInput, { label: "\u041F\u043E\u0440\u0456\u0433 \u0443\u0434\u0430\u0440\u0443, mG", description: "6000\u201316000, \u043A\u0440\u043E\u043A 500 mG", min: 6000, max: 16000, step: 500, withAsterisk: true, ...form.getInputProps('impactActivationThresholdMilliG') }), _jsx(DurationInput, { label: "\u0423\u0442\u0440\u0438\u043C\u0430\u043D\u043D\u044F \u043A\u043D\u043E\u043F\u043A\u0438", withAsterisk: true, ...form.getInputProps('powerButtonHoldTimeSeconds') }), _jsx(DurationInput, { label: "\u0422\u0430\u0439\u043C\u0435\u0440 \u0431\u0435\u0437\u043F\u0435\u043A\u0438", withAsterisk: true, ...form.getInputProps('safetyTimerSeconds') }), _jsx(DurationInput, { label: "\u0422\u0430\u0439\u043C\u0435\u0440 \u0441\u0430\u043C\u043E\u0456\u043D\u0456\u0446\u0456\u0430\u0446\u0456\u0457", withAsterisk: true, ...form.getInputProps('activatorSelfInitiationTimerSeconds') }), _jsx(DurationInput, { label: "\u0417\u0430\u0442\u0440\u0438\u043C\u043A\u0430 \u0430\u043A\u0442\u0438\u0432\u0430\u0446\u0456\u0457", withAsterisk: true, ...form.getInputProps('activationDelaySeconds') }), _jsx(DurationInput, { label: "\u041C\u0456\u043D\u0456\u043C\u0430\u043B\u044C\u043D\u0438\u0439 \u0447\u0430\u0441 pre-arm", withAsterisk: true, ...form.getInputProps('preArmMinDurationSeconds') })] })] })) : (_jsxs(_Fragment, { children: [_jsx(Divider, { label: "\u0422\u0430\u0439\u043C\u0435\u0440\u0438", labelPosition: "left" }), _jsxs(SimpleGrid, { cols: { base: 2, sm: 4 }, children: [_jsx(DurationInput, { label: "\u0422\u0430\u0439\u043C\u0435\u0440 \u0431\u0435\u0437\u043F\u0435\u043A\u0438", ...form.getInputProps('safetyTimerSeconds') }), _jsx(DurationInput, { label: "\u0410\u043A\u0442\u0438\u0432\u0430\u0446\u0456\u044F \u0431\u043E\u0439\u043E\u0432\u043E\u0433\u043E", ...form.getInputProps('combatModeActivationTimeSeconds') }), _jsx(DurationInput, { label: "\u0423\u0442\u0440\u0438\u043C\u0430\u043D\u043D\u044F \u043A\u043D\u043E\u043F\u043A\u0438", ...form.getInputProps('powerButtonHoldTimeSeconds') }), _jsx(DurationInput, { label: "\u0421\u0430\u043C\u043E\u043B\u0456\u043A\u0432\u0456\u0434\u0430\u0446\u0456\u044F", ...form.getInputProps('selfDestructionTimeSeconds') })] }), _jsxs(Group, { gap: "xl", children: [_jsx(Switch, { label: "\u0420\u043E\u0437\u0437\u0431\u0440\u043E\u0454\u043D\u043D\u044F \u0441\u043A\u0438\u0434\u0430\u0454 \u0441\u0430\u043C\u043E\u0456\u043D\u0456\u0446\u0456\u0430\u0446\u0456\u044E", disabled: !combat, ...form.getInputProps('disarmResetsSelfInitiation', { type: 'checkbox' }) }), _jsx(Switch, { label: "\u0412\u0442\u0440\u0430\u0442\u0430 \u0441\u0438\u0433\u043D\u0430\u043B\u0443 \u0441\u043A\u0438\u0434\u0430\u0454 \u0441\u0430\u043C\u043E\u0456\u043D\u0456\u0446\u0456\u0430\u0446\u0456\u044E", disabled: !combat, ...form.getInputProps('signalLostResetsSelfInitiation', { type: 'checkbox' }) })] }), _jsx(Divider, { label: "\u0406\u043D\u0435\u0440\u0446\u0456\u0439\u043D\u0435 \u0441\u043F\u0440\u0430\u0446\u044E\u0432\u0430\u043D\u043D\u044F", labelPosition: "left" }), _jsxs(Group, { gap: "xl", align: "flex-end", children: [_jsx(Switch, { label: "\u0423\u0432\u0456\u043C\u043A\u043D\u0435\u043D\u043E", ...form.getInputProps('inertialActivationEnabled', { type: 'checkbox' }) }), _jsx(Switch, { label: "\u0424\u0456\u043B\u044C\u0442\u0440 \u0432\u0438\u0441\u043E\u043A\u0438\u0445 \u0447\u0430\u0441\u0442\u043E\u0442", disabled: !inertial, ...form.getInputProps('highPassFilterEnabled', { type: 'checkbox' }) }), _jsx(NumberInput, { label: "\u0427\u0443\u0442\u043B\u0438\u0432\u0456\u0441\u0442\u044C, G", min: 0, step: 0.1, decimalScale: 2, w: 160, disabled: !inertial, ...form.getInputProps('inertialActivationSensitivityG') })] })] })), _jsxs(Group, { justify: "flex-end", mt: "sm", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { type: "submit", loading: save.pending, disabled: Boolean(values.boardTypeId) && !selectedBoardType, children: "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438" })] })] }) }) }));
}
