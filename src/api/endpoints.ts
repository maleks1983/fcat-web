import { api, ApiError, downloadFile } from './client';
import { isoDate } from '../lib/format';
import type {
  DbRows,
  DbTable,
  AdminClient,
  ClientSave,
  AdminPage,
  AdminPerson,
  AdminRecordKind,
  BoardReplacement,
  BoxReport,
  FlashingWork,
  AssignmentUser,
  BoardType,
  BoardTypeSave,
  BoardHistory,
  BoxBoard,
  ClientType,
  DatePlan,
  DatePlanSave,
  ProductionTask,
  ProductionTaskSave,
  Firmware,
  FirmwareSave,
  FlashedSummary,
  HomeRework,
  LoginResponse,
  MonthlyProductOrder,
  MonthlyProductQuantity,
  Operation,
  OperationCompletion,
  OperationSave,
  Order,
  OrderCreate,
  OrderDetails,
  OrderUpdate,
  Product,
  ProductSave,
  User,
  UserSave,
  WorkerCompletion,
  WorkShift,
  WorkMonth,
  WorkShiftSave,
  StockBalance,
  StockDocument,
  StockDocumentSave,
  StockDocumentType,
  StockItem,
  StockItemCard,
  StockItemSave,
  DefectReason,
  DefectReasonSave,
  DefectRecord,
  DefectSave,
  QualityReplacement,
  QualitySummary,
  SearchResult,
  AuditEntry,
} from './types';

/**
 * Query keys. The first element is what the live stream invalidates: the server sends a topic
 * (plans, orders, boxes, shifts, warehouse) and every query under the matching keys reloads.
 */
export const keys = {
  users: ['users'] as const,
  operations: ['operations'] as const,
  products: ['products'] as const,
  firmware: ['firmware'] as const,
  boardTypes: ['board-types'] as const,
  plans: (scope: string, ...rest: unknown[]) => ['plans', scope, ...rest] as const,
  orders: ['orders'] as const,
  order: (id: number) => ['orders', id] as const,
  reworks: ['orders', 'home-reworks'] as const,
  shifts: (scope: string, ...rest: unknown[]) => ['shifts', scope, ...rest] as const,
  journal: (scope: string, ...rest: unknown[]) => ['journal', scope, ...rest] as const,
  boxes: (scope: string, ...rest: unknown[]) => ['boxes', scope, ...rest] as const,
  warehouseAll: ['warehouse'] as const,
  warehouse: (scope: string, ...rest: unknown[]) => ['warehouse', scope, ...rest] as const,
  qualityAll: ['quality'] as const,
  quality: (scope: string, ...rest: unknown[]) => ['quality', scope, ...rest] as const,
};

/** Live topic → query key prefixes to reload. */
export const LIVE_TOPIC_KEYS: Record<string, string[]> = {
  plans: ['plans', 'journal', 'orders'],
  orders: ['orders', 'plans'],
  boxes: ['boxes', 'orders'],
  shifts: ['shifts'],
  warehouse: ['warehouse'],
  quality: ['quality'],
};

export const authApi = {
  login: (username: string, password: string) =>
    api.post<LoginResponse>('/api/auth/login', { username, password }),
  logout: () => api.post<void>('/api/auth/logout'),
};

export const usersApi = {
  list: () => api.get<User[]>('/api/users'),
  create: (dto: UserSave) => api.post<User>('/api/users', dto),
  update: (id: string, dto: UserSave) => api.put<User>(`/api/users/${id}`, dto),
  remove: (id: string) => api.delete(`/api/users/${id}`),
};

export const operationsApi = {
  list: (activeOnly = false) => api.get<Operation[]>('/api/operations', { activeOnly }),
  create: (dto: OperationSave) => api.post<Operation>('/api/operations', dto),
  update: (id: number, dto: OperationSave) => api.put<Operation>(`/api/operations/${id}`, dto),
  remove: (id: number) => api.delete(`/api/operations/${id}`),
};

