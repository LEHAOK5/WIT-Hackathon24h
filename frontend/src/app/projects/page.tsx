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
  fetchProjects,
  getAllSavedProjectKeys,
  saveProjectApiKey,
} from "@/lib/api";
import { Project } from "@/lib/types";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [savedKeys, setSavedKeys] = useState<Record<string, string>>({});
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [snippetLang, setSnippetLang] = useState<"python" | "node">("python");

  // Form state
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
    fetchProjects()
      .then((list) => {
        setProjects(list);
        if (list.length > 0) {
          setSelectedProjectId(list[0].id);
        }
        setLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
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
      setProjects((prev) => [res.project, ...prev]);
      setSelectedProjectId(res.project.id);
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

  const pythonSnippet = `from openai import OpenAI

client = OpenAI(
    base_url="${API_BASE_URL}/v1",
    api_key="${activeApiKey}",
)

response = client.chat.completions.create(
    model="${activeModel}",
    user="khach-hang-001",  # Mã phiên chat của khách hàng
    messages=[
        {"role": "user", "content": "Shop có chính sách đổi trả như thế nào?"}
    ],
)

print(response.choices[0].message.content)`;

  const nodeSnippet = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${API_BASE_URL}/v1",
  apiKey: "${activeApiKey}",
});

const response = await client.chat.completions.create({
  model: "${activeModel}",
  user: "khach-hang-001", // Mã phiên chat của khách hàng
  messages: [
    { role: "user", content: "Shop có chính sách đổi trả như thế nào?" },
  ],
});

