// Which orders fall into the tiles and the date period above the orders table.
import dayjs from 'dayjs';
import type { Order, OrderStatus } from '../../api/types';
import { parseDate } from '../../lib/format';

export const CLOSED: OrderStatus[] = ['COMPLETED', 'CANCELLED', 'DELIVERED'];

/** The parcel went back to the client (or the order is closed): its deadline no longer matters. */
export const orderDone = (o: Pick<Order, 'status'>) => CLOSED.includes(o.status) || o.status === 'SHIPPED';
const DONE: OrderStatus[] = ['COMPLETED', 'SHIPPED', 'DELIVERED'];

/** The four groups shown as tiles above the table; a click on a tile shows only that group. */
export type Group4 = 'working' | 'queue' | 'toShip' | 'month';

export const inGroup: Record<Group4, (order: Order) => boolean> = {
  working: (o) => Boolean(o.activeOperationStatus),
  queue: (o) =>
    !CLOSED.includes(o.status) && o.status !== 'AWAITING_SHIPMENT' && o.status !== 'SHIPPED' && !o.activeOperationStatus,
  toShip: (o) => o.status === 'AWAITING_SHIPMENT',
  month: (o) => {
    if (!DONE.includes(o.status)) return false;
    const date = o.returnShipmentDate ?? o.startWorkDate;
    return Boolean(parseDate(date)?.isSame(dayjs(), 'month'));
  },
};

export type DateField = 'shipmentDate' | 'receivedDate' | 'startWorkDate' | 'returnShipmentDate';
export type Period = { field: DateField; from: string; to: string };

export const inPeriod = (order: Order, period: Period) => {
  const value = order[period.field];
  return Boolean(value) && value! >= period.from && value!.slice(0, 10) <= period.to;
};