export const productsApi = {
  list: () => api.get<Product[]>('/api/products'),
  create: (dto: ProductSave) => api.post<Product>('/api/products', dto),
  update: (id: number, dto: ProductSave) => api.put<Product>(`/api/products/${id}`, dto),
  remove: (id: number) => api.delete(`/api/products/${id}`),
  uploadFile: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<{ url: string }>('/api/uploads/product-file', form);
  },
};

function firmwareForm(dto: FirmwareSave): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(dto)) {
    if (value === null || value === undefined || value === '') continue;
    if (value instanceof File) form.append(key, value);
    else form.append(key, String(value));
  }
  return form;
}

export const firmwareApi = {
  list: () => api.get<Firmware[]>('/api/firmware'),
  /** The library with archived firmware too. */
  listWithArchived: () => api.get<Firmware[]>('/api/firmware?includeArchived=true'),
  create: (dto: FirmwareSave) => api.post<Firmware>('/api/firmware', firmwareForm(dto)),
  /** The server overwrites every field (a missing one becomes empty): send the whole record. */
  update: (id: number, dto: FirmwareSave) =>
    api.put<Firmware>(`/api/firmware/${id}`, firmwareForm(dto)),
  /** Firmware is never deleted: boards flashed with it keep it. */
  archive: (id: number) => api.delete(`/api/firmware/${id}`),
  restore: (id: number) => api.post(`/api/firmware/${id}/restore`),
  download: (firmware: Firmware) =>
    downloadFile(`/api/firmware/${firmware.id}/download`, `${firmware.name || 'firmware'}.hex`),
};

export const boardTypesApi = {
  list: () => api.get<BoardType[]>('/api/board-types'),
  create: (dto: BoardTypeSave) => api.post<BoardType>('/api/board-types', dto),
  update: (id: number, dto: BoardTypeSave) => api.put<BoardType>(`/api/board-types/${id}`, dto),
  remove: (id: number) => api.delete(`/api/board-types/${id}`),
};

export const productionTasksApi = {
  list: (ids: number[]) => api.get<ProductionTask[]>('/api/production-tasks', { ids }),
  create: (dto: ProductionTaskSave) => api.post<ProductionTask>('/api/production-tasks', dto),
  /** Start date, client, comment (copied to every unfinished box), a larger quantity. */
  update: (id: number, dto: ProductionTaskSave) => api.put<ProductionTask>(`/api/production-tasks/${id}`, dto),
  remove: (id: number) => api.delete(`/api/production-tasks/${id}`),
  /** Task by quantity: nobody new starts it; those at work still report. */
  close: (id: number) => api.post<ProductionTask>(`/api/production-tasks/${id}/close`),
};

export const plansApi = {
  /**
   * date = a worker's queue (not yet taken, planned up to that day); day = the admin's view of a
   * day (every task planned for it in any state, plus earlier unfinished ones).
   */
  list: (params: { date?: string; day?: string; orderRequestIds?: number[]; completedOn?: string } = {}) =>
    api.get<DatePlan[]>('/api/date-plans', params),
  myActive: () => api.get<DatePlan[]>('/api/date-plans/my-active'),
  myCompleted: (date: string) => api.get<DatePlan[]>('/api/date-plans/my-completed', { date }),
  assignees: () => api.get<AssignmentUser[]>('/api/date-plans/assignees'),
  create: (dto: DatePlanSave) => api.post<DatePlan>('/api/date-plans', dto),
  update: (id: number, dto: DatePlanSave) => api.put<DatePlan>(`/api/date-plans/${id}`, dto),
  remove: (id: number) => api.delete(`/api/date-plans/${id}`),
  start: (id: number) => api.post<void>(`/api/date-plans/${id}/start`),
  /** Reserves boards of a production task for me: whole boxes, the last one split. */
  reserve: (productionTaskId: number, quantity: number) =>
    api.post<DatePlan[]>('/api/date-plans/reserve', { productionTaskId, quantity }),
  /** doneStepIds: the ticked checklist of a box at a group operation (all steps are required). */
  complete: (id: number, actualQuantity?: number | null, doneStepIds?: number[]) =>
    api.post<void>(`/api/date-plans/${id}/complete`, {
      actualQuantity: actualQuantity ?? null,
      doneStepIds: doneStepIds ?? null,
    }),
  /** Task by quantity: what I made; finish ends my work on it, otherwise I go on. */
  report: (id: number, quantity: number, finish: boolean) =>
    api.post<DatePlan>(`/api/date-plans/${id}/report`, { actualQuantity: quantity, finish }),
  split: (id: number, quantity: number, targetUsername: string) =>
    api.post<DatePlan>(`/api/date-plans/${id}/split`, { quantity, targetUsername }),
};

