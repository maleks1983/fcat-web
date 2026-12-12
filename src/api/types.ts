// Shapes of the fcat backend DTOs (com.api.fcat.dto). Dates come as ISO strings.

export type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'OPERATOR'
  | 'FLASHER'
  | 'TESTER'
  | 'WAREHOUSE_KEEPER'
  | 'CASE_PRINTER'
  | 'MANAGER';

export type OrderStatus =
  | 'IN_PROGRESS'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'AWAITING_CALLBACK'
  | 'AWAITING_FLASH'
  | 'AWAITING_DISASSEMBLY'
  | 'AWAITING_TESTING'
  | 'AWAITING_ASSEMBLY'
  | 'AWAITING_SHIPMENT'
  | 'RECEIVED';

export type McuType = 'C011' | 'G030';
export type WorkMode = 'AUTONOMOUS' | 'EXTENDED' | 'BOTH';
export type FirmwareProfile = 'FCAT' | 'FCAT2';

export interface BoardTypeField { name: string; label: string | null; value: string; }
/**
 * Norm of a shared operation for a board type: a coefficient, or an explicit standard time in
 * seconds. factor is what the work journal applies (coefficient, else time / operation time, else 1).
 */
export interface BoardTypeNorm {
  operationId: number;
  operationName?: string | null;
  operationStandardSeconds?: number | null;
  coefficient: number | null;
  standardSeconds: number | null;
  factor?: number | null;
}
export interface BoardType {
  id: number;
  name: string;
  description: string | null;
  /** Selects the firmware form, naming rules and tester diagnostics profile. */
  firmwareProfile: FirmwareProfile | null;
  /** File name template: {type}, {name}, {mcu}, {mode}, {params}. Empty: the usual name. */
  firmwareNameTemplate: string | null;
  fields: BoardTypeField[];
  norms: BoardTypeNorm[];
}
/** firmwareNameTemplate, fields or norms left out (or null) stay as they are; '' / [] clear them. */
export type BoardTypeSave = Omit<BoardType, 'id' | 'firmwareNameTemplate' | 'fields' | 'norms'> & {
  firmwareNameTemplate?: string | null;
  fields?: BoardTypeField[] | null;
  norms?: Pick<BoardTypeNorm, 'operationId' | 'coefficient' | 'standardSeconds'>[] | null;
};

export interface LoginResponse {
  id: number | null;
  username: string;
  fullName: string;
  token: string;
  role: string | null;
  roles: string[];
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  secondName: string | null;
  password: string | null;
  roles: UserRole[];
  phone: string;
  /** Deactivated users cannot log in; their history stays. Missing on older backends (= active). */
  active?: boolean;
}

export interface UserSave {
  firstName: string;
  lastName: string;
  secondName: string | null;
  password: string | null;
  roles: UserRole[];
  phone: string;
  /** null or missing: keep as is. */
  active?: boolean | null;
}

export interface Operation {
  id: number;
  number: number | null;
  name: string;
  standardSeconds: number | null;
  coefficient: number | null;
  active: boolean | null;
  /** Worker role that does the operation in production tasks. */
  workerRole?: 'OPERATOR' | 'FLASHER' | 'TESTER' | null;
  /** Group this operation is a step of (e.g. «Збирання»): one worker does the chosen steps at once. */
  parentId?: number | null;
}

/** parentId: 0 makes the operation standalone (null on the server keeps the current group). */
export type OperationSave = Omit<Operation, 'id'>;

export interface Product {
  id: number;
  name: string;
  description: string | null;
  firmwareId: number | null;
  firmwareName: string | null;
  caseViewUrl: string | null;
  caseTemplateUrl: string | null;
  passportIncluded: boolean | null;
  passportFileUrl: string | null;
  instructionIncluded: boolean | null;
  instructionFileUrl: string | null;
  operations: Operation[];
  c0FirmwareId: number | null;
  c0FirmwareName: string | null;
  g0FirmwareId: number | null;
  g0FirmwareName: string | null;
  boardTypeId: number | null;
  boardTypeName: string | null;
}

export interface ProductSave {
  name: string;
  description: string | null;
  firmwareId: number | null;
  caseViewUrl: string | null;
  caseTemplateUrl: string | null;
  passportIncluded: boolean;
  passportFileUrl: string | null;
  instructionIncluded: boolean;
  instructionFileUrl: string | null;
  operationIds: number[];
  c0FirmwareId: number | null;
  g0FirmwareId: number | null;
  /** null: taken from the C0 (else G0) firmware's board type. */
  boardTypeId: number | null;
}

