export interface Project {
  id: string;
  name: string;
  wit_api_key_prefix: string;
  upstream_base_url: string;
  upstream_model: string | null;
  honeypot_persona: string;
  honeypot_enabled: boolean;
  canary_enabled: boolean;
  telegram_chat_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface CreateProjectPayload {
  name: string;
  upstream_base_url?: string;
  upstream_api_key?: string;
  upstream_model?: string;
  honeypot_persona: string;
  telegram_chat_id?: string;
}

export interface CreateProjectResponse {
  project: Project;
  wit_api_key: string;
}

export interface AttackLog {
  id: string;
  project_id: string;
  session_id: string;
  attack_type: string;
  severity: string;
  detection_source: string;
  confidence: number | null;
  user_prompt: string;
  honeypot_response: string | null;
  client_ip: string | null;
  user_agent: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface GeoInfo {
  ip?: string;
  city?: string;
  region?: string;
  country?: string;
  org?: string;
  loc?: string;
}

export interface CanaryTokenMetadata {
  status?: "downloaded" | "opened" | "api_key_used" | string;
  last_event?: string;
  downloaded_at?: string;
  opened_at?: string;
  screen?: string;
  open_ip?: string;
  open_user_agent?: string;
  open_geo?: GeoInfo;
  [key: string]: unknown;
}

export interface CanaryToken {
  id: string;
  project_id: string;
  session_id: string | null;
  token_value: string;
  token_type: string;
  description: string | null;
  is_triggered: boolean;
  triggered_count: number;
  triggered_ip: string | null;
  triggered_user_agent: string | null;
  geo_info: GeoInfo | null;
  last_triggered_at: string | null;
  metadata?: CanaryTokenMetadata | null;
  created_at: string;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface NotificationMetadata {
  ip?: string;
  geo?: GeoInfo;
  user_agent?: string;
  session_id?: string;
  token_id?: string | null;
  attack_type?: string;
  token_type?: string;
  event_kind?: string;
  screen?: string | null;
  triggered_at?: string | null;
}

export interface NotificationItem {
  id: string;
  project_id: string | null;
  severity: "WARNING" | "CRITICAL" | string;
  title: string;
  message: string;
  metadata: NotificationMetadata;
  is_read: boolean;
  created_at: string;
}

export interface NotificationsResponse {
  notifications: NotificationItem[];
  unread_count: number;
}

export interface BannedDevice {
  id: string;
  project_id: string;
  device_id: string;
  ip_address: string;
  hw_hash?: string | null;
  user_id?: string | null;
  user_agent: string | null;
  reason: string | null;
  banned_at: string;
}

export interface DeviceStatusResponse {
  banned: boolean;
  status?: string;
  mode?: string;
  device_id: string;
  ip: string;
}

export interface SessionTimelineEvent {
  id: string;
  kind: "user_probe" | "honeypot_reply" | "canary_triggered" | string;
  timestamp: string;
  title: string;
  prompt?: string | null;
  response?: string | null;
  risk_score?: number;
  attack_type?: string;
  stage?: number | null;
  token_value?: string;
  token_type?: string;
  triggered_count?: number;
  ip?: string | null;
  user_agent?: string | null;
  fingerprint?: {
    client_tool?: string;
    accept_language?: string;
    referer?: string;
  };
}

export interface SessionTimelineResponse {
  session_id: string;
  fingerprint: {
    ip: string;
    geo: GeoInfo;
    user_agent: string;
    client_tool: string;
    accept_language: string;
    referer: string;
  };
  timeline: SessionTimelineEvent[];
}

export interface PlatformUser {
  id: string;
  auth_user_id?: string | null;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string;
  is_suspended: boolean;
  created_at: string;
  last_login_at?: string;
  project_count?: number;
}

export interface SuperAdminOverviewResponse {
  stats: {
    total_users: number;
    total_projects: number;
    total_requests: number;
    total_attacks: number;
    total_banned_devices: number;
  };
  users: PlatformUser[];
  projects: (Project & { owner_email?: string | null; owner_id?: string | null })[];
}