export const ordersApi = {
  /** The list sends its dates as "08.12.2026": turned into ISO here, like every other date. */
  list: () =>
    api.get<Order[]>('/api/order-requests').then((orders = []) =>
      orders.map((order) => ({
        ...order,
        shipmentDate: isoDate(order.shipmentDate),
        receivedDate: isoDate(order.receivedDate),
        startWorkDate: isoDate(order.startWorkDate),
        returnShipmentDate: isoDate(order.returnShipmentDate),
      })),
    ),
  /** The server answers an unknown id with 200 and no body: turned into a 404 here. */
  get: async (id: number) => {
    const details = await api.get<OrderDetails | undefined>(`/api/order-requests/${id}`);
    if (!details) throw new ApiError(404, 'Замовлення не знайдено');
    return details;
  },
  homeReworks: () => api.get<HomeRework[]>('/api/order-requests/home-reworks'),
  monthlyProductQuantities: () =>
    api.get<MonthlyProductQuantity[]>('/api/order-requests/monthly-product-quantities'),
  monthlyProductOrders: (product: string) =>
    api.get<MonthlyProductOrder[]>('/api/order-requests/monthly-product-orders', { product }),
  create: (dto: OrderCreate) => api.post<void>('/api/order-requests', dto),
  update: (id: number, dto: OrderUpdate) => api.patch<void>(`/api/order-requests/${id}`, dto),
  remove: (id: number) => api.delete(`/api/order-requests/${id}`),
  /** A known client by phone, or null (the server answers an unknown phone with 204). */
  lookupClient: (phone: string) =>
    api
      .get<{ id: number; firstName: string | null; secondName: string | null; lastName: string | null; phone: string; clientType: ClientType | null }>(
        '/api/clients/lookup',
        { phone },
      )
      .then((client) => client ?? null)
      .catch(() => null),
};

/** Builds the full PATCH body of an order: the server overwrites every field. */
export function orderUpdateFrom(details: OrderDetails): OrderUpdate {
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
    dueDate: details.dueDate ?? '',
    priority: details.priority ?? 'NORMAL',
  };
}

export const shiftsApi = {
  list: () => api.get<WorkShift[]>('/api/work-shifts'),
  activeAll: () => api.get<WorkShift[]>('/api/work-shifts/active-all'),
  /** 404 from the server means "no open shift". */
  myActive: () =>
    api.get<WorkShift>('/api/work-shifts/my-active').catch((error) => {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }),
  myMonthlyTotal: (month: string) =>
    api.get<number>('/api/work-shifts/my-monthly-total', { month }),
  startMy: () => api.post<WorkShift>('/api/work-shifts/start-my'),
  completeMy: () => api.patch<WorkShift>('/api/work-shifts/complete-my'),
  createManual: (dto: WorkShiftSave) => api.post<WorkShift>('/api/work-shifts/manual', dto),
  update: (id: number, dto: WorkShiftSave) => api.put<WorkShift>(`/api/work-shifts/${id}`, dto),
  remove: (id: number) => api.delete(`/api/work-shifts/${id}`),
  /** Opens a shift for a worker now (admin). */
  start: (userId: string) => api.post<WorkShift>('/api/work-shifts/start', { userId }),
  /** Closes a worker's open shift now, with the work done in it (admin). */
  complete: (id: number, operations: { operationId: number; quantity: number }[]) =>
    api.patch<WorkShift>(`/api/work-shifts/${id}/complete`, { operations }),
};