export interface Firmware {
  id: number;
  name: string;
  fileName: string | null;
  dataChecksumSha256: string | null;
  description: string | null;
  mcuType: McuType | null;
  workMode: WorkMode | null;
  safetyTimerSeconds: number | null;
  combatModeActivationTimeSeconds: number | null;
  powerButtonHoldTimeSeconds: number | null;
  selfDestructionTimeSeconds: number | null;
  inertialActivationEnabled: boolean | null;
  highPassFilterEnabled: boolean | null;
  inertialActivationSensitivityG: number | null;
  disarmResetsSelfInitiation: boolean | null;
  signalLostResetsSelfInitiation: boolean | null;
  /** FCAT2-only configuration. Durations are stored in seconds by the API. */
  extendedModeOnly: boolean | null;
  accelerometerEnabled: boolean | null;
  noSelfInitiation: boolean | null;
  useExternalSwitch: boolean | null;
  impactActivationThresholdMilliG: number | null;
  activatorSelfInitiationTimerSeconds: number | null;
  activationDelaySeconds: number | null;
  preArmMinDurationSeconds: number | null;
  signalLastSeenTimeoutEnabled: boolean | null;
  boardTypeId: number | null;
  boardTypeName: string | null;
  /** Hidden from the library; boards flashed with it keep it. */
  archived: boolean;
}

export type FirmwareSave = Omit<Firmware, 'id' | 'fileName' | 'dataChecksumSha256' | 'boardTypeName' | 'archived'> & {
  file?: File | null;
};

/** How urgent a task or a parcel is: urgent work goes first. */
export type Priority = 'NORMAL' | 'HIGH' | 'URGENT';

export interface DatePlan {
  id: number;
  boxId: number | null;
  /** The production task this plan is a part of (parts split or carried over keep it). */
  productionTaskId: number | null;
  /** Operation the production box is at (production tasks only). */
  operationId?: number | null;
  operationName?: string | null;
  planDate: string;
  productId: number | null;
  productName: string | null;
  firmwareId: number | null;
  firmwareName: string | null;
  c0FirmwareId: number | null;
  c0FirmwareName: string | null;
  g0FirmwareId: number | null;
  g0FirmwareName: string | null;
  middlePositionTest: boolean | null;
  /** For testing tasks: ORDINARY (звичайний тест) or SPECIAL (спецтест). */
  testType: 'ORDINARY' | 'SPECIAL' | null;
  caseViewUrl: string | null;
  passportType: string | null;
  instructionIncluded: boolean | null;
  quantity: number | null;
  actualQuantity: number | null;
  comment: string | null;
  /** Deadline of the box's task (else of its parcel), YYYY-MM-DD. */
  dueDate?: string | null;
  priority?: Priority | null;
  orderRequestId: number | null;
  trackingNumberIn: number | null;
  status: string | null;
  rework: boolean | null;
  started: boolean | null;
  startedAt: string | null;
  startedBy: string | null;
  startedByUsername: string | null;
  /** Id of the user who took the task; null for older tasks (and older backends). */
  startedByUserId?: string | null;
  /** Who reserved the box (production): only they take it. */
  reservedByUserId?: string | null;
  reservedBy?: string | null;
  /** In the worker's queue: the box is at its task's first operation, reserved by quantity. */
  firstStep?: boolean | null;
  /** Checklist of an unfinished box at a group operation (e.g. «Збирання»): the task's chosen steps. */
  steps?: { id: number; name: string }[] | null;
  completed: boolean | null;
  completedAt: string | null;
  /**
   * Part of a task by quantity: the waiting row is what is left (everyone starts from it), a
   * started row is one worker's work, a done row is one report of theirs.
   */
  byQuantity?: boolean | null;
  /** Task by quantity: its whole quantity and what the workers have reported so far. */
  taskQuantity?: number | null;
  taskDoneQuantity?: number | null;
}

