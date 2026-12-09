import { api, ApiError, downloadFile } from './client';
import { isoDate } from '../lib/format';
/**
 * Query keys. The first element is what the live stream invalidates: the server sends a topic
 * (plans, orders, boxes, shifts) and every query under the matching keys reloads.
 */
export const keys = {
    users: ['users'],
    operations: ['operations'],
    products: ['products'],
    firmware: ['firmware'],
    boardTypes: ['board-types'],
    plans: (scope, ...rest) => ['plans', scope, ...rest],
    orders: ['orders'],
    order: (id) => ['orders', id],
    reworks: ['orders', 'home-reworks'],
    shifts: (scope, ...rest) => ['shifts', scope, ...rest],
    journal: (scope, ...rest) => ['journal', scope, ...rest],
    boxes: (scope, ...rest) => ['boxes', scope, ...rest],
};
/** Live topic → query key prefixes to reload. */
export const LIVE_TOPIC_KEYS = {
    plans: ['plans', 'journal', 'orders'],
    orders: ['orders', 'plans'],
    boxes: ['boxes', 'orders'],
    shifts: ['shifts'],
};
export const authApi = {
    login: (username, password) => api.post('/api/auth/login', { username, password }),
    logout: () => api.post('/api/auth/logout'),
};
export const usersApi = {
    list: () => api.get('/api/users'),
    create: (dto) => api.post('/api/users', dto),
    update: (id, dto) => api.put(`/api/users/${id}`, dto),
    remove: (id) => api.delete(`/api/users/${id}`),
};
export const operationsApi = {
    list: (activeOnly = false) => api.get('/api/operations', { activeOnly }),
    create: (dto) => api.post('/api/operations', dto),
    update: (id, dto) => api.put(`/api/operations/${id}`, dto),
    remove: (id) => api.delete(`/api/operations/${id}`),
};
export const productsApi = {
    list: () => api.get('/api/products'),
    create: (dto) => api.post('/api/products', dto),
    update: (id, dto) => api.put(`/api/products/${id}`, dto),
    remove: (id) => api.delete(`/api/products/${id}`),
    uploadFile: (file) => {
        const form = new FormData();
        form.append('file', file);
        return api.post('/api/uploads/product-file', form);
    },
};
function firmwareForm(dto) {
    const form = new FormData();
    for (const [key, value] of Object.entries(dto)) {
        if (value === null || value === undefined || value === '')
            continue;
        if (value instanceof File)
            form.append(key, value);
        else
            form.append(key, String(value));
    }
    return form;
}
export const firmwareApi = {
    list: () => api.get('/api/firmware'),
    /** The library with archived firmware too. */
    listWithArchived: () => api.get('/api/firmware?includeArchived=true'),
    create: (dto) => api.post('/api/firmware', firmwareForm(dto)),
    /** The server overwrites every field (a missing one becomes empty): send the whole record. */
    update: (id, dto) => api.put(`/api/firmware/${id}`, firmwareForm(dto)),
    /** Firmware is never deleted: boards flashed with it keep it. */
    archive: (id) => api.delete(`/api/firmware/${id}`),
    restore: (id) => api.post(`/api/firmware/${id}/restore`),
    download: (firmware) => downloadFile(`/api/firmware/${firmware.id}/download`, `${firmware.name || 'firmware'}.hex`),
};
export const boardTypesApi = {
    list: () => api.get('/api/board-types'),
    create: (dto) => api.post('/api/board-types', dto),
    update: (id, dto) => api.put(`/api/board-types/${id}`, dto),
    remove: (id) => api.delete(`/api/board-types/${id}`),
};
export const plansApi = {
    list: (params = {}) => api.get('/api/date-plans', params),
    myActive: () => api.get('/api/date-plans/my-active'),
    myCompleted: (date) => api.get('/api/date-plans/my-completed', { date }),
    assignees: () => api.get('/api/date-plans/assignees'),
    create: (dto) => api.post('/api/date-plans', dto),
    update: (id, dto) => api.put(`/api/date-plans/${id}`, dto),
    remove: (id) => api.delete(`/api/date-plans/${id}`),
    start: (id) => api.post(`/api/date-plans/${id}/start`),
    complete: (id, actualQuantity) => api.post(`/api/date-plans/${id}/complete`, { actualQuantity: actualQuantity ?? null }),
    split: (id, quantity, targetUsername) => api.post(`/api/date-plans/${id}/split`, { quantity, targetUsername }),
};
export const ordersApi = {
    /** The list sends its dates as "08.12.2026": turned into ISO here, like every other date. */
    list: () => api.get('/api/order-requests').then((orders = []) => orders.map((order) => ({
        ...order,
        shipmentDate: isoDate(order.shipmentDate),
        receivedDate: isoDate(order.receivedDate),
        startWorkDate: isoDate(order.startWorkDate),
        returnShipmentDate: isoDate(order.returnShipmentDate),
    }))),
    /** The server answers an unknown id with 200 and no body: turned into a 404 here. */
    get: async (id) => {
        const details = await api.get(`/api/order-requests/${id}`);
        if (!details)
            throw new ApiError(404, 'Замовлення не знайдено');
        return details;
    },
    homeReworks: () => api.get('/api/order-requests/home-reworks'),
    monthlyProductQuantities: () => api.get('/api/order-requests/monthly-product-quantities'),
    monthlyProductOrders: (product) => api.get('/api/order-requests/monthly-product-orders', { product }),
    create: (dto) => api.post('/api/order-requests', dto),
    update: (id, dto) => api.patch(`/api/order-requests/${id}`, dto),
    remove: (id) => api.delete(`/api/order-requests/${id}`),
    /** A known client by phone, or null (the server answers an unknown phone with 204). */
    lookupClient: (phone) => api
        .get('/api/clients/lookup', { phone })
        .then((client) => client ?? null)
        .catch(() => null),
};
/** Builds the full PATCH body of an order: the server overwrites every field. */
export function orderUpdateFrom(details) {
    return {
        quantity: details.quantity,
        shipmentDate: details.shipmentDate,
        receivedDate: details.receivedDate,
        startWorkDate: details.startWorkDate,
        returnShipmentDate: details.returnShipmentDate,
        trackingNumberOut: details.trackingNumberOut,
        description: details.description,
        productId: details.productId,
        addressToDelivery: details.addressToDelivery,
        status: details.status,
        clientFirstName: details.client?.firstName ?? null,
        clientLastName: details.client?.lastName ?? null,
        clientSecondName: details.client?.secondName ?? null,
        clientPhone: details.client?.phone ?? null,
        clientType: details.client?.clientType ?? null,
        contactName: details.contactName ?? '',
        contactPhone: details.contactPhone ?? '',
    };
}
export const shiftsApi = {
    list: () => api.get('/api/work-shifts'),
    activeAll: () => api.get('/api/work-shifts/active-all'),
    /** 404 from the server means "no open shift". */
    myActive: () => api.get('/api/work-shifts/my-active').catch((error) => {
        if (error instanceof ApiError && error.status === 404)
            return null;
        throw error;
    }),
    myMonthlyTotal: (month) => api.get('/api/work-shifts/my-monthly-total', { month }),
    startMy: () => api.post('/api/work-shifts/start-my'),
    completeMy: () => api.patch('/api/work-shifts/complete-my'),
    createManual: (dto) => api.post('/api/work-shifts/manual', dto),
    update: (id, dto) => api.put(`/api/work-shifts/${id}`, dto),
    remove: (id) => api.delete(`/api/work-shifts/${id}`),
    /** Opens a shift for a worker now (admin). */
    start: (userId) => api.post('/api/work-shifts/start', { userId }),
    /** Closes a worker's open shift now, with the work done in it (admin). */
    complete: (id, operations) => api.patch(`/api/work-shifts/${id}/complete`, { operations }),
};
export const journalApi = {
    myCompletion: (from, to) => api.get('/api/work-journal/my-completion', { from, to }),
    completion: (from, to) => api.get('/api/work-journal/completion', { from, to }),
    sync: () => api.post('/api/date-plans/work-journal/sync'),
    /** month: "YYYY-MM". */
    month: (month) => api.get(`/api/work-journal/months/${month}`),
    /** Writes a month that is over again from the journal and the shifts (admin). */
    closeMonth: (month) => api.post(`/api/work-journal/months/${month}/close`),
};
export const boardsApi = {
    todaySummary: () => api.get('/api/device-registrations/today-summary'),
    box: (boxId) => api.get(`/api/device-registrations/box/${encodeURIComponent(String(boxId))}`),
    history: (params) => api.get('/api/device-registrations/history', params),
    replacements: (serial) => api.get('/api/board-replacements', { serial }),
    /** Box reports that hold the board (searched on the server). */
    boxesOf: (serial) => api.get('/api/box-reports', { serial }),
    monthlyExportXlsx: () => downloadFile('/api/device-registrations/monthly-export.xlsx', 'flashed-boards.xlsx'),
};
/** Admin panel: records corrected one field at a time ({ field, value }). */
/** Raw database tables (super admin): rows are named by their primary key values. */
export const tablesApi = {
    list: () => api.get('/api/admin/tables'),
    rows: (table, q, page, size) => api.get(`/api/admin/tables/${encodeURIComponent(table)}`, { q, page, size }),
    update: (table, key, field, value) => api.patch(`/api/admin/tables/${encodeURIComponent(table)}`, { key, field, value }),
    insert: (table, values) => api.post(`/api/admin/tables/${encodeURIComponent(table)}`, { values }),
    remove: (table, key) => api.post(`/api/admin/tables/${encodeURIComponent(table)}/delete`, { key }),
};
export const adminApi = {
    records: (kind, from, to) => api.get(`/api/admin/${kind}`, { from, to }),
    patch: (kind, id, field, value) => api.patch(`/api/admin/${kind}/${id}`, { field, value }),
    remove: (kind, id) => api.delete(`/api/admin/${kind}/${id}`),
    clients: () => api.get('/api/admin/clients'),
    people: () => api.get('/api/admin/people'),
    /** Adds a work journal row by hand (it replaces the automatic one of that day). */
    addJournal: (row) => api.post('/api/admin/work-journal', row),
};
