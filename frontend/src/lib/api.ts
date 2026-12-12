import {
  AttackLog,
  BannedDevice,
  CanaryToken,
  ChatMessage,
  CreateProjectPayload,
  CreateProjectResponse,
  DeviceStatusResponse,
  NotificationsResponse,
  PlatformUser,
  Project,
  SessionTimelineResponse,
  SuperAdminOverviewResponse,
} from "./types";

const STORAGE_USER_TOKEN = "witgate_user_access_token";

export function setUserAccessToken(token: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (token) {
      window.localStorage.setItem(STORAGE_USER_TOKEN, token);
    } else {
      window.localStorage.removeItem(STORAGE_USER_TOKEN);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getUserAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_USER_TOKEN);
  } catch {
    return null;
  }
}

export class AdminLockError extends Error {
  retryAfterSeconds: number;
  constructor(message: string, retryAfterSeconds: number) {
    super(message);
    this.name = "AdminLockError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const STORAGE_DEVICE_ID = "witgate_device_id";

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "wit-dev-server";
  try {
    const existing = window.localStorage.getItem(STORAGE_DEVICE_ID);
    if (existing && existing.startsWith("wit-dev-")) return existing;

    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const raw = [
      navigator.userAgent || "",
      `${window.screen?.width || 0}x${window.screen?.height || 0}`,
      tz,
      navigator.language || "en",
    ].join("|");

    let hash = 2166136261;
    for (let i = 0; i < raw.length; i += 1) {
      hash ^= raw.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const hex = (hash >>> 0).toString(16).padStart(8, "0");
    const rand = Math.random().toString(16).slice(2, 6);
    const id = `wit-dev-${hex}${rand}`;
    window.localStorage.setItem(STORAGE_DEVICE_ID, id);
    return id;
  } catch {
    return "wit-dev-fallback";
  }
}

export class DeviceBannedError extends Error {
  deviceId: string;
  ip: string;
  constructor(message: string, deviceId: string, ip: string) {
    super(message);
    this.name = "DeviceBannedError";
    this.deviceId = deviceId;
    this.ip = ip;
  }
}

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
  const userToken = getUserAccessToken();
  const hasAuthHeader =
    init?.headers &&
    ("Authorization" in init.headers || "authorization" in init.headers);
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(!hasAuthHeader && userToken
        ? { Authorization: `Bearer ${userToken}` }
        : {}),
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
  deviceId?: string;
  messages: ChatMessage[];
  model?: string;
}): Promise<{
  id: string;
  model: string;
  choices: Array<{ message: { role: string; content: string } }>;
}> {
  const res = await fetch(`${API_BASE_URL}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
      "X-Session-Id": params.sessionId,
      ...(params.deviceId ? { "X-Device-Id": params.deviceId } : {}),
    },
    body: JSON.stringify({
      model: params.model || "gpt-4o-mini",
      messages: params.messages,
      stream: false,
    }),
    cache: "no-store",
  });

  if (res.status === 403) {
    try {
      const body = await res.json();
      if (body?.error === "DEVICE_BANNED") {
        throw new DeviceBannedError(
          body.message || "Thiết bị của bạn đã bị khóa.",
          body.device_id || params.deviceId || "unknown",
          body.ip || "unknown"
        );
      }
      throw new Error(body?.detail || body?.message || "HTTP 403");
    } catch (e) {
      if (e instanceof DeviceBannedError) throw e;
    }
  }

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      detail = errBody.detail || errBody.error?.message || detail;
    } catch {
      // Fallback
    }
    throw new Error(detail);
  }
  return res.json();
}

export async function fetchDeviceStatus(
  deviceId: string
): Promise<DeviceStatusResponse> {
  return requestJson<DeviceStatusResponse>("/v1/device-status", {
    headers: {
      "X-Device-Id": deviceId,
    },
  });
}

export async function fetchBannedDevices(
  projectId?: string
): Promise<BannedDevice[]> {
  const qs = projectId ? `?project_id=${encodeURIComponent(projectId)}` : "";
  const data = await requestJson<{ banned_devices: BannedDevice[] }>(
    `/admin/banned-devices${qs}`
  );
  return data.banned_devices;
}

export async function unbanDeviceById(
  banId: string
): Promise<{ status: string; device_id: string; ip_address: string }> {
  return requestJson<{ status: string; device_id: string; ip_address: string }>(
    `/admin/banned-devices/${encodeURIComponent(banId)}`,
    { method: "DELETE" }
  );
}

export async function clearAllBannedDevices(
  projectId?: string
): Promise<{ status: string; cleared_count: number }> {
  const qs = projectId ? `?project_id=${encodeURIComponent(projectId)}` : "";
  return requestJson<{ status: string; cleared_count: number }>(
    `/admin/banned-devices/clear-all${qs}`,
    { method: "DELETE" }
  );
}

export async function testTelegramConnection(params?: {
  chatId?: string;
  projectId?: string;
}): Promise<{ status: string; message: string }> {
  return requestJson<{ status: string; message: string }>(
    "/admin/test-telegram",
    {
      method: "POST",
      body: JSON.stringify({
        chat_id: params?.chatId || undefined,
        project_id: params?.projectId || undefined,
      }),
    }
  );
}

export async function fetchSessionTimeline(
  sessionId: string,
  projectId?: string
): Promise<SessionTimelineResponse> {
  const qs = projectId ? `?project_id=${encodeURIComponent(projectId)}` : "";
  return requestJson<SessionTimelineResponse>(
    `/admin/sessions/${encodeURIComponent(sessionId)}/timeline${qs}`
  );
}

export async function syncGoogleUser(
  accessToken: string
): Promise<{ user: PlatformUser }> {
  return requestJson<{ user: PlatformUser }>("/auth/google-sync", {
    method: "POST",
    body: JSON.stringify({ access_token: accessToken }),
  });
}

export async function getAdminLockStatus(
  deviceId: string
): Promise<{ locked: boolean; retry_after_seconds: number }> {
  return requestJson<{ locked: boolean; retry_after_seconds: number }>(
    "/auth/admin/lock-status",
    { headers: { "X-Device-Id": deviceId } }
  );
}

export async function superAdminLogin(
  password: string,
  deviceId: string
): Promise<{ token: string; expires_in: number; role: string }> {
  const res = await fetch(`${API_BASE_URL}/auth/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Device-Id": deviceId,
    },
    body: JSON.stringify({ password }),
    cache: "no-store",
  });

  if (res.status === 429) {
    const body = await res.json().catch(() => ({}));
    throw new AdminLockError(
      body.message || "Thiết bị tạm khóa đăng nhập Admin 5 phút.",
      Number(body.retry_after_seconds || 300)
    );
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `HTTP ${res.status}`);
  }

  return res.json();
}

export async function fetchSuperAdminOverview(
  adminToken: string
): Promise<SuperAdminOverviewResponse> {
  return requestJson<SuperAdminOverviewResponse>("/admin/super/overview", {
    headers: { "X-Admin-Token": adminToken },
  });
}

export async function superAdminUpdateProject(
  adminToken: string,
  projectId: string,
  updates: Partial<Project>
): Promise<{ project: Project }> {
  return requestJson<{ project: Project }>(
    `/admin/super/projects/${encodeURIComponent(projectId)}`,
    {
      method: "PATCH",
      headers: { "X-Admin-Token": adminToken },
      body: JSON.stringify(updates),
    }
  );
}

export async function superAdminUpdateUser(
  adminToken: string,
  userId: string,
  updates: { is_suspended?: boolean; role?: string }
): Promise<{ user: PlatformUser }> {
  return requestJson<{ user: PlatformUser }>(
    `/admin/super/users/${encodeURIComponent(userId)}`,
    {
      method: "PATCH",
      headers: { "X-Admin-Token": adminToken },
      body: JSON.stringify(updates),
    }
  );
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