/** What the admin starts in «Основне виробництво → Завдання»; it is split into parts (day tasks). */
export interface ProductionTask {
  id: number;
  startDate: string;
  productId: number;
  productName: string;
  /** Rework task: the client's parcel. Null for production. */
  orderRequestId?: number | null;
  trackingNumberIn?: number | null;
  clientId: number | null;
  clientName: string | null;
  quantity: number;
  partSize: number | null;
  comment: string | null;
  /** When the task should be done, YYYY-MM-DD; null: no deadline. */
  dueDate?: string | null;
  priority?: Priority | null;
  operations: { id: number; name: string; workerRole?: string | null }[];
  /** Chosen steps of the group operations; parentId names the group. */
  steps?: { id: number; name: string; parentId: number }[];
  /** Operations boxes already took or did: they stay, in the same order. */
  lockedOperationIds?: number[];
  createdAt: string;
  /** A task by quantity: one operation, no boxes; workers report what they made. */
  byQuantity?: boolean;
  /** Task by quantity: made through every operation (the slowest operation's reports). */
  doneQuantity?: number | null;
  /** Task by quantity: what the workers reported at each operation (they count apart). */
  operationsDone?: { operationId: number; done: number }[] | null;
}

export interface ProductionTaskSave {
  startDate: string;
  /** Production: required. Rework: taken from the parcel. */
  productId: number | null;
  /** Rework task: the client's parcel; product and customer come from it. */
  orderRequestId?: number | null;
  clientId: number | null;
  quantity: number;
  partSize: number | null;
  /** In the order they are done. */
  operationIds: number[];
  /** Steps of the chosen group operations (e.g. passport, instruction for «Збирання»). */
  stepIds?: number[];
  comment: string | null;
  /** Deadline (YYYY-MM-DD); null clears it. A parcel task without one takes the parcel's. */
  dueDate?: string | null;
  /** Null keeps the current one; a new task is NORMAL (a parcel task takes the parcel's). */
  priority?: Priority | null;
  /** A task by quantity: one operation, no boxes, workers report what they made. */
  byQuantity?: boolean;
}

export interface DatePlanSave {
  planDate: string;
  productId: number | null;
  orderRequestId: number | null;
  quantity: number | null;
  comment: string | null;
}

export interface AssignmentUser {
  username: string;
  displayName: string;
}

export interface Order {
  id: number;
  activeOperationStatus: string | null;
  trackingNumberIn: number | null;
  trackingNumberOut: number | null;
  clientPhone: string | null;
  clientName: string | null;
  /** Фізична чи юридична особа. */
  clientType: ClientType | null;
  /** Who to talk to about the parcel, when the sender is not the customer. */
  contactName: string | null;
  contactPhone: string | null;
  shipmentDate: string | null;
  receivedDate: string | null;
  startWorkDate: string | null;
  returnShipmentDate: string | null;
  quantity: number | null;
  productId: number | null;
  productName: string | null;
  description: string | null;
  status: OrderStatus;
  /** When the client expects the parcel back (DD.MM.YYYY). */
  dueDate?: string | null;
  priority?: Priority | null;
}

/** GET /api/order-requests/{id}: the entity itself, with the client and the delivery address. */
export interface OrderDetails {
  id: number;
  quantity: number | null;
  trackingNumberIn: number | null;
  trackingNumberOut: number | null;
  shipmentDate: string | null;
  receivedDate: string | null;
  startWorkDate: string | null;
  returnShipmentDate: string | null;
  description: string | null;
  status: OrderStatus;
  /** YYYY-MM-DD. */
  dueDate?: string | null;
  priority?: Priority | null;
  addressToDelivery: string | null;
  contactName: string | null;
  contactPhone: string | null;
  productId: number | null;
  productName: string | null;
  updatedAt: string | null;
  client: {
    id: number;
    firstName: string | null;
    secondName: string | null;
    lastName: string | null;
    phone: string | null;
    clientType: ClientType | null;
  } | null;
}

export type ClientType = 'PERSON' | 'COMPANY';

export interface OrderCreate {
  trackingNumberIn: number | null;
  shipmentDate: string | null;
  quantity: number | null;
  productId: number | null;
  description: string | null;
  clientFirstName: string | null;
  clientLastName: string | null;
  clientSecondName: string | null;
  clientPhone: string | null;
  clientType: ClientType | null;
  contactName: string | null;
  contactPhone: string | null;
  dueDate?: string | null;
  priority?: Priority | null;
}

