import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Group, ActionIcon, Modal, MultiSelect, SegmentedControl, Switch, PasswordInput, SimpleGrid, Stack, TextInput, Tooltip, } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus, IconUserCheck, IconUserOff } from '@tabler/icons-react';
import { keys, usersApi } from '../../api/endpoints';
import { DataTable } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { ROLE_LABELS, toOptions } from '../../lib/labels';
import { personName } from '../../lib/format';
import { useAction } from '../../lib/mutations';
import { useAuth } from '../../auth/auth';
import { confirmAction } from '../../lib/notify';
const ROLE_OPTIONS = toOptions(ROLE_LABELS);
/** An admin gives every role but SUPER_ADMIN; only a super admin grants that one. */
const ADMIN_ROLE_OPTIONS = ROLE_OPTIONS.filter((option) => option.value !== 'SUPER_ADMIN');
function useRoleRules() {
    const { isSuperAdmin } = useAuth();
    return {
        roleOptions: isSuperAdmin ? ROLE_OPTIONS : ADMIN_ROLE_OPTIONS,
        /** A super admin's account is changed only by a super admin (the server refuses the rest). */
        locked: (user) => !isSuperAdmin && user.roles.includes('SUPER_ADMIN'),
    };
}
const ROLE_COLORS = {
    SUPER_ADMIN: 'pink',
    ADMIN: 'red',
    OPERATOR: 'teal',
    FLASHER: 'violet',
    TESTER: 'yellow',
    WAREHOUSE_KEEPER: 'orange',
    CASE_PRINTER: 'grape',
};
function toSave(user) {
    return {
        firstName: user.firstName,
        lastName: user.lastName,
        secondName: user.secondName,
        phone: user.phone,
        roles: user.roles,
        password: null, // empty → the server keeps the current password
        active: null, // null → the server keeps the current state
    };
}
const isActive = (user) => user.active !== false;
function fullName(user) {
    return personName(user.lastName, user.firstName);
}
export function UsersSection() {
    const { roleOptions, locked } = useRoleRules();
    const query = useQuery({ queryKey: keys.users, queryFn: usersApi.list });
    const [editing, setEditing] = useState(null);
    const update = useAction(({ id, dto }) => usersApi.update(id, dto), { invalidate: [keys.users], success: 'Збережено' });
    const [filter, setFilter] = useState('active');
    const users = query.data ?? [];
    const inactiveCount = users.filter((user) => !isActive(user)).length;
    const rows = useMemo(() => query.data?.filter((user) => filter === 'all' || (filter === 'active') === isActive(user)), [query.data, filter]);
    const setActive = async (user, active) => {
        if (!active) {
            const confirmed = await confirmAction({
                title: 'Деактивувати користувача?',
                message: `«${fullName(user)}» більше не зможе входити й отримувати завдання. Його зміни, завдання та журнал залишаться. Активувати знову можна будь-коли.`,
                confirmLabel: 'Деактивувати',
                danger: true,
            });
            if (!confirmed)
                return;
        }
        await update
            .run({ id: user.id, dto: { ...toSave(user), active } })
            .catch(() => undefined);
    };
    const columns = [
        {
            key: 'lastName',
            label: 'Прізвище',
            editor: (user) => (locked(user) ? null : { type: 'text' }),
            render: (user) => user.lastName || '—',
        },
        { key: 'firstName', label: "Ім'я", editor: (user) => (locked(user) ? null : { type: 'text' }) },
        { key: 'secondName', label: 'По батькові', editor: (user) => (locked(user) ? null : { type: 'text' }), hideOnMobile: true },
        { key: 'phone', label: 'Телефон', editor: (user) => (locked(user) ? null : { type: 'text', placeholder: '380…' }) },
        {
            key: 'roles',
            label: 'Ролі',
            value: (user) => user.roles,
            editor: (user) => (locked(user) ? null : { type: 'multiselect', options: roleOptions }),
            sortable: false,
            render: (user) => (_jsx(Group, { gap: 4, children: user.roles.map((role) => (_jsx(Badge, { color: ROLE_COLORS[role], variant: "light", tt: "none", children: ROLE_LABELS[role] ?? role }, role))) })),
        },
        {
            key: 'active',
            label: 'Стан',
            value: (user) => isActive(user),
            render: (user) => isActive(user) ? (_jsx(Badge, { color: "teal", variant: "light", tt: "none", children: "\u0410\u043A\u0442\u0438\u0432\u043D\u0438\u0439" })) : (_jsx(Badge, { color: "gray", variant: "light", tt: "none", children: "\u041D\u0435\u0430\u043A\u0442\u0438\u0432\u043D\u0438\u0439" })),
            searchable: false,
        },
    ];
    return (_jsxs(_Fragment, { children: [_jsx(DataTable, { rows: rows, loading: query.isLoading, error: query.error, columns: columns, rowKey: (user) => user.id, cardTitle: (user) => personName(user.lastName, user.firstName, user.secondName), initialSort: { key: 'lastName', direction: 'asc' }, searchPlaceholder: "\u041F\u043E\u0448\u0443\u043A \u0437\u0430 \u0456\u043C'\u044F\u043C \u0430\u0431\u043E \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u043E\u043C", onCellSave: (user, key, value) => update.run({ id: user.id, dto: { ...toSave(user), [key]: value } }).then(() => undefined), rowStyle: (user) => (isActive(user) ? undefined : { opacity: 0.6 }), rowActions: (user) => locked(user) ? null : (_jsx(RowActions, { onEdit: () => setEditing(user), children: isActive(user) ? (_jsx(Tooltip, { label: "\u0414\u0435\u0430\u043A\u0442\u0438\u0432\u0443\u0432\u0430\u0442\u0438", children: _jsx(ActionIcon, { variant: "subtle", color: "red", onClick: () => void setActive(user, false), "aria-label": "\u0414\u0435\u0430\u043A\u0442\u0438\u0432\u0443\u0432\u0430\u0442\u0438", children: _jsx(IconUserOff, { size: 18 }) }) })) : (_jsx(Tooltip, { label: "\u0410\u043A\u0442\u0438\u0432\u0443\u0432\u0430\u0442\u0438", children: _jsx(ActionIcon, { variant: "subtle", color: "teal", onClick: () => void setActive(user, true), "aria-label": "\u0410\u043A\u0442\u0438\u0432\u0443\u0432\u0430\u0442\u0438", children: _jsx(IconUserCheck, { size: 18 }) }) })) })), toolbar: _jsxs(Group, { gap: "sm", children: [_jsx(SegmentedControl, { value: filter, onChange: (value) => setFilter(value), data: [
                                { value: 'active', label: `Активні ${users.length - inactiveCount}` },
                                { value: 'inactive', label: `Неактивні ${inactiveCount}` },
                                { value: 'all', label: 'Усі' },
                            ] }), _jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setEditing('new'), children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u043A\u043E\u0440\u0438\u0441\u0442\u0443\u0432\u0430\u0447\u0430" })] }) }), editing && _jsx(UserForm, { user: editing === 'new' ? null : editing, onClose: () => setEditing(null) })] }));
}
function UserForm({ user, onClose }) {
    const { roleOptions } = useRoleRules();
    const save = useAction((dto) => (user ? usersApi.update(user.id, dto) : usersApi.create(dto)), { invalidate: [keys.users], success: user ? 'Користувача оновлено' : 'Користувача додано' });
    const form = useForm({
        initialValues: user
            ? { ...toSave(user), active: isActive(user) }
            : { firstName: '', lastName: '', secondName: '', phone: '', roles: ['OPERATOR'], password: '' },
        validate: {
            firstName: (value) => (value?.trim() ? null : "Вкажіть ім'я"),
            lastName: (value) => (value?.trim() ? null : 'Вкажіть прізвище'),
            phone: (value) => (/^\+?\d{10,13}$/.test(value?.replace(/[\s()-]/g, '') ?? '') ? null : 'Невірний телефон'),
            roles: (value) => (value.length ? null : 'Оберіть хоча б одну роль'),
            password: (value) => (!user && !value ? 'Пароль обовʼязковий для нового користувача' : null),
        },
    });
    const submit = form.onSubmit(async (values) => {
        try {
            await save.run({
                ...values,
                phone: values.phone.replace(/[\s()-]/g, ''),
                secondName: values.secondName || null,
                password: values.password || null,
            });
            onClose();
        }
        catch {
            /* shown by useAction */
        }
    });
    return (_jsx(Modal, { opened: true, onClose: onClose, title: user ? 'Редагування користувача' : 'Новий користувач', size: "lg", children: _jsx("form", { onSubmit: submit, children: _jsxs(Stack, { children: [_jsxs(SimpleGrid, { cols: { base: 1, sm: 3 }, children: [_jsx(TextInput, { label: "\u041F\u0440\u0456\u0437\u0432\u0438\u0449\u0435", withAsterisk: true, ...form.getInputProps('lastName') }), _jsx(TextInput, { label: "\u0406\u043C'\u044F", withAsterisk: true, ...form.getInputProps('firstName') }), _jsx(TextInput, { label: "\u041F\u043E \u0431\u0430\u0442\u044C\u043A\u043E\u0432\u0456", ...form.getInputProps('secondName') })] }), _jsxs(SimpleGrid, { cols: { base: 1, sm: 2 }, children: [_jsx(TextInput, { label: "\u0422\u0435\u043B\u0435\u0444\u043E\u043D (\u043B\u043E\u0433\u0456\u043D)", withAsterisk: true, inputMode: "tel", ...form.getInputProps('phone') }), _jsx(PasswordInput, { label: "\u041F\u0430\u0440\u043E\u043B\u044C", withAsterisk: !user, description: user ? 'Залиште порожнім, щоб не змінювати' : undefined, autoComplete: "new-password", ...form.getInputProps('password') })] }), _jsx(MultiSelect, { label: "\u0420\u043E\u043B\u0456", withAsterisk: true, data: roleOptions, ...form.getInputProps('roles') }), user && (_jsx(Switch, { label: "\u0410\u043A\u0442\u0438\u0432\u043D\u0438\u0439", description: "\u041D\u0435\u0430\u043A\u0442\u0438\u0432\u043D\u0438\u0439 \u043A\u043E\u0440\u0438\u0441\u0442\u0443\u0432\u0430\u0447 \u043D\u0435 \u043C\u043E\u0436\u0435 \u0432\u0445\u043E\u0434\u0438\u0442\u0438 \u0439 \u043E\u0442\u0440\u0438\u043C\u0443\u0432\u0430\u0442\u0438 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F, \u0439\u043E\u0433\u043E \u0456\u0441\u0442\u043E\u0440\u0456\u044F \u0437\u0431\u0435\u0440\u0456\u0433\u0430\u0454\u0442\u044C\u0441\u044F", ...form.getInputProps('active', { type: 'checkbox' }) })), _jsxs(Group, { justify: "flex-end", mt: "sm", children: [_jsx(Button, { variant: "default", onClick: onClose, children: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438" }), _jsx(Button, { type: "submit", loading: save.pending, children: "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438" })] })] }) }) }));
}
