const BASE_URL = "http://localhost:8000";

function getHeaders() {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function handleResponse(res) {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.detail || "Something went wrong");
  }
  return data;
}

// Auth
export async function signup(email, password) {
  const res = await fetch(`${BASE_URL}/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse(res);
}

export async function login(email, password) {
  const res = await fetch(`${BASE_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return handleResponse(res);
}

export async function requestPasswordReset(email) {
  const res = await fetch(`${BASE_URL}/forgot-password/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return handleResponse(res);
}

export async function confirmPasswordReset(token, new_password) {
  const res = await fetch(`${BASE_URL}/forgot-password/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, new_password }),
  });
  return handleResponse(res);
}

export async function getMe() {
  const res = await fetch(`${BASE_URL}/me`, {
    headers: getHeaders(),
  });
  return handleResponse(res);
}

// Todos
export async function fetchTodos() {
  const res = await fetch(`${BASE_URL}/todos`, {
    headers: getHeaders(),
  });
  return handleResponse(res);
}

export async function createTodo(title, priority = "Medium", tags = []) {
  const res = await fetch(`${BASE_URL}/todos`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ title, priority, tags }),
  });
  return handleResponse(res);
}

export async function updateTodo(id, title, completed, priority, tags = []) {
  const res = await fetch(`${BASE_URL}/todos/${id}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify({ title, completed, priority, tags }),
  });
  return handleResponse(res);
}

export async function createSubtask(todoId, title) {
  const res = await fetch(`${BASE_URL}/todos/${todoId}/subtasks`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ title }),
  });
  return handleResponse(res);
}

export async function toggleSubtask(subtaskId) {
  const res = await fetch(`${BASE_URL}/subtasks/${subtaskId}/toggle`, {
    method: "PUT",
    headers: getHeaders(),
  });
  return handleResponse(res);
}

export async function updateSubtask(subtaskId, title, completed) {
  const res = await fetch(`${BASE_URL}/subtasks/${subtaskId}`, {
    method: "PUT",
    headers: getHeaders(),
    body: JSON.stringify({ title, completed }),
  });
  return handleResponse(res);
}

export async function deleteSubtask(subtaskId) {
  const res = await fetch(`${BASE_URL}/subtasks/${subtaskId}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  return handleResponse(res);
}

export async function deleteTodo(id) {
  const res = await fetch(`${BASE_URL}/todos/${id}`, {
    method: "DELETE",
    headers: getHeaders(),
  });
  return handleResponse(res);
}

export async function fetchTags() {
  const res = await fetch(`${BASE_URL}/tags`, {
    headers: getHeaders(),
  });
  return handleResponse(res);
}
