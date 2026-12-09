import { notifications } from '@mantine/notifications';
import { modals } from '@mantine/modals';
import { createElement } from 'react';
export function notifySuccess(message) {
    notifications.show({ color: 'teal', message, autoClose: 2500 });
}
export function notifyError(error, title = 'Не вдалося виконати дію') {
    const message = error instanceof Error ? error.message : String(error ?? 'Невідома помилка');
    notifications.show({ color: 'red', title, message, autoClose: 6000 });
}
/** Resolves true when the user confirms. Replaces window.confirm. */
export function confirmAction(options) {
    return new Promise((resolve) => {
        modals.openConfirmModal({
            title: options.title,
            centered: true,
            children: createElement('div', { style: { fontSize: 'var(--mantine-font-size-sm)' } }, options.message),
            labels: { confirm: options.confirmLabel ?? 'Підтвердити', cancel: 'Скасувати' },
            confirmProps: { color: options.danger ? 'red' : undefined },
            onConfirm: () => resolve(true),
            onCancel: () => resolve(false),
            onClose: () => resolve(false),
        });
    });
}
