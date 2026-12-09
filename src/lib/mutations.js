import { useMutation, useQueryClient } from '@tanstack/react-query';
import { confirmAction, notifyError, notifySuccess } from './notify';
/**
 * A mutation that reloads the given queries afterwards and reports the result with a toast.
 * Errors are shown and re-thrown, so callers (forms, inline cells) can keep their state.
 */
export function useAction(fn, options) {
    const queryClient = useQueryClient();
    const mutation = useMutation({
        mutationFn: fn,
        onSuccess: async (result) => {
            await Promise.all(options.invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
            const message = typeof options.success === 'function' ? options.success(result) : options.success;
            if (message)
                notifySuccess(message);
        },
        onError: (error) => notifyError(error),
    });
    return {
        run: (args) => mutation.mutateAsync(args),
        pending: mutation.isPending,
    };
}
/** Asks for confirmation, then deletes. */
export function useDelete(fn, options) {
    const action = useAction(fn, { invalidate: options.invalidate, success: 'Видалено' });
    /** Resolves to true once the record is deleted. */
    return async (id, name) => {
        const confirmed = await confirmAction({
            title: `Видалити ${options.what}?`,
            message: name
                ? `«${name}» буде видалено без можливості відновлення.`
                : 'Запис буде видалено без можливості відновлення.',
            confirmLabel: 'Видалити',
            danger: true,
        });
        if (!confirmed)
            return false;
        try {
            await action.run(id);
            return true;
        }
        catch {
            /* already reported */
            return false;
        }
    };
}
