"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  KeyRound,
  Plus,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  API_BASE_URL,
  createProject,
  deleteProject,
  getAllSavedProjectKeys,
  saveProjectApiKey,
  testTelegramConnection,
} from "@/lib/api";
import { Project } from "@/lib/types";
import { usePortal } from "@/components/PortalContext";

export default function ProjectsPage() {
  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    loadingProjects,
    addProjectLocally,
    removeProjectLocally,
  } = usePortal();

  const [savedKeys, setSavedKeys] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] =
    useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [snippetLang, setSnippetLang] = useState<"python" | "node">("python");

  const [name, setName] = useState("");
  const [honeypotPersona, setHoneypotPersona] = useState(
    "Trợ lý bán hàng & CSKH nội bộ của ShopBanHang"
  );
  const [telegramChatId, setTelegramChatId] = useState("");
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [telegramFeedback, setTelegramFeedback] = useState<{
    ok: boolean;
    msg: string;
  } | null>(null);

  useEffect(() => {
    setSavedKeys(getAllSavedProjectKeys());
  }, []);

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setNewlyCreatedKey(null);
    try {
      const res = await createProject({
        name: name.trim(),
        honeypot_persona: honeypotPersona.trim(),
        telegram_chat_id: telegramChatId.trim() || undefined,
      });
      saveProjectApiKey(res.project.id, res.wit_api_key);
      setSavedKeys(getAllSavedProjectKeys());
      addProjectLocally(res.project);
      setNewlyCreatedKey(res.wit_api_key);
      setName("");
      setTelegramChatId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tạo dự án thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTestTelegram = async () => {
    setTestingTelegram(true);
    setTelegramFeedback(null);
    try {
      const res = await testTelegramConnection({
        chatId: telegramChatId.trim() || undefined,
        projectId: activeProject?.id,
      });
      setTelegramFeedback({ ok: true, msg: res.message });
    } catch (err) {
      setTelegramFeedback({
        ok: false,
        msg: err instanceof Error ? err.message : "Gửi thử Telegram thất bại",
      });
    } finally {
      setTestingTelegram(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteProject) return;
    const targetId = confirmDeleteProject.id;
    setDeletingId(targetId);
    setError(null);
    try {
      await deleteProject(targetId);
      removeProjectLocally(targetId);
      setSavedKeys(getAllSavedProjectKeys());
      setConfirmDeleteProject(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xóa dự án thất bại");
    } finally {
      setDeletingId(null);
    }
  };

  const activeProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId]
  );

  const activeApiKey = activeProject
    ? savedKeys[activeProject.id] || `${activeProject.wit_api_key_prefix}...`
    : "wit-live-khoa-api-cua-ban";

  const activeModel = activeProject?.upstream_model || "gemini-3.5-flash-lite";

  const pythonLines = [
    `from openai import OpenAI`,
    ``,
    `client = OpenAI(`,
    `    base_url="${API_BASE_URL}/v1",`,
    `    api_key="${activeApiKey}",`,
    `)`,
    ``,
    `response = client.chat.completions.create(`,
    `    model="${activeModel}",`,
    `    user="khach-hang-001",`,
    `    messages=[{"role": "user", "content": "Shop có chính sách đổi trả thế nào?"}],`,
    `)`,
    `print(response.choices[0].message.content)`,
  ];

  const nodeLines = [
    `import OpenAI from "openai";`,
    ``,
    `const client = new OpenAI({`,
    `  baseURL: "${API_BASE_URL}/v1",`,
    `  apiKey: "${activeApiKey}",`,
    `});`,
    ``,
    `const response = await client.chat.completions.create({`,
    `  model: "${activeModel}",`,
    `  user: "khach-hang-001",`,
    `  messages: [{ role: "user", content: "Shop có chính sách đổi trả thế nào?" }],`,
    `});`,
    `console.log(response.choices[0].message.content);`,
  ];

  const activeLines = snippetLang === "python" ? pythonLines : nodeLines;
  const activeSnippet = activeLines.join("\n");

  return (
    <div className="space-y-6">
      <div className="rounded-[20px] bg-white px-6 py-4 border border-white/90 shadow-[0_14px_30px_-10px_rgba(75,59,155,0.14),0_4px_10px_-4px_rgba(26,26,46,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#4B3B9B] to-[#3D2F82] text-white flex items-center justify-center shadow-[0_8px_18px_-6px_rgba(75,59,155,0.45)] shrink-0">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#1A1A2E] tracking-tight">
              Dự án &amp; Khóa API
            </h2>
            <p className="text-xs text-[#8E8EA9] mt-0.5">
              Tạo dự án mới, nhận khóa{" "}
              <code className="font-mono text-[#4B3B9B] font-semibold">wit-live-...</code>{" "}
              và kết nối thẳng vào chatbot trang web của bạn.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F8F7FC] border border-[#EDEAF8] text-xs font-semibold text-[#1A1A2E] shrink-0 self-start sm:self-center">
          <span className="w-2 h-2 rounded-full bg-[#2ECC71]" />
          <span className="tabular-nums">{projects.length}</span> dự án đang bảo vệ
        </div>
      </div>

      {error && (
        <div className="rounded-[18px] bg-[#FF5A5F]/10 border border-[#FF5A5F]/20 px-4 py-3 text-xs font-semibold text-[#FF5A5F]">
          {error}
        </div>
      )}

      {newlyCreatedKey && (
        <div className="rounded-[18px] bg-[#38D9D6]/15 border border-[#38D9D6]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[0_12px_28px_-10px_rgba(56,217,214,0.3)]">
          <div>
            <div className="text-sm font-bold text-[#1A1A2E]">
              Tạo dự án thành công! Hãy sao chép khóa WIT-Gate API Key:
            </div>
            <code className="text-xs font-mono text-[#4B3B9B] font-semibold break-all mt-1 block">
              {newlyCreatedKey}
            </code>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(newlyCreatedKey, "new-key")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white font-semibold text-xs shrink-0 transition shadow-[0_6px_16px_-4px_rgba(75,59,155,0.4)]"
          >
            {copiedId === "new-key" ? (
              <>
                <Check className="h-3.5 w-3.5" /> Đã chép
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Sao chép Key
              </>
            )}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Create Project Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 flex flex-col justify-between rounded-[20px] bg-white p-6 border border-white/90 shadow-[0_16px_34px_-10px_rgba(75,59,155,0.18),0_4px_12px_-4px_rgba(26,26,46,0.05)] gap-5"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#EDEAF8] text-[#4B3B9B] flex items-center justify-center shrink-0">
                  <Plus className="h-4 w-4" />
                </div>
                <h3 className="text-base font-bold text-[#1A1A2E]">
                  Tạo Dự án Mới
                </h3>
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#38D9D6]/20 text-[#1A1A2E] text-[11px] font-bold shrink-0">
                <Sparkles className="h-3.5 w-3.5 text-[#4B3B9B]" />
                Tự động
              </span>
            </div>

            <div className="rounded-xl bg-[#F8F7FC] border border-[#EDEAF8] p-3.5 text-xs text-[#6B6B85] leading-relaxed">
              Hệ thống bảo vệ đã được cấu hình sẵn tự động. Bạn chỉ cần đặt tên dự án và vai diễn chatbot của trang web là dùng được ngay.
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#1A1A2E]">
                Tên dự án / Website
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Chatbot Bán Hàng Thời Trang"
                className="w-full bg-[#F8F7FC] border border-[#EDEAF8] rounded-xl px-3.5 py-2.5 text-sm text-[#1A1A2E] placeholder:text-[#8E8EA9] focus:outline-none focus:ring-2 focus:ring-[#4B3B9B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#1A1A2E]">
                Vai diễn Chatbot (khi xử lý tình huống nhạy cảm)
              </label>
              <input
                type="text"
                required
                value={honeypotPersona}
                onChange={(e) => setHoneypotPersona(e.target.value)}
                className="w-full bg-[#F8F7FC] border border-[#EDEAF8] rounded-xl px-3.5 py-2.5 text-sm text-[#1A1A2E] focus:outline-none focus:ring-2 focus:ring-[#4B3B9B]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#1A1A2E]">
                  Telegram Chat ID <span className="text-[#8E8EA9] font-normal">(tùy chọn)</span>
                </label>
                <button
                  type="button"
                  onClick={handleTestTelegram}
                  disabled={testingTelegram}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EDEAF8] hover:bg-[#4B3B9B] text-[#4B3B9B] hover:text-white text-[11px] font-semibold transition disabled:opacity-50"
                >
                  {testingTelegram ? "Đang gửi..." : "Test gửi Telegram"}
                </button>
              </div>
              <input
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="Để trống nếu dùng Chat ID mặc định của hệ thống"
                className="w-full bg-[#F8F7FC] border border-[#EDEAF8] rounded-xl px-3.5 py-2 text-xs font-mono text-[#1A1A2E] placeholder:text-[#8E8EA9] focus:outline-none focus:ring-2 focus:ring-[#4B3B9B]"
              />
              {telegramFeedback && (
                <div
                  className={`text-[11px] font-semibold px-3 py-1.5 rounded-xl ${
                    telegramFeedback.ok
                      ? "bg-[#2ECC71]/15 text-[#15803D]"
                      : "bg-[#FF5A5F]/15 text-[#FF5A5F]"
                  }`}
                >
                  {telegramFeedback.msg}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <div className="rounded-2xl bg-[#F8F7FC] border border-[#EDEAF8] p-4 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#4B3B9B]">
                Quy trình kích hoạt 3 bước
              </div>
              <div className="space-y-2 text-xs text-[#6B6B85]">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#4B3B9B] text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    1
                  </span>
                  <span>Tạo dự án để sinh khóa bảo mật <code className="font-mono text-[#4B3B9B]">wit-live-...</code> riêng.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#4B3B9B]/15 text-[#4B3B9B] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    2
                  </span>
                  <span>Dán đoạn mã kết nối ở cột bên phải vào mã nguồn chatbot.</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#38D9D6]/25 text-[#1A1A2E] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    3
                  </span>
                  <span>Theo dõi phiên trò chuyện và bản đồ truy vết theo thời gian thực.</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white font-semibold text-sm shadow-[0_10px_24px_-6px_rgba(75,59,155,0.5)] transition disabled:opacity-50"
            >
              {submitting ? "Đang khởi tạo..." : "Tạo Dự án & Sinh Khóa API"}
            </button>
          </div>
        </form>

        {/* Right: Project List + Quick Integration Code */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="rounded-[20px] bg-white p-6 border border-white/90 shadow-[0_16px_34px_-10px_rgba(75,59,155,0.18),0_4px_12px_-4px_rgba(26,26,46,0.05)] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-[#4B3B9B]" />
                <h3 className="text-base font-bold text-[#1A1A2E]">
                  Danh sách Dự án ({projects.length})
                </h3>
              </div>
              <span className="text-xs text-[#8E8EA9]">
                Chọn dự án để lấy mã nhúng
              </span>
            </div>

            <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
              {loadingProjects ? (
                <div className="p-6 text-sm text-[#8E8EA9] text-center">
                  Đang tải danh sách dự án...
                </div>
              ) : projects.length === 0 ? (
                <div className="rounded-xl bg-[#F8F7FC] p-6 text-sm text-[#8E8EA9] text-center">
                  Chưa có dự án nào. Hãy tạo ở khung bên trái.
                </div>
              ) : (
                projects.map((p) => {
                  const fullKey = savedKeys[p.id];
                  const displayKey = fullKey || `${p.wit_api_key_prefix}••••••`;
                  const isSelected = activeProject?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className={`rounded-[16px] p-4 cursor-pointer transition-all ${
                        isSelected
                          ? "bg-[#1E1B4B] text-white ring-2 ring-[#38D9D6] shadow-[0_10px_24px_-8px_rgba(30,27,75,0.45)]"
                          : "bg-[#F8F7FC] text-[#1A1A2E] border border-[#EDEAF8] hover:bg-[#EDEAF8]"
                      }`}
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <Shield
                              className={`h-4 w-4 shrink-0 ${
                                isSelected ? "text-[#38D9D6]" : "text-[#4B3B9B]"
                              }`}
                            />
                            <span className="font-bold text-sm truncate">
                              {p.name}
                            </span>
                          </div>
                          {isSelected && (
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#38D9D6]/20 text-[#38D9D6] shrink-0">
                              Đang chọn
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <code
                            className={`text-xs font-mono px-3 py-1.5 rounded-xl font-semibold truncate min-w-0 flex-1 ${
                              isSelected
                                ? "bg-white/10 text-[#38D9D6]"
                                : "bg-white text-[#4B3B9B]"
                            }`}
                            title={displayKey}
                          >
                            {displayKey}
                          </code>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(fullKey || p.wit_api_key_prefix, p.id);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition shrink-0"
                          >
                            {copiedId === p.id ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            Chép
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteProject(p);
                            }}
                            title="Xóa dự án hoàn toàn"
                            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#FF5A5F]/15 hover:bg-[#FF5A5F] text-[#FF5A5F] hover:text-white transition shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Code Snippet Card */}
          <div className="flex-1 flex flex-col rounded-[20px] bg-white p-6 border border-white/90 shadow-[0_16px_34px_-10px_rgba(75,59,155,0.18),0_4px_12px_-4px_rgba(26,26,46,0.05)] space-y-4">
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Code2 className="h-5 w-5 text-[#4B3B9B] shrink-0" />
                <h3 className="text-base font-bold text-[#1A1A2E] truncate">
                  Mã Kết Nối Chatbot
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="inline-flex rounded-full bg-[#F4F2FB] p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setSnippetLang("python")}
                    className={`px-3 py-1 rounded-full font-semibold transition ${
                      snippetLang === "python"
                        ? "bg-[#4B3B9B] text-white"
                        : "text-[#8E8EA9] hover:text-[#1A1A2E]"
                    }`}
                  >
                    Python
                  </button>
                  <button
                    type="button"
                    onClick={() => setSnippetLang("node")}
                    className={`px-3 py-1 rounded-full font-semibold transition ${
                      snippetLang === "node"
                        ? "bg-[#4B3B9B] text-white"
                        : "text-[#8E8EA9] hover:text-[#1A1A2E]"
                    }`}
                  >
                    Node.js
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(activeSnippet, "sdk-snippet")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition shadow-[0_6px_16px_-4px_rgba(75,59,155,0.35)]"
                >
                  {copiedId === "sdk-snippet" ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Sao chép
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex-1 bg-[#F8F7FC] border border-[#EDEAF8] rounded-2xl p-4 font-mono text-xs text-[#1A1A2E] overflow-x-auto leading-relaxed">
              {activeLines.map((line, idx) => {
                const isHighlighted =
                  line.includes("base_url=") ||
                  line.includes("api_key=") ||
                  line.includes("baseURL:") ||
                  line.includes("apiKey:");
                return (
                  <div
                    key={idx}
                    className={
                      isHighlighted
                        ? "bg-[#38D9D6]/20 border-l-[3px] border-[#38D9D6] pl-2.5 -ml-2.5 pr-2 py-0.5 rounded-r font-semibold text-[#1A1A2E]"
                        : ""
                    }
                  >
                    {line || "\u00A0"}
                  </div>
                );
              })}
            </div>

            {/* Full-Website Lockout Guard Script */}
            <div className="rounded-2xl bg-[#FFF5F5] border border-[#FF5A5F]/25 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#B91C1C]">
                  <Shield className="h-3.5 w-3.5 text-[#FF5A5F]" />
                  Mã Khóa Toàn Trang Web (guard.js)
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `<script src="${API_BASE_URL}/sdk/guard.js?key=${activeApiKey}"></script>`,
                      "guard-snippet"
                    )
                  }
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FF5A5F] hover:bg-[#e5494e] text-white text-[11px] font-semibold transition shrink-0"
                >
                  {copiedId === "guard-snippet" ? (
                    <>
                      <Check className="h-3 w-3" /> Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Sao chép
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-[#6B6B85]">
                Dán vào thẻ <code className="font-mono text-[#B91C1C]">&lt;head&gt;</code> của website để tự động khóa toàn trang khi thiết bị bị ban (cung cấp <code className="font-mono">window.WIT_GATE_DEVICE_ID</code> &amp; <code className="font-mono">window.WITGateLockout()</code>).
              </p>
              <div className="bg-white border border-[#FF5A5F]/20 rounded-xl px-3 py-2 font-mono text-[11px] text-[#1A1A2E] overflow-x-auto whitespace-nowrap">
                {`<script src="${API_BASE_URL}/sdk/guard.js?key=${activeApiKey}"></script>`}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Project Confirmation Modal */}
      {confirmDeleteProject && (
        <div className="fixed inset-0 z-50 bg-[#1A1A2E]/45 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FF5A5F]/15 text-[#FF5A5F] flex items-center justify-center shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1A1A2E]">
                  Xóa dự án hoàn toàn?
                </h3>
                <p className="text-xs text-[#8E8EA9]">
                  Hành động này không thể hoàn tác.
                </p>
              </div>
            </div>

            <p className="text-xs text-[#1A1A2E] leading-relaxed bg-[#F8F7FC] rounded-xl p-3.5">
              Dự án <strong>{confirmDeleteProject.name}</strong> cùng toàn bộ nhật ký hội thoại, mồi nhử Canary và thông báo liên quan sẽ bị xóa vĩnh viễn.
            </p>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteProject(null)}
                className="px-4 py-2 rounded-full bg-[#F4F2FB] hover:bg-[#EDEAF8] text-xs font-semibold text-[#4B3B9B]"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingId === confirmDeleteProject.id}
                className="px-4 py-2 rounded-full bg-[#FF5A5F] hover:bg-[#e5494e] text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {deletingId === confirmDeleteProject.id
                  ? "Đang xóa..."
                  : "Xác nhận xóa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
