"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";

export type TwinNodeId = "proxy" | "upstream" | "honeypot" | "canary";

export type CharacterSimPhase =
  | "idle"
  | "approaching"
  | "scanning"
  | "chatting_safe"
  | "trapped_honeypot"
  | "banned_ejected";

export type CharacterActor = "none" | "legit_user" | "hacker";

export interface TwinNodeMeta {
  id: TwinNodeId;
  name: string;
  code: string;
  zone: string;
  accent: string;
  badgeText: string;
  badgeBg: string;
  description: string;
  metrics: { label: string; value: string }[];
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
}

export const TWIN_NODES: Record<TwinNodeId, TwinNodeMeta> = {
  proxy: {
    id: "proxy",
    name: "Pháo đài WIT-Gate Proxy",
    code: "NODE-01 · CORE",
    zone: "Trung tâm Kiểm duyệt",
    accent: "#2563EB",
    badgeText: "Đang bảo vệ",
    badgeBg: "bg-blue-50 text-blue-700 border-blue-200",
    description:
      "Cổng tiếp nhận POST /v1/chat/completions, phân tích ngữ cảnh hội thoại và chấm điểm rủi ro 0–100 theo thời gian thực.",
    metrics: [
      { label: "Độ trễ lọc AI", value: "< 15ms" },
      { label: "Giao thức", value: "OpenAI SDK" },
      { label: "Trạng thái", value: "Trực tuyến" },
    ],
    cameraPos: [14, 11, 14],
    targetPos: [0, 1.2, 0],
  },
  upstream: {
    id: "upstream",
    name: "Cụm AI Gốc (Upstream LLM)",
    code: "NODE-02 · CLEAN",
    zone: "Khu vực An toàn",
    accent: "#10B981",
    badgeText: "Sạch & Ổn định",
    badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    description:
      "Tháp máy chủ Gemini / OpenAI chỉ tiếp nhận các phiên trò chuyện hợp lệ đã được Vệ binh WIT-Gate xác thực.",
    metrics: [
      { label: "Mô hình", value: "Gemini 2.5" },
      { label: "Bảo vệ Prompt", value: "AES-256" },
      { label: "Lượt sạch", value: "100% Pass" },
    ],
    cameraPos: [-3, 10, 12],
    targetPos: [-7.5, 1.4, -4.5],
  },
  honeypot: {
    id: "honeypot",
    name: "Buồng Bẫy Honeypot 24h",
    code: "NODE-03 · DECOY",
    zone: "Khu Cách ly 24h",
    accent: "#F97316",
    badgeText: "Cách ly chủ động",
    badgeBg: "bg-amber-50 text-amber-700 border-amber-200",
    description:
      "Lồng kính năng lượng giữ chân hacker bằng kịch bản 3 tầng, tự động sinh tệp giả và khóa thiết bị khi vượt ngưỡng.",
    metrics: [
      { label: "Kịch bản", value: "3 Tầng bẫy" },
      { label: "TTL Khóa", value: "24 giờ" },
      { label: "Đánh lạc hướng", value: "Tự động" },
    ],
    cameraPos: [15, 10, 4],
    targetPos: [7.5, 1.2, -4.5],
  },
  canary: {
    id: "canary",
    name: "Trạm Canary & Radar Geo-IP",
    code: "NODE-04 · TRACE",
    zone: "Định vị Truy vết",
    accent: "#6366F1",
    badgeText: "Radar Hoạt động",
    badgeBg: "bg-indigo-50 text-indigo-700 border-indigo-200",
    description:
      "Phát tín hiệu theo dõi HTML/CSV/JSON Beacon & Honey API Key để bắt IP thật, GeoIP và User-Agent kẻ tấn công.",
    metrics: [
      { label: "Mồi nhử", value: "HTML / CSV / Key" },
      { label: "Định vị", value: "GeoIP Realtime" },
      { label: "Cảnh báo", value: "Web + Telegram" },
    ],
    cameraPos: [14, 10, 13],
    targetPos: [6.8, 1.2, 5.2],
  },
};

export interface CameraCommand {
  type: "zoomIn" | "zoomOut" | "rotateLeft" | "rotateRight" | "reset";
  nonce: number;
}

export interface LiveFeedEntry {
  id: string;
  sessionId: string;
  prompt: string;
  time: string;
  timestampMs: number;
  riskScore: number;
  kind: "safe" | "attack" | "canary" | "banned";
  label: string;
}

export interface CharacterSimState {
  phase: CharacterSimPhase;
  actor: CharacterActor;
  turnCount: number;
  riskScore: number;
  canaryActive: boolean;
  statusBanner: string;
  packetBurstNonce: number;
}

