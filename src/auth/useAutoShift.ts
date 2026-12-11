import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { shiftsApi } from '../api/endpoints';
import { today } from '../lib/format';

const OPENED_KEY = 'fcat.shift-opened';

/**
 * As in fcat: the shift opens when the user comes to the site, and the server closes it by
 * itself (at the end of the day: 18:00, or 30 min after a task taken later). fcat opens it at
 * login; here the sign-in is kept between visits, so the shift is opened on the first visit of
 * each day instead (and when a tab left open overnight is looked at again). The server's
 * start-my returns the open shift if there is one already.
 */
export function useAutoShift(username: string | undefined, enabled: boolean) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!username || !enabled) return;
    let busy = false;

    const open = () => {
      const mark = `${username}:${today()}`;
      if (busy || localStorage.getItem(OPENED_KEY) === mark) return;
      busy = true;
      shiftsApi
        .startMy()
        .then(() => {
          localStorage.setItem(OPENED_KEY, mark);
          void queryClient.invalidateQueries({ queryKey: ['shifts'] });
        })
        .catch(() => undefined)
        .finally(() => {
          busy = false;
        });
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') open();
    };

    open();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [username, enabled, queryClient]);
}