export const journalApi = {
  myCompletion: (from: string, to: string) =>
    api.get<OperationCompletion[]>('/api/work-journal/my-completion', { from, to }),
  completion: (from: string, to: string) =>
    api.get<WorkerCompletion[]>('/api/work-journal/completion', { from, to }),
  sync: () => api.post<{ saved: number }>('/api/date-plans/work-journal/sync'),
  /** month: "YYYY-MM". */
  month: (month: string) => api.get<WorkMonth>(`/api/work-journal/months/${month}`),
  /** Writes a month that is over again from the journal and the shifts (admin). */
  closeMonth: (month: string) => api.post<WorkMonth>(`/api/work-journal/months/${month}/close`),
};

/** Work done in production, counted (admin). */
export const productionWorkApi = {
  /** Boards flashed from..to (both inclusive, YYYY-MM-DD). */
  flashing: (from: string, to: string) => api.get<FlashingWork[]>('/api/production-work/flashing', { from, to }),
  /** Completed production boxes per worker and operation by the norms (like the work journal). */
  completion: (from: string, to: string) =>
    api.get<WorkerCompletion[]>('/api/production-work/completion', { from, to }),
  /** The logged-in worker's own production work by the norms. */
  myCompletion: (from: string, to: string) =>
    api.get<OperationCompletion[]>('/api/production-work/my-completion', { from, to }),
};

export const boardsApi = {
  todaySummary: () => api.get<FlashedSummary[]>('/api/device-registrations/today-summary'),
  box: (boxId: number | string) =>
    api.get<BoxBoard[]>(`/api/device-registrations/box/${encodeURIComponent(String(boxId))}`),
  history: (params: { serialNumber?: string; trackingNumber?: number; datePlanId?: number }) =>
    api.get<BoardHistory[]>('/api/device-registrations/history', params),
  replacements: (serial: string) => api.get<BoardReplacement[]>('/api/board-replacements', { serial }),
  /** Box reports that hold the board (searched on the server). */
  boxesOf: (serial: string) => api.get<BoxReport[]>('/api/box-reports', { serial }),
  /** Boxes the flashers packed for these tasks. */
  boxesOfPlans: (datePlanIds: number[]) => api.get<BoxReport[]>('/api/box-reports', { datePlanIds }),
  /** Serial ranges of production boxes by box id: { "123": "D0000001-D0000050" }. */
  boxRanges: (boxIds: number[]) => api.get<Record<string, string>>('/api/box-reports/ranges', { boxIds }),
  monthlyExportXlsx: () =>
    downloadFile('/api/device-registrations/monthly-export.xlsx', 'flashed-boards.xlsx'),
};

/** Admin panel: records corrected one field at a time ({ field, value }). */
/** Raw database tables (super admin): rows are named by their primary key values. */
export const tablesApi = {
  list: () => api.get<DbTable[]>('/api/admin/tables'),
  rows: (table: string, q: string, page: number, size: number) =>
    api.get<DbRows>(`/api/admin/tables/${encodeURIComponent(table)}`, { q, page, size }),
  update: (table: string, key: Record<string, string>, field: string, value: string | null) =>
    api.patch<void>(`/api/admin/tables/${encodeURIComponent(table)}`, { key, field, value }),
  insert: (table: string, values: Record<string, string>) =>
    api.post<void>(`/api/admin/tables/${encodeURIComponent(table)}`, { values }),
  remove: (table: string, key: Record<string, string>) =>
    api.post<void>(`/api/admin/tables/${encodeURIComponent(table)}/delete`, { key }),
};

