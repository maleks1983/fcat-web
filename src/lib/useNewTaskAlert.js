import { useEffect, useRef } from 'react';
import { notifications } from '@mantine/notifications';
import { workLabel } from './labels';
/** A short two-tone chime, without an audio file. */
function chime() {
    try {
        const context = new AudioContext();
        [880, 1320].forEach((frequency, index) => {
            const oscillator = context.createOscillator();
            const gain = context.createGain();
            oscillator.frequency.value = frequency;
            oscillator.connect(gain);
            gain.connect(context.destination);
            const start = context.currentTime + index * 0.18;
            gain.gain.setValueAtTime(0.0001, start);
            gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
            oscillator.start(start);
            oscillator.stop(start + 0.32);
        });
        setTimeout(() => void context.close(), 1000);
    }
    catch {
        /* sound is optional (the browser may block it until the first click) */
    }
}
/**
 * Tells the worker, with a toast and a chime, when tasks appear that were not there before.
 * While disabled it keeps track of the tasks silently, so nothing old is announced later.
 */
export function useNewTaskAlert(plans, enabled = true) {
    const known = useRef(null);
    useEffect(() => {
        if (!plans)
            return;
        const ids = new Set(plans.map((plan) => plan.id));
        if (known.current && enabled) {
            const fresh = plans.filter((plan) => !known.current.has(plan.id));
            if (fresh.length) {
                chime();
                notifications.show({
                    color: 'brand',
                    title: fresh.length === 1 ? 'Нове завдання' : `Нових завдань: ${fresh.length}`,
                    message: fresh
                        .slice(0, 3)
                        .map((plan) => `${workLabel(plan.status)}: ${plan.productName} — ${plan.quantity} шт`)
                        .join('\n'),
                    autoClose: 8000,
                    style: { whiteSpace: 'pre-line' },
                });
            }
        }
        known.current = ids;
    }, [plans, enabled]);
}
