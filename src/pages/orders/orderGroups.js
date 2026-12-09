// Which orders fall into the tiles and the date period above the orders table.
import dayjs from 'dayjs';
import { parseDate } from '../../lib/format';
export const CLOSED = ['COMPLETED', 'CANCELLED', 'DELIVERED'];
const DONE = ['COMPLETED', 'SHIPPED', 'DELIVERED'];
export const inGroup = {
    working: (o) => Boolean(o.activeOperationStatus),
    queue: (o) => !CLOSED.includes(o.status) && o.status !== 'AWAITING_SHIPMENT' && o.status !== 'SHIPPED' && !o.activeOperationStatus,
    toShip: (o) => o.status === 'AWAITING_SHIPMENT',
    month: (o) => {
        if (!DONE.includes(o.status))
            return false;
        const date = o.returnShipmentDate ?? o.startWorkDate;
        return Boolean(parseDate(date)?.isSame(dayjs(), 'month'));
    },
};
export const inPeriod = (order, period) => {
    const value = order[period.field];
    return Boolean(value) && value >= period.from && value.slice(0, 10) <= period.to;
};
