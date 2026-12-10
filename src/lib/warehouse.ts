import type { StockDocumentType, StockItemKind } from '../api/types';

export const DOCUMENT_TYPE_LABELS: Record<StockDocumentType, string> = {
  RECEIPT: 'Прихід',
  SHIPMENT: 'Відвантаження',
  INVENTORY: 'Інвентаризація',
  PRODUCTION: 'Випуск продукції',
};

export const DOCUMENT_TYPE_COLORS: Record<StockDocumentType, string> = {
  RECEIPT: 'teal',
  SHIPMENT: 'orange',
  INVENTORY: 'grape',
  PRODUCTION: 'indigo',
};

/** Who the counterparty of a document is. */
export const COUNTERPARTY_LABELS: Record<StockDocumentType, string | null> = {
  RECEIPT: 'Постачальник',
  SHIPMENT: 'Отримувач',
  INVENTORY: null,
  PRODUCTION: null,
};

export const ITEM_KIND_LABELS: Record<StockItemKind, string> = {
  PRODUCT: 'Виріб',
  COMPONENT: 'Комплектуюча',
};

/** A quantity with its unit, up to 3 decimals (metres, kilograms). */
export function formatQuantity(value: number | null | undefined, unit?: string): string {
  if (value === null || value === undefined) return '—';
  const text = Number(value).toLocaleString('uk-UA', { maximumFractionDigits: 3 });
  return unit ? `${text} ${unit}` : text;
}

/** Below its minimum (and the minimum is set). */
export function isLow(quantity: number, minQuantity: number | null): boolean {
  return minQuantity !== null && minQuantity > 0 && quantity < minQuantity;
}
