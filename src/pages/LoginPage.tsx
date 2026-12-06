import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Center,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconAlertCircle, IconLock, IconPhone } from '@tabler/icons-react';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import classes from './LoginPage.module.css';

export function LoginPage() {
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm({
    initialValues: { username: '', password: '' },
    validate: {
      username: (value) => (value.trim() ? null : 'Введіть номер телефону'),
      password: (value) => (value ? null : 'Введіть пароль'),
    },
  });

  const submit = form.onSubmit(async (values) => {
    setError(null);
    setLoading(true);
    try {
      await login(values.username, values.password);
    } catch (loginError) {
      setError(
        loginError instanceof ApiError && loginError.status === 401
          ? 'Невірний телефон або пароль'
          : loginError instanceof Error
            ? loginError.message
            : 'Не вдалося увійти',
      );
    } finally {
      setLoading(false);
    }
  });

  return (
    <Box className={classes.page}>
      <Center mih="100dvh" p="md">
        <Paper className={classes.card} p={{ base: 'lg', sm: 36 }} radius="xl" shadow="xl" withBorder>
          <Stack gap="lg">
            <Stack gap={6} align="center">
              <img src="/favicon.svg" alt="" width={56} height={56} />
              <Title order={2}>FCat Operations</Title>
              <Text c="dimmed" size="sm" ta="center">
                Увійдіть, щоб продовжити роботу
              </Text>
            </Stack>

            <form onSubmit={submit}>
              <Stack gap="md">
                <TextInput
                  label="Телефон"
                  placeholder="380XXXXXXXXX"
                  leftSection={<IconPhone size={16} />}
                  autoComplete="username"
                  inputMode="tel"
                  size="md"
                  autoFocus
                  {...form.getInputProps('username')}
                />
                <PasswordInput
                  label="Пароль"
                  leftSection={<IconLock size={16} />}
                  autoComplete="current-password"
                  size="md"
                  {...form.getInputProps('password')}
                />
                {error && (
                  <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
                    {error}
                  </Alert>
                )}
                <Button type="submit" size="md" fullWidth loading={loading} mt="xs">
                  Увійти
                </Button>
              </Stack>
            </form>
          </Stack>
        </Paper>
      </Center>
    </Box>
  );
}
