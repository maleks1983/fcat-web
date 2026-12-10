import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Group,
  ActionIcon,
  Modal,
  MultiSelect,
  SegmentedControl,
  Switch,
  PasswordInput,
  SimpleGrid,
  Stack,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus, IconUserCheck, IconUserOff } from '@tabler/icons-react';
import { keys, usersApi } from '../../api/endpoints';
import type { User, UserRole, UserSave } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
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
    locked: (user: User) => !isSuperAdmin && user.roles.includes('SUPER_ADMIN'),
  };
}
const ROLE_COLORS: Record<UserRole, string> = {
  SUPER_ADMIN: 'pink',
  ADMIN: 'red',
  OPERATOR: 'teal',
  FLASHER: 'violet',
  TESTER: 'yellow',
  WAREHOUSE_KEEPER: 'orange',
  CASE_PRINTER: 'grape',
  MANAGER: 'indigo',
};

function toSave(user: User): UserSave {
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

const isActive = (user: User) => user.active !== false;

function fullName(user: User) {
  return personName(user.lastName, user.firstName);
}

export function UsersSection() {
  const { roleOptions, locked } = useRoleRules();
  const query = useQuery({ queryKey: keys.users, queryFn: usersApi.list });
  const [editing, setEditing] = useState<User | 'new' | null>(null);

  const update = useAction(
    ({ id, dto }: { id: string; dto: UserSave }) => usersApi.update(id, dto),
    { invalidate: [keys.users], success: 'Збережено' },
  );
  const [filter, setFilter] = useState<'active' | 'inactive' | 'all'>('active');
  const users = query.data ?? [];
  const inactiveCount = users.filter((user) => !isActive(user)).length;
  const rows = useMemo(
    () =>
      query.data?.filter((user) => filter === 'all' || (filter === 'active') === isActive(user)),
    [query.data, filter],
  );

  const setActive = async (user: User, active: boolean) => {
    if (!active) {
      const confirmed = await confirmAction({
        title: 'Деактивувати користувача?',
        message: `«${fullName(user)}» більше не зможе входити й отримувати завдання. Його зміни, завдання та журнал залишаться. Активувати знову можна будь-коли.`,
        confirmLabel: 'Деактивувати',
        danger: true,
      });
      if (!confirmed) return;
    }
    await update
      .run({ id: user.id, dto: { ...toSave(user), active } })
      .catch(() => undefined);
  };

  const columns: Column<User>[] = [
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
      render: (user) => (
        <Group gap={4}>
          {user.roles.map((role) => (
            <Badge key={role} color={ROLE_COLORS[role]} variant="light" tt="none">
              {ROLE_LABELS[role] ?? role}
            </Badge>
          ))}
        </Group>
      ),
    },
    {
      key: 'active',
      label: 'Стан',
      value: (user) => isActive(user),
      render: (user) =>
        isActive(user) ? (
          <Badge color="teal" variant="light" tt="none">Активний</Badge>
        ) : (
          <Badge color="gray" variant="light" tt="none">Неактивний</Badge>
        ),
      searchable: false,
    },
  ];

  return (
    <>
      <DataTable
        rows={rows}
        loading={query.isLoading}
        error={query.error}
        columns={columns}
        rowKey={(user) => user.id}
        cardTitle={(user) => personName(user.lastName, user.firstName, user.secondName)}
        initialSort={{ key: 'lastName', direction: 'asc' }}
        searchPlaceholder="Пошук за ім'ям або телефоном"
        onCellSave={(user, key, value) =>
          update.run({ id: user.id, dto: { ...toSave(user), [key]: value } }).then(() => undefined)
        }
        rowStyle={(user) => (isActive(user) ? undefined : { opacity: 0.6 })}
        rowActions={(user) => locked(user) ? null : (
          <RowActions onEdit={() => setEditing(user)}>
            {isActive(user) ? (
              <Tooltip label="Деактивувати">
                <ActionIcon variant="subtle" color="red" onClick={() => void setActive(user, false)} aria-label="Деактивувати">
                  <IconUserOff size={18} />
                </ActionIcon>
              </Tooltip>
            ) : (
              <Tooltip label="Активувати">
                <ActionIcon variant="subtle" color="teal" onClick={() => void setActive(user, true)} aria-label="Активувати">
                  <IconUserCheck size={18} />
                </ActionIcon>
              </Tooltip>
            )}
          </RowActions>
        )}
        toolbar={
          <Group gap="sm">
            <SegmentedControl
              value={filter}
              onChange={(value) => setFilter(value as typeof filter)}
              data={[
                { value: 'active', label: `Активні ${users.length - inactiveCount}` },
                { value: 'inactive', label: `Неактивні ${inactiveCount}` },
                { value: 'all', label: 'Усі' },
              ]}
            />
            <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
              Додати користувача
            </Button>
          </Group>
        }
      />
      {editing && <UserForm user={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function UserForm({ user, onClose }: { user: User | null; onClose: () => void }) {
  const { roleOptions } = useRoleRules();
  const save = useAction(
    (dto: UserSave) => (user ? usersApi.update(user.id, dto) : usersApi.create(dto)),
    { invalidate: [keys.users], success: user ? 'Користувача оновлено' : 'Користувача додано' },
  );

  const form = useForm<UserSave>({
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
    } catch {
      /* shown by useAction */
    }
  });

  return (
    <Modal opened onClose={onClose} title={user ? 'Редагування користувача' : 'Новий користувач'} size="lg">
      <form onSubmit={submit}>
        <Stack>
          <SimpleGrid cols={{ base: 1, sm: 3 }}>
            <TextInput label="Прізвище" withAsterisk {...form.getInputProps('lastName')} />
            <TextInput label="Ім'я" withAsterisk {...form.getInputProps('firstName')} />
            <TextInput label="По батькові" {...form.getInputProps('secondName')} />
          </SimpleGrid>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            <TextInput label="Телефон (логін)" withAsterisk inputMode="tel" {...form.getInputProps('phone')} />
            <PasswordInput
              label="Пароль"
              withAsterisk={!user}
              description={user ? 'Залиште порожнім, щоб не змінювати' : undefined}
              autoComplete="new-password"
              {...form.getInputProps('password')}
            />
          </SimpleGrid>
          <MultiSelect label="Ролі" withAsterisk data={roleOptions} {...form.getInputProps('roles')} />
          {user && (
            <Switch
              label="Активний"
              description="Неактивний користувач не може входити й отримувати завдання, його історія зберігається"
              {...form.getInputProps('active', { type: 'checkbox' })}
            />
          )}
          <Group justify="flex-end" mt="sm">
            <Button variant="default" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" loading={save.pending}>
              Зберегти
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
