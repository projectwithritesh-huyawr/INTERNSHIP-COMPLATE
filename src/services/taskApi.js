const ROOT_API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";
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
  try {
    payload = await res.json();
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
  const bodyData =
    typeof taskInput === "string" ? { title: taskInput } : taskInput;

  const res = await fetch(API_BASE_URL, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(bodyData),
  });
  return parseResponse(res, "Task add karne mein error aaya");
}

export async function updateTaskApi(id, updates) {
  const res = await fetch(`${API_BASE_URL}/${id}`, {
    method: "PUT",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(updates),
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