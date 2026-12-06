import type { McuType, OrderStatus, UserRole, WorkMode } from '../api/types';

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: 'Адміністратор',
  OPERATOR: 'Оператор',
  FLASHER: 'Прошивальник',
  TESTER: 'Тестувальник',
  WAREHOUSE_KEEPER: 'Комірник',
  CASE_PRINTER: 'Оператор друку на корпусах',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  IN_PROGRESS: 'В обробці',
  SHIPPED: 'Відправлено',
  DELIVERED: 'Доставлено',
  COMPLETED: 'Завершено',
  CANCELLED: 'Скасовано',
  AWAITING_CALLBACK: 'Очікує дзвінка',
  AWAITING_FLASH: 'Очікує прошивку',
  AWAITING_DISASSEMBLY: 'Очікує розбирання',
  AWAITING_TESTING: 'Очікує тестування',
  AWAITING_ASSEMBLY: 'Очікує складання',
  AWAITING_SHIPMENT: 'Очікує відправки',
  RECEIVED: 'Отримано',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  IN_PROGRESS: 'blue',
  SHIPPED: 'indigo',
  DELIVERED: 'teal',
  COMPLETED: 'green',
  CANCELLED: 'gray',
  AWAITING_CALLBACK: 'yellow',
  AWAITING_FLASH: 'violet',
  AWAITING_DISASSEMBLY: 'orange',
  AWAITING_TESTING: 'cyan',
  AWAITING_ASSEMBLY: 'grape',
  AWAITING_SHIPMENT: 'pink',
  RECEIVED: 'lime',
};

/** What an order is going through right now, when a task is open on it. */
export const ACTIVE_OPERATION_LABELS: Record<string, string> = {
  AWAITING_DISASSEMBLY: 'Розбирається',
  AWAITING_FLASH: 'Прошивається',
  AWAITING_TESTING: 'Тестується',
  AWAITING_ASSEMBLY: 'Складається',
};

/** Name of the work a task (date plan) stands for, by its status. */
export const WORK_LABELS: Record<string, string> = {
  AWAITING_DISASSEMBLY: 'Розбирання',
  AWAITING_FLASH: 'Прошивка',
  AWAITING_TESTING: 'Тестування',
  AWAITING_ASSEMBLY: 'Складання',
  AWAITING_SHIPMENT: 'Відправка',
};

export const WORK_COLORS: Record<string, string> = {
  AWAITING_DISASSEMBLY: 'orange',
  AWAITING_FLASH: 'violet',
  AWAITING_TESTING: 'cyan',
  AWAITING_ASSEMBLY: 'grape',
  AWAITING_SHIPMENT: 'pink',
};

export const WORK_MODE_LABELS: Record<WorkMode, string> = {
  AUTONOMOUS: 'Автономний',
  EXTENDED: 'Розширений',
  BOTH: 'Обидва',
};

export const MCU_LABELS: Record<McuType, string> = {
  C011: 'STM32C011',
  G030: 'STM32G030',
};

export const toOptions = <K extends string>(labels: Record<K, string>) =>
  (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ value, label }));

export function workLabel(status: string | null | undefined): string {
  if (!status) return '—';
  return WORK_LABELS[status] ?? ORDER_STATUS_LABELS[status as OrderStatus] ?? status;
}

export function orderStatusLabel(status: string | null | undefined, active?: string | null): string {
  if (active) return ACTIVE_OPERATION_LABELS[active] ?? 'В роботі';
  if (!status) return '—';
  return ORDER_STATUS_LABELS[status as OrderStatus] ?? status;
}
