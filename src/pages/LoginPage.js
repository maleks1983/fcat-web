import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Alert, Box, Button, Center, Paper, PasswordInput, Stack, Text, TextInput, Title, } from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconAlertCircle, IconLock, IconPhone } from '@tabler/icons-react';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/auth';
import classes from './LoginPage.module.css';
export function LoginPage() {
    const { login } = useAuth();
    const [error, setError] = useState(null);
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
        }
        catch (loginError) {
            setError(loginError instanceof ApiError && loginError.status === 401
                ? 'Невірний телефон або пароль'
                : loginError instanceof Error
                    ? loginError.message
                    : 'Не вдалося увійти');
        }
        finally {
            setLoading(false);
        }
    });
    return (_jsx(Box, { className: classes.page, children: _jsx(Center, { mih: "100dvh", p: "md", children: _jsx(Paper, { className: classes.card, p: { base: 'lg', sm: 36 }, radius: "xl", shadow: "xl", withBorder: true, children: _jsxs(Stack, { gap: "lg", children: [_jsxs(Stack, { gap: 6, align: "center", children: [_jsx("img", { src: "/favicon.svg", alt: "", width: 56, height: 56 }), _jsx(Title, { order: 2, children: "FCat Operations" }), _jsx(Text, { c: "dimmed", size: "sm", ta: "center", children: "\u0423\u0432\u0456\u0439\u0434\u0456\u0442\u044C, \u0449\u043E\u0431 \u043F\u0440\u043E\u0434\u043E\u0432\u0436\u0438\u0442\u0438 \u0440\u043E\u0431\u043E\u0442\u0443" })] }), _jsx("form", { onSubmit: submit, children: _jsxs(Stack, { gap: "md", children: [_jsx(TextInput, { label: "\u0422\u0435\u043B\u0435\u0444\u043E\u043D", placeholder: "380XXXXXXXXX", leftSection: _jsx(IconPhone, { size: 16 }), autoComplete: "username", inputMode: "tel", size: "md", autoFocus: true, ...form.getInputProps('username') }), _jsx(PasswordInput, { label: "\u041F\u0430\u0440\u043E\u043B\u044C", leftSection: _jsx(IconLock, { size: 16 }), autoComplete: "current-password", size: "md", ...form.getInputProps('password') }), error && (_jsx(Alert, { color: "red", variant: "light", icon: _jsx(IconAlertCircle, { size: 18 }), children: error })), _jsx(Button, { type: "submit", size: "md", fullWidth: true, loading: loading, mt: "xs", children: "\u0423\u0432\u0456\u0439\u0442\u0438" })] }) })] }) }) }) }));
}
