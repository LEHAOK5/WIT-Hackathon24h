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

export async function computeHardwareHash(): Promise<string> {
  if (typeof window === "undefined") return "";
  const w = window as unknown as {
    WIT_GATE_CONTEXT?: { hwHash?: string };
    WIT_GATE_HW_HASH?: string;
  };
  const cached = w.WIT_GATE_CONTEXT?.hwHash || w.WIT_GATE_HW_HASH;
  if (cached && cached.startsWith("hw_")) return cached;

  let webgl = "no-webgl";
  try {
    const canvas = document.createElement("canvas");
    const gl =
      (canvas.getContext("webgl") as WebGLRenderingContext | null) ||
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);
    if (gl) {
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      if (dbg) {
        const vendor = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || "";
        const renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "";
        webgl = `${String(vendor)}~${String(renderer)}`;
      } else {
        webgl = String(gl.getParameter(gl.RENDERER) || "webgl-masked");
      }
    }
  } catch {
    webgl = "no-webgl";
  }

  let tz = "UTC";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    tz = "UTC";
  }
  const scr = window.screen
    ? `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth || 24}`
    : "0x0x24";
  const dpr = window.devicePixelRatio || 1;
  const cores = navigator.hardwareConcurrency || 0;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 0;
  const plat = navigator.platform || "";
  const raw = [webgl, scr, dpr, cores, mem, tz, plat].join("|");

  try {
    if (window.crypto?.subtle && typeof TextEncoder !== "undefined") {
      const bytes = new TextEncoder().encode(raw);
      const buf = await window.crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      return `hw_${hex.slice(0, 24)}`;
    }
  } catch {
    // Fall back to deterministic non-crypto hash on plain HTTP
  }

  let h1 = 2166136261;
  let h2 = 33554467;
  let h3 = 42424242;
  for (let i = 0; i < raw.length; i += 1) {
    const c = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619);
    h2 = Math.imul(h2 ^ (c + i), 2246822519);
    h3 = Math.imul(h3 ^ (c << 1), 3266489917);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const p2 = (h2 >>> 0).toString(16).padStart(8, "0");
  const p3 = (h3 >>> 0).toString(16).padStart(8, "0");
  return `hw_${(p1 + p2 + p3).slice(0, 24)}`;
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
  hwHash?: string;
  userId?: string;
  messages: ChatMessage[];
  model?: string;
}): Promise<{
  id: string;
  model: string;
  choices: Array<{ message: { role: string; content: string } }>;
}> {
  const ctx =
    typeof window !== "undefined"
      ? (
          window as unknown as {
            WIT_GATE_CONTEXT?: { deviceId?: string; hwHash?: string; userId?: string };
          }
        ).WIT_GATE_CONTEXT
      : undefined;
  const effectiveDeviceId = params.deviceId || ctx?.deviceId || getOrCreateDeviceId();
  const effectiveHwHash = params.hwHash || ctx?.hwHash || (await computeHardwareHash());
  const effectiveUserId = params.userId || ctx?.userId || "";

  const res = await fetch(`${API_BASE_URL}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${params.apiKey}`,
      "X-Session-Id": params.sessionId,
      ...(effectiveDeviceId
        ? { "X-Device-Id": effectiveDeviceId, "X-WIT-Device-ID": effectiveDeviceId }
        : {}),
      ...(effectiveHwHash ? { "X-WIT-Hardware-Hash": effectiveHwHash } : {}),
      ...(effectiveUserId ? { "X-WIT-User-ID": effectiveUserId } : {}),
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
  deviceId: string,
  options?: { hwHash?: string; userId?: string; apiKey?: string }
): Promise<DeviceStatusResponse> {
  const hwHash = options?.hwHash || (await computeHardwareHash());
  return requestJson<DeviceStatusResponse>("/v1/device-status", {
    headers: {
      "X-Device-Id": deviceId,
      "X-WIT-Device-ID": deviceId,
      ...(hwHash ? { "X-WIT-Hardware-Hash": hwHash } : {}),
      ...(options?.userId ? { "X-WIT-User-ID": options.userId } : {}),
      ...(options?.apiKey ? { "X-WIT-Key": options.apiKey } : {}),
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