/** PATCH /api/order-requests/{id} replaces every field: always send the whole order. */
export interface OrderUpdate {
  quantity: number | null;
  shipmentDate: string | null;
  receivedDate: string | null;
  startWorkDate: string | null;
  returnShipmentDate: string | null;
  trackingNumberOut: number | null;
  description: string | null;
  productId: number | null;
  addressToDelivery: string | null;
  status: OrderStatus | null;
  clientFirstName: string | null;
  clientLastName: string | null;
  clientSecondName: string | null;
  clientPhone: string | null;
  clientType: ClientType | null;
  /** Empty clears it; the old UI sends null, which keeps the stored value. */
  contactName: string | null;
  contactPhone: string | null;
  /** YYYY-MM-DD; empty clears it, null keeps it. */
  dueDate?: string | null;
  /** Null keeps it. */
  priority?: Priority | null;
}

export interface HomeRework {
  id: number;
  trackingNumberIn: number | null;
  quantity: number | null;
  status: OrderStatus;
  activeOperationStatus: string | null;
  productName: string | null;
  boxIds: number[] | null;
}

export interface WorkShiftOperation {
  id: number | null;
  operationId: number | null;
  operationName: string | null;
  quantity: number | null;
  standardSecondsTotal: number | null;
}

export interface WorkShift {
  id: number;
  userId: string;
  userName: string | null;
  workDate: string;
  startedAt: string | null;
  finishedAt: string | null;
  actualSeconds: number | null;
  standardSeconds: number | null;
  status: 'IN_PROGRESS' | 'COMPLETED';
  operations: WorkShiftOperation[] | null;
}

export interface WorkShiftSave {
  userId: string;
  workDate: string;
  startedAt: string | null;
  finishedAt: string | null;
  operations: { operationId: number; quantity: number }[];
}

export interface OperationCompletion {
  operationStatus: string;
  quantity: number;
  normativeSeconds: number;
}

export interface WorkerCompletion extends OperationCompletion {
  worker: string;
  workerUsername: string;
}

/** A month of the work report: closed on the 1st of the next month, with time on shifts then. */
export interface WorkMonth {
  month: string;
  /** Null while the month is open: its report is then summed live. */
  closedAt: string | null;
  hours: { worker: string; workerUsername: string; workedSeconds: number; shifts: number }[];
}

export interface FlashedSummary {
  name: string;
  firmware: string;
  quantity: number;
  boxes: FlashedBox[];
}

export interface BoardOperation {
  taskId: number | null;
  operationStatus: string | null;
  planDate: string | null;
  quantity: number | null;
  actualQuantity: number | null;
  performedBy: string | null;
  startedAt: string | null;
  completedAt: string | null;
  completed: boolean | null;
}

export interface BoardHistory {
  serialNumber: string;
  registrationType: string | null;
  datePlanId: number | null;
  /** Rework box: the box number of the task. */
  boxId: number | null;
  /** Flasher box the board is packed in (production boards). */
  boxNumber?: number | null;
  firmwareName: string | null;
  firmwarePath: string | null;
  firmwareChecksumSha256: string | null;
  mcuName: string | null;
  stationName: string | null;
  flashedAt: string | null;
  orderRequestId: number | null;
  trackingNumberIn: number | null;
  trackingNumberOut: number | null;
  productName: string | null;
  orderStatus: string | null;
  operations: BoardOperation[] | null;
}

export interface BoxBoard {
  serialNumber: string;
  firmwarePath: string | null;
  flashedAt: string | null;
}

export interface MonthlyProductOrder {
  trackingNumber: string;
  counterparty: string | null;
  phone: string | null;
  quantity: number;
}

export interface MonthlyProductQuantity {
  productName: string;
  quantity: number;
}

export interface FlashedBox {
  id: number;
  worker: string | null;
  serialNumbersText: string | null;
  firmwareName: string | null;
  quantity: number | null;
}

/** A board swapped for another one at a flashing station. */
export interface BoardReplacement {
  oldSerial: string;
  newSerial: string;
  oldMcuId: string | null;
  newMcuId: string | null;
  boxNumber: number | null;
  boxSerialNumbersText: string | null;
  performedBy: string | null;
  stationName: string | null;
  createdAt: string;
}

/** A box packed at a flashing station (box report), looked up by one of its boards. */
export interface BoxReport {
  boxNumber: number;
  quantity: number | null;
  firmwareName: string | null;
  /** The box's serials as ranges: "D0000001-D0000050, D0000099". */
  serialNumbersText: string | null;
  firstSerial?: string | null;
  lastSerial?: string | null;
  datePlanId: number | null;
  createdAt: string | null;
  performedBy: string | null;
  serialNumbers: string[] | null;
}

