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
    "https://api.openai.com/v1"
  );
  const [upstreamApiKey, setUpstreamApiKey] = useState("");
  const [honeypotPersona, setHoneypotPersona] = useState(
    "Internal Enterprise Financial & HR AI Assistant"
  );
  const [telegramChatId, setTelegramChatId] = useState("");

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
      // Fallback ignored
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
        honeypot_persona: honeypotPersona.trim(),
        telegram_chat_id: telegramChatId.trim() || undefined,
      });
      saveProjectApiKey(res.project.id, res.wit_api_key);
      setSavedKeys(getAllSavedProjectKeys());
      setProjects((prev) => [res.project, ...prev]);
      setSelectedProjectId(res.project.id);
      setNewlyCreatedKey(res.wit_api_key);
      setName("");
      setUpstreamApiKey("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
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
    : "wit-live-your-api-key";

  const pythonSnippet = `from openai import OpenAI

client = OpenAI(
    base_url="${API_BASE_URL}/v1",
    api_key="${activeApiKey}",
)

response = client.chat.completions.create(
    model="gpt-4o-mini",
    user="user-session-001",
    messages=[
        {"role": "user", "content": "Xin chào, hãy tóm tắt chính sách bảo mật."}
    ],
)

print(response.choices[0].message.content)`;

  const nodeSnippet = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${API_BASE_URL}/v1",
  apiKey: "${activeApiKey}",
});

const response = await client.chat.completions.create({
  model: "gpt-4o-mini",
  user: "user-session-001",
  messages: [
    { role: "user", content: "Xin chào, hãy tóm tắt chính sách bảo mật." },
  ],
});

console.log(response.choices[0].message.content);`;

  const activeSnippet = snippetLang === "python" ? pythonSnippet : nodeSnippet;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">
          Projects & Keys
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Đăng ký Upstream LLM (mã hóa Fernet AES-256), quản lý <code className="text-emerald-400">wit-live-...</code> API Key và tích hợp OpenAI SDK.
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
              Project đã được tạo! Hãy lưu lại WIT-Gate API Key:
            </div>
            <code className="text-xs font-mono text-white break-all">
              {newlyCreatedKey}
            </code>
          </div>
          <button
            onClick={() => handleCopy(newlyCreatedKey, "new-key")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs shrink-0 transition"
          >
            {copiedId === "new-key" ? (
              <>
                <Check className="h-3.5 w-3.5" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy Key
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
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Plus className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-semibold text-white">
              Tạo Project Mới
            </h2>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Tên dự án
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="VD: FinTech Internal Copilot"
              className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Upstream Base URL
            </label>
            <input
              type="url"
              required
              value={upstreamBaseUrl}
              onChange={(e) => setUpstreamBaseUrl(e.target.value)}
              placeholder="https://api.openai.com/v1"
              className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Upstream API Key (Mã hóa AES-256)
            </label>
            <input
              type="password"
              required
              value={upstreamApiKey}
              onChange={(e) => setUpstreamApiKey(e.target.value)}
              placeholder="sk-..."
              className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Honeypot Persona (Vai diễn AI Đóng Thế)
            </label>
            <input
              type="text"
              required
              value={honeypotPersona}
              onChange={(e) => setHoneypotPersona(e.target.value)}
              placeholder="Internal Enterprise AI Assistant"
              className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">
              Telegram Chat ID (Tùy chọn)
            </label>
            <input
              type="text"
              value={telegramChatId}
              onChange={(e) => setTelegramChatId(e.target.value)}
              placeholder="-1001234567890"
              className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm transition disabled:opacity-50"
          >
            {submitting ? "Đang khởi tạo..." : "Tạo Project & Sinh Key"}
          </button>
        </form>

        {/* Project List + Quick Integration Code */}
        <div className="xl:col-span-7 space-y-6">
          <div className="rounded-2xl bg-navy-900/80 border border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-emerald-400" />
                <h2 className="text-base font-semibold text-white">
                  Danh sách Project ({projects.length})
                </h2>
              </div>
            </div>

            <div className="divide-y divide-slate-800/70">
              {loading ? (
                <div className="p-6 text-sm text-slate-400">
                  Đang tải danh sách project...
                </div>
              ) : projects.length === 0 ? (
                <div className="p-6 text-sm text-slate-500 text-center">
                  Chưa có project nào. Hãy tạo ở form bên trái.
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
                          ? "bg-slate-800/50"
                          : "hover:bg-slate-800/25"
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
                                Selected
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 font-mono truncate">
                            <Server className="h-3 w-3 text-slate-500 shrink-0" />
                            {p.upstream_base_url}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 truncate">
                            Persona: {p.honeypot_persona}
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
                            title={
                              fullKey
                                ? "Copy full wit-live API Key"
                                : "Copy key prefix"
                            }
                          >
                            {copiedId === p.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            Copy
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
                  Quick Integration Code (OpenAI SDK)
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
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Snippet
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