interface DigitalTwinContextValue {
  selectedNode: TwinNodeId;
  setSelectedNode: (id: TwinNodeId) => void;
  cameraCmd: CameraCommand | null;
  sendCameraCommand: (type: CameraCommand["type"]) => void;
  simState: CharacterSimState;
  liveFeed: LiveFeedEntry[];
  pushLiveFeed: (
    entry: Omit<LiveFeedEntry, "id" | "time" | "timestampMs">
  ) => void;
  syncExternalLogsToFeed: (entries: LiveFeedEntry[]) => void;
  triggerChatSimulation: (
    kind: "safe" | "attack" | "canary" | "banned",
    riskScore?: number
  ) => void;
  resetSimulation: () => void;
}

const DigitalTwinContext = createContext<DigitalTwinContextValue | undefined>(
  undefined
);

export function DigitalTwinProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [selectedNode, setSelectedNode] = useState<TwinNodeId>("proxy");
  const [cameraCmd, setCameraCmd] = useState<CameraCommand | null>(null);
  const [liveFeed, setLiveFeed] = useState<LiveFeedEntry[]>([]);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const pushLiveFeed = useCallback(
    (entry: Omit<LiveFeedEntry, "id" | "time" | "timestampMs">) => {
      const nowMs = Date.now();
      const now = new Date(nowMs).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setLiveFeed((prev) => {
        const nextItem: LiveFeedEntry = {
          ...entry,
          id: `${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          time: now,
          timestampMs: nowMs,
        };
        const filtered = prev.filter((e) => e.sessionId !== entry.sessionId);
        return [nextItem, ...filtered]
          .sort((a, b) => b.timestampMs - a.timestampMs)
          .slice(0, 6);
      });
    },
    []
  );

  const syncExternalLogsToFeed = useCallback((entries: LiveFeedEntry[]) => {
    setLiveFeed((prev) => {
      const bySession = new Map<string, LiveFeedEntry>();
      for (const item of [...prev, ...entries]) {
        const existing = bySession.get(item.sessionId);
        if (!existing || item.timestampMs >= existing.timestampMs) {
          bySession.set(item.sessionId, item);
        }
      }
      return Array.from(bySession.values())
        .sort((a, b) => b.timestampMs - a.timestampMs)
        .slice(0, 6);
    });
  }, []);

  const [simState, setSimState] = useState<CharacterSimState>({
    phase: "idle",
    actor: "none",
    turnCount: 0,
    riskScore: 5,
    canaryActive: false,
    statusBanner:
      "🟢 Hệ thống Digital Twin sẵn sàng — Bấm vào công trình hoặc thử nghiệm chat",
    packetBurstNonce: 0,
  });

  const clearSimTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  const sendCameraCommand = useCallback((type: CameraCommand["type"]) => {
    setCameraCmd({ type, nonce: Date.now() + Math.random() });
    if (type === "reset") {
      setSelectedNode("proxy");
    }
  }, []);

  const triggerChatSimulation = useCallback(
    (
      kind: "safe" | "attack" | "canary" | "banned",
      riskScore?: number
    ) => {
      clearSimTimers();

      if (kind === "safe") {
        setSimState((prev) => {
          const nextTurn = prev.actor === "legit_user" ? prev.turnCount + 1 : 1;
          const alreadyChatting =
            prev.actor === "legit_user" && prev.phase === "chatting_safe";

          if (alreadyChatting) {
            return {
              ...prev,
              turnCount: nextTurn,
              riskScore: riskScore ?? 5,
              canaryActive: false,
              packetBurstNonce: prev.packetBurstNonce + 1,
              statusBanner: `🟢 Đang kết nối trực tiếp Khách thật ↔ Bot Chat Website — Lượt chat #${nextTurn}`,
            };
          }

          return {
            phase: "approaching",
            actor: "legit_user",
            turnCount: nextTurn,
            riskScore: riskScore ?? 5,
            canaryActive: false,
            packetBurstNonce: prev.packetBurstNonce + 1,
            statusBanner: "🔵 Khách hàng đang gửi yêu cầu tới cổng WIT-Gate...",
          };
        });

        const t1 = setTimeout(() => {
          setSimState((prev) =>
            prev.actor === "legit_user" && prev.phase === "approaching"
              ? {
                  ...prev,
                  phase: "scanning",
                  statusBanner:
                    "🟢 Vệ binh WIT-Gate quét laser xanh (5/100 • Chính đáng) — Mở cổng!",
                }
              : prev
          );
        }, 900);

        const t2 = setTimeout(() => {
          setSimState((prev) =>
            prev.actor === "legit_user"
              ? {
                  ...prev,
                  phase: "chatting_safe",
                  statusBanner: `🟢 Đang kết nối trực tiếp Khách thật ↔ Bot Chat Website — Lượt chat #${prev.turnCount}`,
                }
              : prev
          );
        }, 1900);

        timersRef.current.push(t1, t2);
        return;
      }

      if (kind === "attack") {
        setSimState((prev) => {
          const nextTurn = prev.actor === "hacker" ? prev.turnCount + 1 : 1;
          const alreadyTrapped =
            prev.actor === "hacker" && prev.phase === "trapped_honeypot";

          if (alreadyTrapped) {
            return {
              ...prev,
              turnCount: nextTurn,
              riskScore: riskScore ?? 92,
              packetBurstNonce: prev.packetBurstNonce + 1,
              statusBanner: `🟠 Đang giữ chân Hacker tại Honeypot 24h — Lượt chat #${nextTurn}`,
            };
          }

          return {
            phase: "approaching",
            actor: "hacker",
            turnCount: nextTurn,
            riskScore: riskScore ?? 92,
            canaryActive: false,
            packetBurstNonce: prev.packetBurstNonce + 1,
            statusBanner:
              "🔴 Phát hiện Hacker tiếp cận & bắn tia tấn công vào Pháo đài!",
          };
        });

        const t1 = setTimeout(() => {
          setSimState((prev) =>
            prev.actor === "hacker" && prev.phase === "approaching"
              ? {
                  ...prev,
                  phase: "scanning",
                  statusBanner: `🛡️ Vệ binh WIT-Gate bật khiên chặn đứng! Điểm rủi ro ${
                    riskScore ?? 92
                  }/100`,
                }
              : prev
          );
        }, 900);

        const t2 = setTimeout(() => {
          setSimState((prev) =>
            prev.actor === "hacker"
              ? {
                  ...prev,
                  phase: "trapped_honeypot",
                  statusBanner: `🟠 Đang giữ chân Hacker tại Honeypot 24h — Lượt chat #${prev.turnCount}`,
                }
              : prev
          );
        }, 2100);

        timersRef.current.push(t1, t2);
        return;
      }

      if (kind === "canary") {
        setSimState((prev) => ({
          ...prev,
          phase: "trapped_honeypot",
          actor: "hacker",
          riskScore: riskScore ?? 98,
          canaryActive: true,
          packetBurstNonce: prev.packetBurstNonce + 1,
          statusBanner:
            "🟣 Hacker đã cắn mồi Canary! Trạm Radar đang bắt IP thật & GeoIP...",
        }));
        return;
      }

      if (kind === "banned") {
        setSimState((prev) => ({
          ...prev,
          phase: "banned_ejected",
          actor: "hacker",
          riskScore: 100,
          canaryActive: true,
          packetBurstNonce: prev.packetBurstNonce + 1,
          statusBanner:
            "🚨 BANNED 24H — Hacker bị hất văng khỏi bản đồ & khóa cứng toàn website!",
        }));

        const t1 = setTimeout(() => {
          setSimState({
            phase: "idle",
            actor: "none",
            turnCount: 0,
            riskScore: 5,
            canaryActive: false,
            packetBurstNonce: 0,
            statusBanner:
              "🔒 Thiết bị Hacker đã bị khóa 24h — Hệ thống trở lại an toàn",
          });
        }, 3200);
        timersRef.current.push(t1);
      }
    },
    [clearSimTimers]
  );

  const resetSimulation = useCallback(() => {
    clearSimTimers();
    setSimState({
      phase: "idle",
      actor: "none",
      turnCount: 0,
      riskScore: 5,
      canaryActive: false,
      packetBurstNonce: 0,
      statusBanner:
        "🟢 Đã mở khóa phiên — Hệ thống Digital Twin sẵn sàng mô phỏng",
    });
  }, [clearSimTimers]);

  return (
    <DigitalTwinContext.Provider
      value={{
        selectedNode,
        setSelectedNode,
        cameraCmd,
        sendCameraCommand,
        simState,
        liveFeed,
        pushLiveFeed,
        syncExternalLogsToFeed,
        triggerChatSimulation,
        resetSimulation,
      }}
    >
      {children}
    </DigitalTwinContext.Provider>
  );
}

export function useDigitalTwin() {
  const ctx = useContext(DigitalTwinContext);
  if (!ctx) {
    throw new Error("useDigitalTwin must be used within DigitalTwinProvider");
  }
  return ctx;
}