/* ───── Admin panel records ───── */

export interface AdminPage<T> {
  rows: T[];
  /** More rows matched than the server returns: narrow the period. */
  truncated: boolean;
}

export interface AdminRegistration {
  id: number;
  createdAt: string;
  serialNumber: string;
  mcuId: string;
  mcuName: string;
  firmwareName: string;
  registrationType: string;
  stationName: string;
  flasherId: number | null;
  worker: string | null;
  orderRequestId: number | null;
  trackingNumberIn: number | null;
}

export interface AdminBoxReport {
  id: number;
  createdAt: string;
  boxNumber: number;
  quantity: number;
  firmwareName: string;
  serialNumbersText: string;
  datePlanId: number | null;
  flasherId: number | null;
  worker: string | null;
}

export interface AdminReplacement {
  id: number;
  createdAt: string;
  oldSerial: string;
  newSerial: string;
  oldMcuId: string;
  newMcuId: string;
  mcuName: string;
  firmwareName: string;
  boxNumber: number | null;
  stationName: string;
  flasherId: number | null;
  worker: string | null;
}

export interface AdminRework {
  id: number;
  createdAt: string;
  serialNumber: string;
  firmwareName: string;
  mcuName: string;
  stationName: string;
  flasherId: number | null;
  worker: string | null;
  orderRequestId: number | null;
  trackingNumberIn: number | null;
}

/** A client card as the admin enters it; for a company the names and phone are its contact person. */
export interface ClientSave {
  clientType: ClientType;
  companyName: string;
  edrpou: string;
  lastName: string;
  firstName: string;
  secondName: string;
  phone: string;
  email: string;
  address: string;
  note: string;
}

export interface AdminClient {
  id: number;
  clientType: ClientType | null;
  companyName: string | null;
  edrpou: string | null;
  email: string | null;
  address: string | null;
  note: string | null;
  lastName: string;
  firstName: string;
  secondName: string | null;
  phone: string;
  orders: number;
  lastShipmentDate: string | null;
}

export interface AdminPerson {
  id: string;
  flasherId: number | null;
  name: string;
  active: boolean;
}

export type AdminRecordKind = 'registrations' | 'box-reports' | 'replacements' | 'reworks' | 'work-journal';

/** A row of the work journal: how much of an operation a worker did on a day. */
export interface AdminJournalEntry {
  id: number;
  date: string;
  userId: string;
  worker: string;
  operationId: number;
  operation: string;
  quantity: number;
  /** Corrected or added by hand: kept when the journal is rebuilt from the tasks. */
  manual: boolean;
  note: string | null;
}

/** A table of the database, as the super admin's raw table view lists it. */
export interface DbTable {
  name: string;
  rows: number;
}

export interface DbColumn {
  name: string;
  /** PostgreSQL type name: int8, varchar, bool, timestamptz… */
  type: string;
  nullable: boolean;
  primaryKey: boolean;
  editable: boolean;
  /** Table this column points to (foreign key), if any. */
  references: string | null;
}

export interface DbRows {
  table: string;
  /** Columns that name a row; empty → the table is read-only. */
  primaryKey: string[];
  columns: DbColumn[];
  /** Every value comes as text (or null). */
  rows: Record<string, string | null>[];
  total: number;
  page: number;
  size: number;
}

/** GET /api/production-work/flashing: boards one worker flashed with one firmware on one day. */
export interface FlashingWork {
  day: string;
  userId: string | null;
  userName: string;
  firmwareId: number | null;
  firmwareName: string;
  /** PRODUCTION, REWORK or TEST. */
  registrationType: string;
  boards: number;
}

/* ───────────── warehouse (/api/warehouse) ───────────── */

/** PRODUCT: a product of the catalog (made automatically); COMPONENT: added by the warehouse. */
export type StockItemKind = 'PRODUCT' | 'COMPONENT';
/** PRODUCTION: output of products, their components by specification go out. */
export type StockDocumentType = 'RECEIPT' | 'SHIPMENT' | 'INVENTORY' | 'PRODUCTION';
export type StockDocumentStatus = 'DRAFT' | 'POSTED';

export interface StockItem {
  id: number;
  kind: StockItemKind;
  productId: number | null;
  name: string;
  article: string | null;
  unit: string;
  minQuantity: number | null;
  archived: boolean;
  comment: string | null;
  /** Specification: what one unit is made of. */
  components: StockComponent[];
}

