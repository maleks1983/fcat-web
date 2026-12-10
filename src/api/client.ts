// One place that talks HTTP to the backend: adds the token, turns error responses into
// ApiError with a readable message, and signs the user out when the token is no longer valid.

const TOKEN_KEY = 'fcat.token';

let unauthorizedHandler: (() => void) | null = null;

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/** Called once by the auth provider: what to do when the server answers 401. */
export function onUnauthorized(handler: () => void): void {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Некоректні дані',
  401: 'Потрібно увійти',
  403: 'Недостатньо прав',
  404: 'Не знайдено',
  409: 'Дію зараз не можна виконати',
  500: 'Помилка сервера',
};

/** The backend's English refusals, as the user should read them. */
const SERVER_MESSAGES: Record<string, string> = {
  'User must open a shift before receiving a task': 'Спочатку відкрийте зміну: без неї завдання взяти не можна',
  'User already has an active task': 'У вас уже є завдання в роботі: спершу завершіть його',
  'Task has already been taken by another user': 'Це завдання вже взяв інший працівник',
  'Task is already completed': 'Це завдання вже виконане',
  'Tasks cannot be started after 23:00': 'Після 23:00 завдання брати не можна',
  'Task belongs to another user': 'Це завдання іншого працівника',
  'Task cannot be split by this user': 'Розділити це завдання може лише той, хто його взяв',
  'User role does not permit this operation': 'Ця операція не для вашої ролі',
  'Some parts are already in work': 'Частину коробок уже взяли в роботу',
  'Actual quantity cannot be negative': 'Кількість не може бути від’ємною',
  'Planned quantity exceeds rework batch quantity': 'Кількість більша, ніж у посилці',
  'Split quantity must be smaller than task quantity': 'Кількість для поділу має бути меншою за кількість у завданні',
  'Split data is required': 'Вкажіть, як поділити завдання',
  'Choose at least one operation': 'Виберіть хоча б одну операцію',
  'Order has no product': 'У замовлення не вибрано продукт',
  'Order request is not awaiting rework': 'Посилка не чекає переробки',
  'Part size must be positive': 'Розмір частини має бути більшим за 0',
  'Quantity must be positive': 'Кількість має бути більшою за 0',
  'Start date and product are required': 'Вкажіть дату початку й продукт',
  'Unknown client': 'Невідомий клієнт',
  'Unknown operation': 'Невідома операція',
  'Unknown order': 'Невідоме замовлення',
  'Unknown product': 'Невідомий продукт',
  'User is deactivated': 'Користувача деактивовано',
  'User does not exist': 'Користувача не знайдено',
  'User not found': 'Користувача не знайдено',
  'Board not found': 'Плату не знайдено',
  'Invalid period': 'Неправильний період',
  'Only a month that is over can be closed': 'Закрити можна лише місяць, що вже минув',
  'Another user must be selected': 'Виберіть іншого працівника',
  'Task is reserved by another user': 'Цю коробку зарезервував інший працівник',
  'Nothing left to reserve': 'Вільних плат у цьому завданні вже немає',
  'Unknown production task': 'Невідоме завдання',
  'Not all steps are done': 'Відмітьте всі кроки, перш ніж завершити',
  'A step must belong to a chosen operation group': 'Крок має належати вибраній групі операцій',
  'A step cannot be a group itself': 'Крок не може бути групою',
  'A group cannot be a step of another group': 'Група не може бути кроком іншої групи',
  'Unknown operation group': 'Невідома група операцій',
  'The quantity can only grow once the task is started': 'Кількість запущеного завдання можна лише збільшити',
  'The quantity of a parcel task follows the parcel': 'Кількість завдання переробки береться з посилки',
};

/** Spring's bare status phrases ("Conflict", "Bad Request"…) say nothing to the user. */
const STATUS_PHRASES = new Set(['Bad Request', 'Unauthorized', 'Forbidden', 'Not Found', 'Conflict', 'Internal Server Error', 'Unprocessable Entity']);

function readable(message: string): string {
  const text = message.trim();
  if (!text || STATUS_PHRASES.has(text)) return '';
  const left = /^Only (\d+) left to reserve$/.exec(text);
  if (left) return `Вільно лише ${left[1]} шт`;
  return SERVER_MESSAGES[text] ?? text;
}

async function errorFrom(response: Response): Promise<ApiError> {
  let message = '';
  try {
    const text = await response.text();
    if (text) {
      try {
        const json = JSON.parse(text);
        message = json.message || json.error || json.detail || '';
      } catch {
        message = text.length < 300 ? text : '';
      }
    }
  } catch {
    /* body unreadable: fall back to the status text */
  }
  return new ApiError(
    response.status,
    readable(message) || STATUS_MESSAGES[response.status] || `Помилка ${response.status}`,
  );
}

type Query = Record<string, string | number | boolean | null | undefined | (string | number)[]>;

function withQuery(path: string, query?: Query): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value)) value.forEach((item) => params.append(key, String(item)));
    else params.append(key, String(value));
  }
  const text = params.toString();
  return text ? `${path}?${text}` : path;
}

export async function rawRequest(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(path, { ...init, headers });
  if (response.status === 401 && path !== '/api/auth/login' && token) {
    unauthorizedHandler?.();
  }
  return response;
}

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const init: RequestInit = { method };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers = { 'Content-Type': 'application/json' };
  }

  const response = await rawRequest(withQuery(path, query), init);
  if (!response.ok) throw await errorFrom(response);
  if (response.status === 204) return undefined as T;

  const text = await response.text();
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as T;
  }
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, undefined, query),
  post: <T>(path: string, body?: unknown, query?: Query) => request<T>('POST', path, body, query),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  delete: <T = void>(path: string) => request<T>('DELETE', path),
};

/** Downloads a protected file (the token goes in the header, so a plain link would not work). */
export async function downloadFile(path: string, fallbackName: string): Promise<void> {
  const response = await rawRequest(path);
  if (!response.ok) throw await errorFrom(response);

  const disposition = response.headers.get('Content-Disposition') || '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const name = match ? decodeURIComponent(match[1]) : fallbackName;

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
