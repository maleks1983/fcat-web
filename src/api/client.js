// One place that talks HTTP to the backend: adds the token, turns error responses into
// ApiError with a readable message, and signs the user out when the token is no longer valid.
const TOKEN_KEY = 'fcat.token';
let unauthorizedHandler = null;
export function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}
export function setToken(token) {
    if (token)
        localStorage.setItem(TOKEN_KEY, token);
    else
        localStorage.removeItem(TOKEN_KEY);
}
/** Called once by the auth provider: what to do when the server answers 401. */
export function onUnauthorized(handler) {
    unauthorizedHandler = handler;
}
export class ApiError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
const STATUS_MESSAGES = {
    400: 'Некоректні дані',
    401: 'Потрібно увійти',
    403: 'Недостатньо прав',
    404: 'Не знайдено',
    409: 'Конфлікт: такий запис уже існує',
    500: 'Помилка сервера',
};
async function errorFrom(response) {
    let message = '';
    try {
        const text = await response.text();
        if (text) {
            try {
                const json = JSON.parse(text);
                message = json.message || json.error || json.detail || '';
            }
            catch {
                message = text.length < 300 ? text : '';
            }
        }
    }
    catch {
        /* body unreadable: fall back to the status text */
    }
    return new ApiError(response.status, message || STATUS_MESSAGES[response.status] || `Помилка ${response.status}`);
}
function withQuery(path, query) {
    if (!query)
        return path;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
        if (value === null || value === undefined || value === '')
            continue;
        if (Array.isArray(value))
            value.forEach((item) => params.append(key, String(item)));
        else
            params.append(key, String(value));
    }
    const text = params.toString();
    return text ? `${path}?${text}` : path;
}
export async function rawRequest(path, init = {}) {
    const headers = new Headers(init.headers);
    const token = getToken();
    if (token)
        headers.set('Authorization', `Bearer ${token}`);
    const response = await fetch(path, { ...init, headers });
    if (response.status === 401 && path !== '/api/auth/login' && token) {
        unauthorizedHandler?.();
    }
    return response;
}
async function request(method, path, body, query) {
    const init = { method };
    if (body instanceof FormData) {
        init.body = body;
    }
    else if (body !== undefined) {
        init.body = JSON.stringify(body);
        init.headers = { 'Content-Type': 'application/json' };
    }
    const response = await rawRequest(withQuery(path, query), init);
    if (!response.ok)
        throw await errorFrom(response);
    if (response.status === 204)
        return undefined;
    const text = await response.text();
    if (!text)
        return undefined;
    try {
        return JSON.parse(text);
    }
    catch {
        return text;
    }
}
export const api = {
    get: (path, query) => request('GET', path, undefined, query),
    post: (path, body, query) => request('POST', path, body, query),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: (path) => request('DELETE', path),
};
/** Downloads a protected file (the token goes in the header, so a plain link would not work). */
export async function downloadFile(path, fallbackName) {
    const response = await rawRequest(path);
    if (!response.ok)
        throw await errorFrom(response);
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