export interface StockComponent {
  componentId: number;
  name: string;
  unit: string;
  /** Per one unit of the item. */
  quantity: number;
}

/** Fields to change; a product's name comes from the catalog. */
export interface StockItemSave {
  name?: string | null;
  article?: string | null;
  unit?: string | null;
  minQuantity?: number | null;
  archived?: boolean | null;
  comment?: string | null;
}

export interface StockBalance {
  itemId: number;
  kind: StockItemKind;
  productId: number | null;
  name: string;
  article: string | null;
  unit: string;
  minQuantity: number | null;
  archived: boolean;
  quantity: number;
}

export interface StockDocumentLine {
  itemId: number;
  itemName: string;
  itemKind: StockItemKind;
  unit: string;
  /** Stock count: the counted quantity. */
  quantity: number;
  /** Stock count, once posted: what the books said. */
  bookQuantity: number | null;
  difference: number | null;
  /** Production output: a component used up by the specification (goes out). */
  consumed: boolean;
}

export interface StockDocument {
  id: number;
  type: StockDocumentType;
  number: string;
  status: StockDocumentStatus;
  docDate: string;
  counterparty: string | null;
  comment: string | null;
  createdBy: string | null;
  createdAt: string;
  postedBy: string | null;
  postedAt: string | null;
  /** Output booked automatically from this production task. */
  productionTaskId: number | null;
  lineCount: number;
  /** Only when one document is read. */
  lines: StockDocumentLine[] | null;
}

export interface StockDocumentSave {
  type: StockDocumentType;
  docDate: string | null;
  counterparty: string | null;
  comment: string | null;
  lines: { itemId: number; quantity: number }[];
}

export interface StockMovementRow {
  date: string;
  documentId: number;
  number: string;
  type: StockDocumentType;
  counterparty: string | null;
  quantity: number;
  balance: number;
}

export interface StockItemCard {
  item: StockItem;
  from: string;
  to: string;
  opening: number;
  closing: number;
  rows: StockMovementRow[];
}

/** «Якість»: why a board is defective. Used reasons are switched off, not deleted. */
export interface DefectReason {
  id: number;
  name: string;
  active: boolean;
  position: number;
  /** Some defect or replacement has it. */
  used: boolean;
}

export interface DefectReasonSave {
  name: string;
  active?: boolean;
  position?: number;
}

/** Defective boards a worker marked on a task: statistics only, the task's quantity stays. */
export interface DefectRecord {
  id: number;
  datePlanId: number | null;
  productionTaskId: number | null;
  orderRequestId: number | null;
  boxId: number | null;
  productName: string | null;
  operationName: string | null;
  /** Rework stage when the task has no operation. */
  stage: string | null;
  reasonId: number;
  reasonName: string;
  quantity: number;
  note: string | null;
  userName: string | null;
  createdAt: string;
}

export interface DefectSave {
  datePlanId: number;
  reasonId: number;
  quantity: number;
  note: string | null;
}

/** A board replaced at a station, with its reason. */
export interface QualityReplacement {
  id: number;
  oldSerial: string;
  newSerial: string;
  boxNumber: number | null;
  productName: string | null;
  userName: string | null;
  stationName: string | null;
  reasonId: number | null;
  reasonName: string | null;
  note: string | null;
  createdAt: string;
}

export interface QualityCountRow {
  name: string;
  defects: number;
  replacements: number;
}

export interface QualitySummary {
  from: string;
  to: string;
  defects: number;
  replacements: number;
  replacementsWithoutReason: number;
  byReason: QualityCountRow[];
  byProduct: QualityCountRow[];
  byOperation: QualityCountRow[];
}

/** One hit of the global search: where it leads in the app. */
export interface SearchResult {
  type: 'BOARD' | 'BOX' | 'TASK' | 'ORDER' | 'CLIENT';
  key: string;
  title: string;
  subtitle: string;
  link: string;
}

/** «Журнал змін»: one change made through the app. */
export interface AuditEntry {
  id: number;
  at: string;
  username: string | null;
  userName: string | null;
  method: string;
  path: string;
  /** What was changed: "production-tasks", "warehouse/documents"… */
  entity: string;
  entityId: number | null;
  /** create, update, delete or the path's verb (start, post, close…). */
  action: string;
  /** The data sent (JSON), passwords hidden. */
  body: string | null;
}
