// Compile-time check of the hand-written API types (types.ts) against the server's API
// description (openapi.json → schema.d.ts, see README "API types"). If the server renames or
// drops a field, `npm run typecheck` fails here and names the type. Fields the server sends are
// listed in its DTO; fields the page sends must be known to the server.
import type { components } from './schema';
import type * as T from './types';

type S = components['schemas'];

/** Keys the page uses that the server's DTO does not have. Must be `never`. */
type Unknown<Page, Server> = Exclude<keyof Page, keyof Server>;
type Assert<Ok extends never> = Ok;

// What the server answers.
export type ContractChecks = [
  User: Assert<Unknown<T.User, S['UserDTO']>>,
  Operation: Assert<Unknown<T.Operation, S['OperationDTO']>>,
  Product: Assert<Unknown<T.Product, S['ProductDTO']>>,
  Firmware: Assert<Unknown<T.Firmware, S['FirmwareDTO']>>,
  BoardType: Assert<Unknown<T.BoardType, S['BoardTypeDTO']>>,
  DatePlan: Assert<Unknown<T.DatePlan, S['DatePlanDTO']>>,
  ProductionTask: Assert<Unknown<T.ProductionTask, S['ProductionTaskDTO']>>,
  Order: Assert<Unknown<T.Order, S['OrderRequestDTO']>>,
  HomeRework: Assert<Unknown<T.HomeRework, S['HomeReworkDTO']>>,
  WorkShift: Assert<Unknown<T.WorkShift, S['WorkShiftDTO']>>,
  WorkMonth: Assert<Unknown<T.WorkMonth, S['WorkMonthDTO']>>,
  BoxReport: Assert<Unknown<T.BoxReport, S['BoxReportDTO']>>,
  BoardReplacement: Assert<Unknown<T.BoardReplacement, S['BoardReplacementDTO']>>,
  FlashingWork: Assert<Unknown<T.FlashingWork, S['FlashingWorkDTO']>>,
  LoginResponse: Assert<Unknown<T.LoginResponse, S['LoginResponseDTO']>>,
  // What the page sends.
  ProductionTaskSave: Assert<Unknown<T.ProductionTaskSave, S['ProductionTaskSaveDTO']>>,
  DatePlanSave: Assert<Unknown<T.DatePlanSave, S['DatePlanSaveDTO']>>,
  UserSave: Assert<Unknown<T.UserSave, S['UserUpsertDTO']>>,
  ProductSave: Assert<Unknown<T.ProductSave, S['ProductSaveDTO']>>,
  OrderCreate: Assert<Unknown<T.OrderCreate, S['OrderRequestCreateDTO']>>,
  OrderUpdate: Assert<Unknown<T.OrderUpdate, S['OrderRequestUpdateDTO']>>,
  WorkShiftSave: Assert<Unknown<T.WorkShiftSave, S['WorkShiftUpdateDTO']>>,
];
