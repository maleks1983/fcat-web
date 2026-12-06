import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Group,
  Modal,
  MultiSelect,
  PasswordInput,
  SimpleGrid,
  Stack,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconPlus } from '@tabler/icons-react';
import { keys, usersApi } from '../../api/endpoints';
import type { User, UserRole, UserSave } from '../../api/types';
import { DataTable } from '../../components/DataTable';
import type { Column } from '../../components/DataTable';
import { RowActions } from '../../components/common';
import { ROLE_LABELS, toOptions } from '../../lib/labels';
import { personName } from '../../lib/format';
import { useAction, useDelete } from '../../lib/mutations';

const ROLE_OPTIONS = toOptions(ROLE_LABELS);
const ROLE_COLORS: Record<UserRole, string> = {
  ADMIN: 'red',
  OPERATOR: 'blue',
  FLASHER: 'violet',
  TESTER: 'cyan',
  WAREHOUSE_KEEPER: 'orange',
  CASE_PRINTER: 'grape',
};

function toSave(user: User): UserSave {
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    secondName: user.secondName,
    phone: user.phone,
    roles: user.roles,
    password: null, // empty → the server keeps the current password
  };
}

export function UsersSection() {
  const query = useQuery({ queryKey: keys.users, queryFn: usersApi.list });
  const [editing, setEditing] = useState<User | 'new' | null>(null);

  const update = useAction(
    ({ id, dto }: { id: string; dto: UserSave }) => usersApi.update(id, dto),
    { invalidate: [keys.users], success: 'Збережено' },
  );
  const remove = useDelete(usersApi.remove, { invalidate: [keys.users], what: 'користувача' });

  const columns: Column<User>[] = [
    {
      key: 'lastName',
      label: 'Прізвище',
      editor: { type: 'text' },
      render: (user) => user.lastName || '—',
    },
    { key: 'firstName', label: "Ім'я", editor: { type: 'text' } },
    { key: 'secondName', label: 'По батькові', editor: { type: 'text' }, hideOnMobile: true },
    { key: 'phone', label: 'Телефон', editor: { type: 'text', placeholder: '380…' } },
    {
      key: 'roles',
      label: 'Ролі',
      value: (user) => user.roles,
      editor: { type: 'multiselect', options: ROLE_OPTIONS },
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
  ];

  return (
    <>
      <DataTable
        rows={query.data}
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
        rowActions={(user) => (
          <RowActions
            onEdit={() => setEditing(user)}
            onDelete={() => remove(user.id, personName(user.lastName, user.firstName))}
          />
        )}
        toolbar={
          <Button leftSection={<IconPlus size={16} />} onClick={() => setEditing('new')}>
            Додати користувача
          </Button>
        }
      />
      {editing && <UserForm user={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function UserForm({ user, onClose }: { user: User | null; onClose: () => void }) {
  const save = useAction(
    (dto: UserSave) => (user ? usersApi.update(user.id, dto) : usersApi.create(dto)),
    { invalidate: [keys.users], success: user ? 'Користувача оновлено' : 'Користувача додано' },
  );

  const form = useForm<UserSave>({
    initialValues: user
      ? toSave(user)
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
          <MultiSelect label="Ролі" withAsterisk data={ROLE_OPTIONS} {...form.getInputProps('roles')} />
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
