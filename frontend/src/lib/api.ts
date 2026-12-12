import {
  AttackLog,
  CanaryToken,
  ChatMessage,
  CreateProjectPayload,
  CreateProjectResponse,
  NotificationsResponse,
  Project,
} from "./types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://127.0.0.1:8000";

const STORAGE_KEYS_MAP = "witgate_project_keys";

export function saveProjectApiKey(projectId: string, apiKey: string): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getAllSavedProjectKeys();
    existing[projectId] = apiKey;
    window.localStorage.setItem(STORAGE_KEYS_MAP, JSON.stringify(existing));
  } catch {
    // Ignore storage errors
  }
}

export function getProjectApiKey(projectId: string): string | null {
  const all = getAllSavedProjectKeys();
  return all[projectId] || null;
}

export function getAllSavedProjectKeys(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS_MAP);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      detail = errBody.detail || errBody.error?.message || detail;
    } catch {
      // Fallback to status text
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export async function fetchProjects(): Promise<Project[]> {
  const data = await requestJson<{ projects: Project[] }>("/admin/projects");
  return data.projects;
}

export async function createProject(
  payload: CreateProjectPayload
): Promise<CreateProjectResponse> {
  return requestJson<CreateProjectResponse>("/admin/projects", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteProject(
  projectId: string
): Promise<{ status: string; project_id: string }> {
  const res = await requestJson<{ status: string; project_id: string }>(
    `/admin/projects/${encodeURIComponent(projectId)}`,
    { method: "DELETE" }
  );
  if (typeof window !== "undefined") {
    try {
      const existing = getAllSavedProjectKeys();
      delete existing[projectId];
      window.localStorage.setItem(STORAGE_KEYS_MAP, JSON.stringify(existing));
    } catch {
      // Ignore storage errors
    }
  }
  return res;
}

export async function fetchProjectLogs(
  projectId: string,
  limit = 500
): Promise<AttackLog[]> {
  const data = await requestJson<{ logs: AttackLog[] }>(
    `/admin/logs/${encodeURIComponent(projectId)}?limit=${limit}`
  );
  return data.logs;
}

export async function fetchProjectCanaries(
  projectId: string,
  limit = 500
): Promise<CanaryToken[]> {
  const data = await requestJson<{ canaries: CanaryToken[] }>(
    `/admin/canaries/${encodeURIComponent(projectId)}?limit=${limit}`
  );
  return data.canaries;
}

export async function resetSession(
  projectId: string,
  sessionId: string,
  logId?: string
): Promise<{ status: string; deleted_keys: number }> {
  const qs = logId ? `?log_id=${encodeURIComponent(logId)}` : "";
  return requestJson<{ status: string; deleted_keys: number }>(
    `/admin/sessions/${encodeURIComponent(projectId)}/${encodeURIComponent(
      sessionId
    )}${qs}`,
    { method: "DELETE" }
  );
}

export async function sendPlaygroundChat(params: {
  apiKey: string;
  sessionId: string;
  messages: ChatMessage[];
  model?: string;
}): Promise<{
  id: string;
  model: string;
  choices: Array<{ message: { role: string; content: string } }>;
}> {
  return requestJson("/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "X-Session-Id": params.sessionId,
    },
    body: JSON.stringify({
      model: params.model || "gpt-4o-mini",
      messages: params.messages,
      stream: false,
    }),
  });
}

export async function fetchNotifications(
  limit = 30
): Promise<NotificationsResponse> {
  return requestJson<NotificationsResponse>(
    `/admin/notifications?limit=${limit}`
  );
}

export async function markNotificationRead(
  notificationId: string
): Promise<void> {
  await requestJson(`/admin/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: "PATCH",
  });
}

export async function markAllNotificationsRead(): Promise<void> {
  await requestJson("/admin/notifications/read-all", {
    method: "PATCH",
  });
}
