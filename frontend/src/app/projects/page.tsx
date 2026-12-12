"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  KeyRound,
  Plus,
  Server,
  Shield,
  Sparkles,
} from "lucide-react";
import {
  API_BASE_URL,
  createProject,
  getAllSavedProjectKeys,
  saveProjectApiKey,
} from "@/lib/api";
import { usePortal } from "@/components/PortalContext";

export default function ProjectsPage() {
  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    loadingProjects,
    addProjectLocally,
  } = usePortal();

  const [savedKeys, setSavedKeys] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [snippetLang, setSnippetLang] = useState<"python" | "node">("python");
  const [preset, setPreset] = useState<"gemini" | "openai">("gemini");

  // 5 Form fields
  const [name, setName] = useState("");
  const [upstreamBaseUrl, setUpstreamBaseUrl] = useState(
    "https://generativelanguage.googleapis.com/v1beta/openai"
  );
  const [upstreamModel, setUpstreamModel] = useState("gemini-3.5-flash-lite");
  const [upstreamApiKey, setUpstreamApiKey] = useState("");
  const [honeypotPersona, setHoneypotPersona] = useState(
    "Trợ lý bán hàng & CSKH nội bộ của ShopBanHang"
  );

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

  const applyPreset = (provider: "gemini" | "openai") => {
    setPreset(provider);
    if (provider === "gemini") {
      setUpstreamBaseUrl(
        "https://generativelanguage.googleapis.com/v1beta/openai"
      );
      setUpstreamModel("gemini-3.5-flash-lite");
    } else {
      setUpstreamBaseUrl("https://api.openai.com/v1");
      setUpstreamModel("gpt-4o-mini");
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
        upstream_base_url: upstreamBaseUrl.trim(),
        upstream_api_key: upstreamApiKey.trim(),
        upstream_model: upstreamModel.trim() || undefined,
        honeypot_persona: honeypotPersona.trim(),
      });
      saveProjectApiKey(res.project.id, res.wit_api_key);
      setSavedKeys(getAllSavedProjectKeys());
      addProjectLocally(res.project);
      setNewlyCreatedKey(res.wit_api_key);
      setName("");
      setUpstreamApiKey("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tạo dự án thất bại");
    } finally {
      setSubmitting(false);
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
      <div>
        <h1 className="text-2xl font-bold text-[#1E293B] tracking-tight">
          Dự án &amp; Khóa API
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Kết nối API AI gốc (mã hóa AES-256), nhận khóa{" "}
          <code className="font-mono text-[#1B8083]">wit-live-...</code> và tích hợp vào ứng dụng chỉ với 2 dòng code.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {newlyCreatedKey && (
        <div className="rounded-[24px] bg-[#E6F4F4] border border-[#1B8083]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-[#105E62]">
              Tạo dự án thành công! Hãy sao chép khóa WIT-Gate API Key:
            </div>
            <code className="text-xs font-mono text-[#1E293B] break-all mt-1 block">
              {newlyCreatedKey}
            </code>
          </div>
          <button
            type="button"
            onClick={() => handleCopy(newlyCreatedKey, "new-key")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#105E62] hover:bg-[#1B8083] text-white font-semibold text-xs shrink-0 transition"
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Create Project Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-[24px] bg-[#F6F8FA] p-6 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between pb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#E6F4F4] text-[#1B8083] flex items-center justify-center">
                <Plus className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-[#1E293B]">
                Tạo Dự án Mới
              </h2>
            </div>

            <div className="inline-flex rounded-full bg-white p-1 shadow-sm text-xs">
              <button
                type="button"
                onClick={() => applyPreset("gemini")}
                className={`px-3 py-1 rounded-full font-semibold transition ${
                  preset === "gemini"
                    ? "bg-[#1B8083] text-white"
                    : "text-[#64748B] hover:text-[#1E293B]"
                }`}
              >
                Gemini
              </button>
              <button
                type="button"
                onClick={() => applyPreset("openai")}
                className={`px-3 py-1 rounded-full font-semibold transition ${
                  preset === "openai"
                    ? "bg-[#1B8083] text-white"
                    : "text-[#64748B] hover:text-[#1E293B]"
                }`}
              >
                OpenAI
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1E293B]">
              Tên dự án / Website
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Chatbot Bán Hàng Thời Trang"
              className="w-full bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-slate-400 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-[#1B8083]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1E293B]">
              Địa chỉ API gốc (Upstream Base URL)
            </label>
            <input
              type="url"
              required
              value={upstreamBaseUrl}
              onChange={(e) => setUpstreamBaseUrl(e.target.value)}
              className="w-full bg-white rounded-xl px-3.5 py-2.5 text-xs font-mono text-[#1E293B] border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-[#1B8083]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1E293B]">
              Model AI mặc định
            </label>
            <input
              type="text"
              value={upstreamModel}
              onChange={(e) => setUpstreamModel(e.target.value)}
              placeholder="gemini-3.5-flash-lite hoặc gpt-4o-mini"
              className="w-full bg-white rounded-xl px-3.5 py-2.5 text-xs font-mono text-[#1E293B] border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-[#1B8083]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1E293B]">
              API Key gốc của AI (Mã hóa AES-256)
            </label>
            <input
              type="password"
              required
              value={upstreamApiKey}
              onChange={(e) => setUpstreamApiKey(e.target.value)}
              placeholder="Dán Gemini API Key hoặc OpenAI sk-..."
              className="w-full bg-white rounded-xl px-3.5 py-2.5 text-sm font-mono text-[#1E293B] placeholder:text-slate-400 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-[#1B8083]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1E293B]">
              Vai diễn AI Đóng Thế (Honeypot Persona)
            </label>
            <input
              type="text"
              required
              value={honeypotPersona}
              onChange={(e) => setHoneypotPersona(e.target.value)}
              className="w-full bg-white rounded-xl px-3.5 py-2.5 text-sm text-[#1E293B] border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-[#1B8083]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-full bg-[#105E62] hover:bg-[#1B8083] text-white font-semibold text-sm shadow-sm transition disabled:opacity-50"
          >
            {submitting ? "Đang khởi tạo..." : "Tạo Dự án & Sinh Khóa API"}
          </button>
        </form>

        {/* Right Column: Project List + Quick Integration Code */}
        <div className="lg:col-span-7 space-y-6">
          {/* Top Right: Project List */}
          <div className="rounded-[24px] bg-[#F6F8FA] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-[#1B8083]" />
                <h2 className="text-base font-bold text-[#1E293B]">
                  Danh sách Dự án ({projects.length})
                </h2>
              </div>
              <span className="text-xs text-[#64748B]">
                Chọn dự án để lấy mã nhúng
              </span>
            </div>

            <div className="space-y-3">
              {loadingProjects ? (
                <div className="p-6 text-sm text-[#64748B] text-center">
                  Đang tải danh sách dự án...
                </div>
              ) : projects.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 text-sm text-[#64748B] text-center">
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
                      className={`bg-white rounded-2xl p-4 cursor-pointer transition-all ${
                        isSelected
                          ? "ring-2 ring-[#1B8083] shadow-sm"
                          : "hover:shadow-sm"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-[#1B8083] shrink-0" />
                            <span className="font-bold text-sm text-[#1E293B] truncate">
                              {p.name}
                            </span>
                            {isSelected && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E6F4F4] text-[#1B8083]">
                                Đang chọn
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#64748B] mt-1 flex items-center gap-1.5 font-mono truncate">
                            <Server className="h-3 w-3 shrink-0" />
                            {p.upstream_base_url}
                            {p.upstream_model && (
                              <span className="text-[#1B8083] font-semibold">
                                • {p.upstream_model}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#64748B] mt-0.5 truncate flex items-center gap-1">
                            <Sparkles className="h-3 w-3 text-[#F58634] shrink-0" />
                            {p.honeypot_persona}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <code className="text-xs font-mono bg-[#F6F8FA] px-2.5 py-1.5 rounded-xl text-[#105E62] font-semibold">
                            {displayKey}
                          </code>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(fullKey || p.wit_api_key_prefix, p.id);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E6F4F4] hover:bg-[#1B8083] hover:text-white text-xs font-semibold text-[#105E62] transition"
                          >
                            {copiedId === p.id ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            Chép
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom Right: Quick Integration Code */}
          <div className="rounded-[24px] bg-[#F6F8FA] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="h-5 w-5 text-[#1B8083]" />
                <h3 className="text-base font-bold text-[#1E293B]">
                  Mã Tích Hợp Nhanh (OpenAI SDK)
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-full bg-white p-1 shadow-sm text-xs">
                  <button
                    type="button"
                    onClick={() => setSnippetLang("python")}
                    className={`px-3 py-1 rounded-full font-semibold transition ${
                      snippetLang === "python"
                        ? "bg-[#1B8083] text-white"
                        : "text-[#64748B] hover:text-[#1E293B]"
                    }`}
                  >
                    Python
                  </button>
                  <button
                    type="button"
                    onClick={() => setSnippetLang("node")}
                    className={`px-3 py-1 rounded-full font-semibold transition ${
                      snippetLang === "node"
                        ? "bg-[#1B8083] text-white"
                        : "text-[#64748B] hover:text-[#1E293B]"
                    }`}
                  >
                    Node.js
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(activeSnippet, "sdk-snippet")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#105E62] hover:bg-[#1B8083] text-white text-xs font-semibold transition"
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

            <div className="bg-white rounded-2xl p-4 font-mono text-xs text-[#1E293B] overflow-x-auto leading-relaxed shadow-sm">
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
                        ? "bg-[#E6F6F3] border-l-[3px] border-[#1B8083] pl-2.5 -ml-2.5 pr-2 py-0.5 rounded-r font-semibold text-[#105E62]"
                        : ""
                    }
                  >
                    {line || "\u00A0"}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
