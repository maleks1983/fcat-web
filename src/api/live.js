import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { rawRequest } from './client';
import { LIVE_TOPIC_KEYS } from './endpoints';
// Live updates from GET /api/events (Server-Sent Events). The server sends "changed" with a
// topic; matching queries reload. fetch instead of EventSource: the stream needs the
// Authorization header. The stream is closed while the tab is hidden (phones suspend it anyway)
// and everything reloads when the tab comes back.
const RETRY_MS = 3000;
export function useLiveUpdates(enabled) {
    const queryClient = useQueryClient();
    const [connected, setConnected] = useState(false);
    useEffect(() => {
        if (!enabled)
            return;
        let controller = null;
        let retryTimer;
        let stopped = false;
        const invalidate = (topic) => {
            const prefixes = LIVE_TOPIC_KEYS[topic];
            if (!prefixes)
                return;
            prefixes.forEach((prefix) => queryClient.invalidateQueries({ queryKey: [prefix] }));
        };
        const connect = async () => {
            if (stopped || controller || document.hidden)
                return;
            controller = new AbortController();
            try {
                const response = await rawRequest('/api/events', {
                    signal: controller.signal,
                    cache: 'no-store',
                    headers: { Accept: 'text/event-stream' },
                });
                if (!response.ok || !response.body)
                    throw new Error(`HTTP ${response.status}`);
                const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
                let buffer = '';
                let eventName = 'message';
                for (;;) {
                    const { value, done } = await reader.read();
                    if (done)
                        break;
                    buffer += value;
                    let newline;
                    while ((newline = buffer.indexOf('\n')) >= 0) {
                        const line = buffer.slice(0, newline).replace(/\r$/, '');
                        buffer = buffer.slice(newline + 1);
                        if (line === '')
                            eventName = 'message';
                        else if (line.startsWith('event:')) {
                            eventName = line.slice(6).trim();
                            if (eventName === 'ready')
                                setConnected(true);
                        }
                        else if (line.startsWith('data:') && eventName === 'changed') {
                            invalidate(line.slice(5).trim());
                        }
                    }
                }
            }
            catch (error) {
                if (error.name !== 'AbortError') {
                    console.warn('Live updates unavailable:', error.message);
                }
            }
            finally {
                controller = null;
                setConnected(false);
                if (!stopped && !document.hidden) {
                    retryTimer = window.setTimeout(connect, RETRY_MS);
                }
            }
        };
        const onVisibility = () => {
            if (document.hidden) {
                controller?.abort();
            }
            else {
                queryClient.invalidateQueries();
                window.clearTimeout(retryTimer);
                void connect();
            }
        };
        document.addEventListener('visibilitychange', onVisibility);
        void connect();
        return () => {
            stopped = true;
            window.clearTimeout(retryTimer);
            controller?.abort();
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [enabled, queryClient]);
    return connected;
}