console.log(response.choices[0].message.content);`;

  const activeSnippet = snippetLang === "python" ? pythonSnippet : nodeSnippet;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Dự án &amp; Khóa API
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Kết nối khóa AI gốc của bạn (được mã hóa AES-256 an toàn), nhận khóa bảo vệ{" "}
          <code className="text-emerald-400">wit-live-...</code> và dán vào code website.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {newlyCreatedKey && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-emerald-300">
              Tạo dự án thành công! Hãy sao chép khóa WIT-Gate API Key bên dưới:
            </div>
            <code className="text-xs font-mono text-white break-all mt-1 block">
              {newlyCreatedKey}
            </code>
          </div>
          <button
            onClick={() => handleCopy(newlyCreatedKey, "new-key")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs shrink-0 transition"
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

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Create Project Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 rounded-2xl bg-navy-900/80 border border-slate-800 p-5 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-emerald-400" />
              <h2 className="text-base font-semibold text-white">
                Tạo Dự án Mới
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset("gemini")}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 transition"
              >
                Mẫu Gemini
              </button>
              <button
                type="button"
                onClick={() => applyPreset("openai")}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              >
                Mẫu OpenAI
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-200">
              Tên dự án / Website
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: Chatbot Bán Hàng Thời Trang"
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-200">
              Địa chỉ API gốc (Upstream Base URL)
            </label>
            <input
              type="url"
              required
              value={upstreamBaseUrl}
              onChange={(e) => setUpstreamBaseUrl(e.target.value)}
              placeholder="https://generativelanguage.googleapis.com/v1beta/openai"
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[11px] text-slate-500">
              Chọn &ldquo;Mẫu Gemini&rdquo; hoặc &ldquo;Mẫu OpenAI&rdquo; ở góc trên để điền nhanh.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-200">
              Model AI mặc định
            </label>
            <input
              type="text"
              value={upstreamModel}
              onChange={(e) => setUpstreamModel(e.target.value)}
              placeholder="gemini-2.5-flash hoặc gpt-4o-mini"
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-200">
              API Key gốc của AI (được mã hóa AES-256)
            </label>
            <input
              type="password"
              required
              value={upstreamApiKey}
              onChange={(e) => setUpstreamApiKey(e.target.value)}
              placeholder="Dán Gemini API Key hoặc OpenAI sk-..."
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-200">
              Vai diễn AI Đóng Thế (khi kẻ xấu sập bẫy)
            </label>
            <input
              type="text"
              required
              value={honeypotPersona}
              onChange={(e) => setHoneypotPersona(e.target.value)}
              placeholder="Trợ lý bán hàng & CSKH nội bộ"
              className="w-full bg-navy-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[11px] text-slate-500">
              Khi bị tấn công, AI Đóng Thế sẽ nhập vai này để đánh lừa và tung mồi nhử.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition disabled:opacity-50"
          >
            {submitting ? "Đang khởi tạo..." : "Tạo Dự án & Sinh Khóa API"}
          </button>
        </form>

        {/* Project List + Quick Integration Code */}
        <div className="xl:col-span-7 space-y-6">
          <div className="rounded-2xl bg-navy-900/80 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-semibold text-white">
                  Danh sách Dự án ({projects.length})
                </h2>
              </div>
              <span className="text-xs text-slate-400">
                Bấm vào dự án để lấy mã tích hợp
              </span>
            </div>

            <div className="divide-y divide-slate-800/70">
              {loading ? (
                <div className="p-6 text-sm text-slate-400">
                  Đang tải danh sách dự án...
                </div>
              ) : projects.length === 0 ? (
                <div className="p-8 text-sm text-slate-500 text-center">
                  Chưa có dự án nào. Hãy điền thông tin ở khung bên trái để tạo dự án đầu tiên.
                </div>
              ) : (
                projects.map((p) => {
                  const fullKey = savedKeys[p.id];
                  const displayKey = fullKey || `${p.wit_api_key_prefix}••••••••`;
                  const isSelected = activeProject?.id === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedProjectId(p.id)}
                      className={`p-4 cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-emerald-500/5 border-l-2 border-l-emerald-400"
                          : "hover:bg-slate-800/30"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Shield className="h-4 w-4 text-emerald-400 shrink-0" />
                            <span className="font-semibold text-white truncate">
                              {p.name}
                            </span>
                            {isSelected && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                Đang chọn
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 font-mono truncate">
                            <Server className="h-3 w-3 text-slate-500 shrink-0" />
                            {p.upstream_base_url}
                            {p.upstream_model && (
                              <span className="text-emerald-300">
                                • {p.upstream_model}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 truncate flex items-center gap-1">
                            <Sparkles className="h-3 w-3 text-amber-400 shrink-0" />
                            Vai diễn bẫy: {p.honeypot_persona}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <code className="text-xs font-mono bg-navy-950 border border-slate-700 px-2.5 py-1.5 rounded-lg text-emerald-300">
                            {displayKey}
                          </code>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopy(fullKey || p.wit_api_key_prefix, p.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition"
                          >
                            {copiedId === p.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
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

          {/* Quick Integration Code */}
          <div className="rounded-2xl bg-navy-900/80 border border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-emerald-400" />
                <h3 className="text-sm font-semibold text-white">
                  Mã Tích Hợp Nhanh (chỉ đổi 2 dòng trong code của bạn)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg bg-navy-950 border border-slate-800 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setSnippetLang("python")}
                    className={`px-2.5 py-1 rounded-md font-medium transition ${
                      snippetLang === "python"
                        ? "bg-slate-800 text-emerald-400"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Python
                  </button>
                  <button
                    type="button"
                    onClick={() => setSnippetLang("node")}
                    className={`px-2.5 py-1 rounded-md font-medium transition ${
                      snippetLang === "node"
                        ? "bg-slate-800 text-emerald-400"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    Node.js
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(activeSnippet, "sdk-snippet")}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition"
                >
                  {copiedId === "sdk-snippet" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Sao chép mã
                    </>
                  )}
                </button>
              </div>
            </div>
            <pre className="p-4 text-xs font-mono text-slate-200 bg-navy-950 overflow-x-auto leading-relaxed">
              <code>{activeSnippet}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
