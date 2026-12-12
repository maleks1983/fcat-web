/** Names of what the «Журнал змін» shows, from the API path's entity and action. */
export const AUDIT_ENTITIES: Record<string, string> = {
  'production-tasks': 'Завдання',
  'date-plans': 'Коробка / рядок завдання',
  'order-requests': 'Замовлення',
  'warehouse/items': 'Склад: номенклатура',
  'warehouse/documents': 'Склад: документ',
  users: 'Користувач',
  products: 'Продукт',
  operations: 'Операція',
  firmware: 'Прошивка',
  'board-types': 'Тип плати',
  'admin/clients': 'Клієнт',
  'work-shifts': 'Зміна',
  'work-journal': 'Журнал роботи',
  'defect-reasons': 'Причина браку',
  defects: 'Брак',
  'defects/replacements': 'Причина заміни плати',
  uploads: 'Файл',
};

export const AUDIT_ACTIONS: Record<string, string> = {
  create: 'створено',
  update: 'змінено',
  delete: 'видалено',
  start: 'взято в роботу',
  complete: 'виконано',
  report: 'вказано зроблене',
  reserve: 'зарезервовано',
  split: 'поділено',
  close: 'закрито',
  post: 'проведено',
  unpost: 'скасовано проведення',
  restore: 'відновлено',
  'start-my': 'почато зміну',
  'complete-my': 'закінчено зміну',
};

export function auditEntity(entity: string): string {
  if (AUDIT_ENTITIES[entity]) return AUDIT_ENTITIES[entity];
  if (entity.startsWith('admin/tables/')) return `Таблиця ${entity.slice('admin/tables/'.length)}`;
  if (entity.startsWith('admin/')) return `Адміністрування: ${entity.slice('admin/'.length)}`;
  return entity;
}

export const auditAction = (action: string) => AUDIT_ACTIONS[action] ?? action;

/** The data sent, as short "поле: значення" lines (top level only; lists shown by size). */
export function auditFields(body: string | null): { name: string; value: string }[] {
  if (!body) return [];
  const json = body.startsWith('?') ? body.slice(body.indexOf(' ') + 1) : body;
  try {
    const value: unknown = JSON.parse(json);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return [{ name: '', value: json }];
    return Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([name, v]) => ({
        name,
        value: Array.isArray(v) ? (v.every((x) => typeof x !== 'object') ? v.join(', ') : `${v.length} шт`) : typeof v === 'object' ? JSON.stringify(v) : String(v),
      }));
  } catch {
    return [{ name: '', value: body }];
  }
}
