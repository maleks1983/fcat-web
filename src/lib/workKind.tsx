import type { ReactNode } from 'react';
import { IconBuildingFactory2, IconRecycle } from '@tabler/icons-react';

/** The two kinds of work: new boards (main production) and clients' boards (rework). */
export type WorkKind = 'production' | 'rework';

/** How each kind looks everywhere, so the two never blend: own colour, own icon. */
export const WORK_KINDS: Record<WorkKind, { label: string; color: string; icon: (size?: number) => ReactNode }> = {
  production: {
    label: 'Основне виробництво',
    color: 'indigo',
    icon: (size = 18) => <IconBuildingFactory2 size={size} />,
  },
  rework: {
    label: 'Переробка',
    color: 'orange',
    icon: (size = 18) => <IconRecycle size={size} />,
  },
};
