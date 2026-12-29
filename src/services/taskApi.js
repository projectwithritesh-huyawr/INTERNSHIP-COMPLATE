const DEFAULT_API_URL = "https://task24-mern-api.onrender.com";

function normalizeBaseUrl(rawUrl) {
  const value = String(rawUrl || "").trim();
  if (!value) return DEFAULT_API_URL;

  // Markdown link ya broken '](https://...)' aaye toh last valid http(s) URL lo
  const allUrls = value.match(/https?:\/\/[^\s)\]]+/gi);
  const candidate = allUrls ? allUrls[allUrls.length - 1] : value;

  const cleaned = candidate
    .replace(/^["'[\s(]+|["'\])\s/]+$/g, "")
    .replace(/\/api\/?$/i, "");

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return DEFAULT_API_URL;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, "").replace(/\/api$/i, "");
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return DEFAULT_API_URL;
  }
}

const ROOT_API_URL = normalizeBaseUrl(import.meta.env.VITE_API_URL);
const API_BASE_URL = `${ROOT_API_URL}/api/tasks`;
const AUTH_BASE_URL = `${ROOT_API_URL}/api/auth`;
const TOKEN_KEY = "task20_jwt_token";

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function getAuthHeaders(extra = {}) {
  const token = getAuthToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseResponse(res, fallbackMessage) {
  let payload = null;
  const contentType = res.headers.get("content-type") || "";

  try {
    if (contentType.includes("application/json")) {
      payload = await res.json();
    } else {
      const text = await res.text();
      payload = text ? { message: text } : null;
    }
  } catch {
    payload = null;
  }

  if (res.status === 401) {
    clearAuthToken();
    throw new Error(
      payload?.message || "401 Unauthorized: Please login again with a valid JWT token"
    );
  }

  if (!res.ok) {
    const message =
      payload?.message || fallbackMessage || `Request failed (${res.status})`;
    throw new Error(message);
  }

  return payload;
}

export async function registerUserApi({ name, email, password }) {
  const res = await fetch(`${AUTH_BASE_URL}/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  const data = await parseResponse(res, "Register karne mein error aaya");
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function loginUserApi({ email, password }) {
  const res = await fetch(`${AUTH_BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await parseResponse(res, "Login karne mein error aaya");
  if (data?.token) {
    setAuthToken(data.token);
  }
  return data;
}

export async function fetchTasks() {
  const res = await fetch(API_BASE_URL, {
    headers: getAuthHeaders(),
  });
  return parseResponse(res, "Tasks load karne mein error aaya");
}

export async function createTaskApi(taskInput) {
  const isFormData = typeof FormData !== "undefined" && taskInput instanceof FormData;
  const bodyData = isFormData
    ? taskInput
    : JSON.stringify(typeof taskInput === "string" ? { title: taskInput } : taskInput);

  const res = await fetch(API_BASE_URL, {
    method: "POST",
    headers: getAuthHeaders(isFormData ? {} : { "Content-Type": "application/json" }),
    body: bodyData,
  });
  return parseResponse(res, "Task add karne mein error aaya");
}

export async function updateTaskApi(id, updates) {
  const isFormData = typeof FormData !== "undefined" && updates instanceof FormData;

  const res = await fetch(`${API_BASE_URL}/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(isFormData ? {} : { "Content-Type": "application/json" }),
    body: isFormData ? updates : JSON.stringify(updates),
  });
  return parseResponse(res, "Task update karne mein error aaya");
}

export async function deleteTaskApi(id) {
  const res = await fetch(`${API_BASE_URL}/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return parseResponse(res, "Task delete karne mein error aaya");
}