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

  const [name, setName] = useState("");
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setNewlyCreatedKey(null);
    try {
      const res = await createProject({
        name: name.trim(),
        honeypot_persona: honeypotPersona.trim(),
      });
      saveProjectApiKey(res.project.id, res.wit_api_key);
      setSavedKeys(getAllSavedProjectKeys());
      addProjectLocally(res.project);
      setNewlyCreatedKey(res.wit_api_key);
      setName("");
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
        <h2 className="text-xl font-bold text-[#1A1A2E] tracking-tight">
          Dự án &amp; Khóa API
        </h2>
        <p className="text-xs text-[#8E8EA9] mt-1">
          Dùng sẵn <strong>Google Gemini</strong> mặc định — tạo dự án, lấy khóa{" "}
          <code className="font-mono text-[#4B3B9B]">wit-live-...</code> và kết nối vào chatbot của bạn.
        </p>
      </div>

      {error && (
        <div className="rounded-[18px] bg-[#FF5A5F]/10 px-4 py-3 text-xs font-semibold text-[#FF5A5F]">
          {error}
        </div>
      )}

      {newlyCreatedKey && (
        <div className="rounded-[18px] bg-[#38D9D6]/15 border border-[#38D9D6]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white font-semibold text-xs shrink-0 transition"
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
        {/* Left: Create Project Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-[18px] bg-white p-6 shadow-[0_12px_32px_-8px_rgba(75,59,155,0.12)] space-y-5 h-fit"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#EDEAF8] text-[#4B3B9B] flex items-center justify-center">
                <Plus className="h-4 w-4" />
              </div>
              <h3 className="text-base font-bold text-[#1A1A2E]">
                Tạo Dự án Mới
              </h3>
            </div>

            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#38D9D6]/20 text-[#1A1A2E] text-[11px] font-bold">
              <Sparkles className="h-3.5 w-3.5 text-[#4B3B9B]" />
              Gemini Mặc định
            </span>
          </div>

          <div className="rounded-xl bg-[#F8F7FC] p-3.5 text-xs text-[#8E8EA9] leading-relaxed">
            Hệ thống đã tích hợp sẵn{" "}
            <strong className="text-[#1A1A2E]">
              Google Gemini (gemini-3.5-flash-lite)
            </strong>
            . Chỉ cần đặt tên dự án và vai diễn chatbot của bạn.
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
              className="w-full bg-[#F8F7FC] rounded-xl px-3.5 py-2.5 text-sm text-[#1A1A2E] placeholder:text-[#8E8EA9] focus:outline-none focus:ring-2 focus:ring-[#4B3B9B]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#1A1A2E]">
              Vai diễn AI Đóng Thế (khi phát hiện kẻ xấu)
            </label>
            <input
              type="text"
              required
              value={honeypotPersona}
              onChange={(e) => setHoneypotPersona(e.target.value)}
              className="w-full bg-[#F8F7FC] rounded-xl px-3.5 py-2.5 text-sm text-[#1A1A2E] focus:outline-none focus:ring-2 focus:ring-[#4B3B9B]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white font-semibold text-sm shadow-[0_8px_20px_-6px_rgba(75,59,155,0.45)] transition disabled:opacity-50"
          >
            {submitting ? "Đang khởi tạo..." : "Tạo Dự án & Sinh Khóa API"}
          </button>
        </form>

        {/* Right: Project List + Quick Integration Code */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-[18px] bg-white p-6 shadow-[0_12px_32px_-8px_rgba(75,59,155,0.12)] space-y-4">
            <div className="flex items-center justify-between">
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

            <div className="space-y-3">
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
                          ? "bg-[#1E1B4B] text-white ring-2 ring-[#38D9D6] shadow-md"
                          : "bg-[#F8F7FC] text-[#1A1A2E] hover:bg-[#EDEAF8]"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Shield
                              className={`h-4 w-4 shrink-0 ${
                                isSelected ? "text-[#38D9D6]" : "text-[#4B3B9B]"
                              }`}
                            />
                            <span className="font-bold text-sm truncate">
                              {p.name}
                            </span>
                            {isSelected && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#38D9D6]/20 text-[#38D9D6]">
                                Đang chọn
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-xs mt-1 font-mono truncate ${
                              isSelected ? "text-white/70" : "text-[#8E8EA9]"
                            }`}
                          >
                            Google Gemini ({p.upstream_model || "gemini-3.5-flash-lite"})
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <code
                            className={`text-xs font-mono px-2.5 py-1.5 rounded-xl font-semibold ${
                              isSelected
                                ? "bg-white/10 text-[#38D9D6]"
                                : "bg-white text-[#4B3B9B]"
                            }`}
                          >
                            {displayKey}
                          </code>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(fullKey || p.wit_api_key_prefix, p.id);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition"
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

          {/* Code Snippet Card */}
          <div className="rounded-[18px] bg-white p-6 shadow-[0_12px_32px_-8px_rgba(75,59,155,0.12)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="h-5 w-5 text-[#4B3B9B]" />
                <h3 className="text-base font-bold text-[#1A1A2E]">
                  Mã Kết Nối Chatbot (OpenAI SDK)
                </h3>
              </div>

              <div className="flex items-center gap-2">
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#4B3B9B] hover:bg-[#3D2F82] text-white text-xs font-semibold transition"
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

            <div className="bg-[#F8F7FC] rounded-2xl p-4 font-mono text-xs text-[#1A1A2E] overflow-x-auto leading-relaxed">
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
          </div>
        </div>
      </div>
    </div>
  );
}