export const adminApi = {
  records: <T>(kind: AdminRecordKind, from: string, to: string) =>
    api.get<AdminPage<T>>(`/api/admin/${kind}`, { from, to }),
  patch: (kind: AdminRecordKind | 'clients' | 'date-plans', id: number, field: string, value: unknown) =>
    api.patch<void>(`/api/admin/${kind}/${id}`, { field, value }),
  remove: (kind: AdminRecordKind | 'clients', id: number) => api.delete(`/api/admin/${kind}/${id}`),
  clients: () => api.get<AdminClient[]>('/api/admin/clients'),
  createClient: (dto: ClientSave) => api.post<AdminClient>('/api/admin/clients', dto),
  saveClient: (id: number, dto: ClientSave) => api.put<void>(`/api/admin/clients/${id}`, dto),
  people: () => api.get<AdminPerson[]>('/api/admin/people'),
  /** Adds a work journal row by hand (it replaces the automatic one of that day). */
  addJournal: (row: { date: string; userId: string; operationId: number; quantity: number; note: string }) =>
    api.post<{ id: number }>('/api/admin/work-journal', row),
};

export const warehouseApi = {
  items: () => api.get<StockItem[]>('/api/warehouse/items'),
  createItem: (dto: StockItemSave) => api.post<StockItem>('/api/warehouse/items', dto),
  updateItem: (id: number, dto: StockItemSave) => api.put<StockItem>(`/api/warehouse/items/${id}`, dto),
  removeItem: (id: number) => api.delete(`/api/warehouse/items/${id}`),
  saveComponents: (id: number, rows: { componentId: number; quantity: number }[]) =>
    api.put<StockItem>(`/api/warehouse/items/${id}/components`, rows),
  card: (id: number, from: string | null, to: string | null) =>
    api.get<StockItemCard>(`/api/warehouse/items/${id}/movements`, { from, to }),
  balances: (date: string | null) => api.get<StockBalance[]>('/api/warehouse/balances', { date }),
  documents: (type: StockDocumentType | null, from: string | null, to: string | null) =>
    api.get<StockDocument[]>('/api/warehouse/documents', { type, from, to }),
  document: (id: number) => api.get<StockDocument>(`/api/warehouse/documents/${id}`),
  create: (dto: StockDocumentSave) => api.post<StockDocument>('/api/warehouse/documents', dto),
  update: (id: number, dto: StockDocumentSave) => api.put<StockDocument>(`/api/warehouse/documents/${id}`, dto),
  remove: (id: number) => api.delete(`/api/warehouse/documents/${id}`),
  post: (id: number) => api.post<StockDocument>(`/api/warehouse/documents/${id}/post`),
  unpost: (id: number) => api.post<StockDocument>(`/api/warehouse/documents/${id}/unpost`),
};

export const qualityApi = {
  reasons: () => api.get<DefectReason[]>('/api/defect-reasons'),
  createReason: (dto: DefectReasonSave) => api.post<DefectReason>('/api/defect-reasons', dto),
  updateReason: (id: number, dto: DefectReasonSave) => api.put<DefectReason>(`/api/defect-reasons/${id}`, dto),
  removeReason: (id: number) => api.delete(`/api/defect-reasons/${id}`),
  record: (dto: DefectSave) => api.post<DefectRecord>('/api/defects', dto),
  defects: (from: string, to: string) => api.get<DefectRecord[]>('/api/defects', { from, to }),
  defectsOfPlan: (datePlanId: number) => api.get<DefectRecord[]>('/api/defects', { datePlanId }),
  removeDefect: (id: number) => api.delete(`/api/defects/${id}`),
  summary: (from: string, to: string) => api.get<QualitySummary>('/api/defects/summary', { from, to }),
  replacements: (from: string, to: string) => api.get<QualityReplacement[]>('/api/defects/replacements', { from, to }),
  setReplacementReason: (id: number, reasonId: number | null, note: string | null) =>
    api.put<QualityReplacement>(`/api/defects/replacements/${id}`, { reasonId, note }),
};

export const searchApi = {
  search: (q: string) => api.get<SearchResult[]>('/api/search', { q }),
};

export const auditApi = {
  list: (params: { from?: string; to?: string; entity?: string; entityId?: number; username?: string; limit?: number }) =>
    api.get<AuditEntry[]>('/api/audit', params),
};
