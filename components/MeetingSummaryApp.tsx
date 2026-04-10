"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import * as mammoth from "mammoth";

const SAMPLE_TRANSCRIPT = `[00:00] Sarah Chen (Host): Good morning everyone, let's get started with our Q2 product roadmap review. Thanks for joining on short notice.

[00:15] Marcus Johnson: Morning! Happy to be here. I have some updates on the mobile app redesign.

[00:22] Sarah Chen: Perfect. Let's start with that. Marcus, where are we on the mobile redesign?

[00:30] Marcus Johnson: So we've completed the user research phase. Key finding: 73% of users want a simplified navigation. The current hamburger menu is confusing. We're proposing a bottom tab bar with five main sections. Design mockups are done, and I'd like to get engineering's estimate by Friday.

[01:05] Priya Patel: I can have the engineering estimate ready by Thursday actually. Quick question though — are we keeping the existing search functionality or rebuilding it? That changes the scope significantly.

[01:20] Marcus Johnson: Good question. We want to rebuild search with AI-powered suggestions. That's actually a separate workstream. Let's keep the initial redesign focused on navigation and layout only.

[01:35] Sarah Chen: Agreed. Let's not scope creep. Marcus, can you document the search feature as a separate initiative and we'll prioritize it next sprint?

[01:45] Marcus Johnson: Will do. I'll create a separate PRD for the AI search feature by next Monday.

[01:52] Sarah Chen: Great. Next topic — Priya, how's the API performance initiative going?

[02:00] Priya Patel: We've made solid progress. Response times are down 40% on the main endpoints. The database indexing changes went live last Tuesday. However, we discovered a memory leak in the notification service that's causing intermittent slowdowns. I need to pull two engineers off the payments feature to fix it this week.

[02:30] Sarah Chen: That sounds critical. Is the payments deadline at risk?

[02:35] Priya Patel: Slightly. We might slip by 3-4 days. I'd rather fix the memory leak now than deal with a production incident later.

[02:45] Sarah Chen: I agree. Let's prioritize stability. Priya, send me a revised payments timeline by end of day. I'll communicate the delay to stakeholders.

[02:55] Marcus Johnson: On a related note, the mobile app performance is also affected by those API slowdowns. Fixing the memory leak will help our mobile metrics too.

[03:05] Sarah Chen: Good point. Anything else before we wrap up?

[03:10] Priya Patel: One more thing — we need to decide on the cloud provider for the new analytics pipeline. I've narrowed it down to AWS and GCP. Can we schedule a 30-minute decision meeting this week with the data team?

[03:25] Sarah Chen: Yes, let's do Thursday at 2pm. I'll send the invite. Marcus, please join too since it affects mobile analytics.

[03:35] Marcus Johnson: Sure, I'll be there.

[03:40] Sarah Chen: Perfect. To summarize — Marcus handles the mobile redesign PRD and AI search PRD, Priya fixes the memory leak and sends revised payments timeline, and we all meet Thursday for the cloud provider decision. Great meeting everyone!`;

interface SummaryData {
  title: string;
  date_guess?: string;
  duration_estimate?: string;
  mood: string;
  one_line?: string;
  participants: Array<{
    name: string;
    role_guess: string;
    contributions: number;
    key_quote: string;
  }>;
  topics: Array<{
    title: string;
    summary: string;
    outcome: string;
  }>;
  decisions: Array<{
    decision: string;
    made_by: string;
    impact: string;
  }>;
  action_items: Array<{
    task: string;
    owner: string;
    deadline: string;
    priority: string;
  }>;
  risks?: Array<{
    risk: string;
    raised_by: string;
  }>;
  follow_ups?: string[];
  summary_paragraph: string;
}

function parseSummary(text: string): SummaryData | null {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) return JSON.parse(jsonMatch[0]);
  } catch (e) {
    console.error("Parse error:", e);
  }
  return null;
}

const moodLabel: Record<string, string> = {
  productive: "Продуктивно",
  tense: "Напряжённо",
  exploratory: "Исследовательски",
  celebratory: "Празднично",
  routine: "Рутинно",
  urgent: "Срочно"
};

const moodEmoji: Record<string, string> = {
  productive: "⚡",
  tense: "🟡",
  exploratory: "🔍",
  celebratory: "🎉",
  routine: "📋",
  urgent: "🚨"
};

const outcomeLabel: Record<string, string> = {
  decided: "Решено",
  "in-progress": "В работе",
  deferred: "Отложено",
  "needs-follow-up": "Требует продолжения"
};

const outcomeColor: Record<string, string> = {
  decided: "#22c55e",
  "in-progress": "#f59e0b",
  deferred: "#94a3b8",
  "needs-follow-up": "#f97316"
};

const priorityLabel: Record<string, string> = {
  high: "Высокий",
  medium: "Средний",
  low: "Низкий"
};

const priorityColor: Record<string, string> = {
  high: "#ef4444",
  medium: "#f59e0b",
  low: "#22c55e"
};

const impactLabel: Record<string, string> = {
  high: "Высокое",
  medium: "Среднее",
  low: "Низкое"
};

const impactColor: Record<string, string> = {
  high: "#ef4444",
  medium: "#eab308",
  low: "#6b7280"
};

function buildPdfHtml(summary: SummaryData): string {
  const today = new Date().toLocaleDateString("ru-RU", {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  const topicsHtml = (summary.topics || []).map(t => `
    <div class="topic-card">
      <div class="topic-header">
        <span class="topic-title">${t.title}</span>
        <span class="outcome-badge" style="background:${(outcomeColor[t.outcome] || '#6b7280')}18;color:${outcomeColor[t.outcome] || '#6b7280'};border:1px solid ${outcomeColor[t.outcome] || '#6b7280'}40">${outcomeLabel[t.outcome] || t.outcome}</span>
      </div>
      <p class="topic-summary">${t.summary}</p>
    </div>
  `).join("");

  const actionsHtml = (summary.action_items || []).map(a => `
    <tr>
      <td><span class="priority-dot" style="background:${priorityColor[a.priority]}"></span> ${a.task}</td>
      <td>${a.owner}</td>
      <td>${a.deadline}</td>
      <td><span class="priority-tag" style="color:${priorityColor[a.priority]}">${priorityLabel[a.priority] || a.priority}</span></td>
    </tr>
  `).join("");

  const decisionsHtml = (summary.decisions || []).map(d => `
    <tr>
      <td>${d.decision}</td>
      <td>${d.made_by}</td>
      <td><span class="impact-tag" style="color:${impactColor[d.impact]}">${impactLabel[d.impact] || d.impact}</span></td>
    </tr>
  `).join("");

  const participantsHtml = (summary.participants || []).map(p => `
    <tr>
      <td><strong>${p.name}</strong></td>
      <td>${p.role_guess}</td>
      <td style="text-align:center">${p.contributions}</td>
      <td class="quote-cell">«${p.key_quote}»</td>
    </tr>
  `).join("");

  const risksHtml = (summary.risks || []).length > 0 ? `
    <div class="section">
      <h2>⚠️ Риски и проблемы</h2>
      ${(summary.risks || []).map(r => `<div class="risk-item"><strong>${r.risk}</strong> <span class="raised-by">— ${r.raised_by}</span></div>`).join("")}
    </div>
  ` : "";

  const followUpsHtml = (summary.follow_ups || []).length > 0 ? `
    <div class="section">
      <h2>➡️ Требует продолжения</h2>
      <ul>${(summary.follow_ups || []).map(f => `<li>${f}</li>`).join("")}</ul>
    </div>
  ` : "";

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>${summary.title} — Сводка встречи</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Inter', -apple-system, sans-serif; color: #1a1a2e; line-height: 1.6; padding: 48px; max-width: 800px; margin: 0 auto; }
  @media print { body { padding: 24px; } .no-print { display: none !important; } @page { margin: 1.5cm; size: A4; } }
  .header { border-bottom: 3px solid #6c5ce7; padding-bottom: 20px; margin-bottom: 32px; }
  .header h1 { font-size: 24px; font-weight: 700; margin-bottom: 6px; color: #1a1a2e; }
  .header .meta { display: flex; gap: 20px; font-size: 13px; color: #64748b; flex-wrap: wrap; }
  .header .meta span { display: flex; align-items: center; gap: 4px; }
  .mood-badge { display: inline-block; background: #6c5ce720; color: #6c5ce7; padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
  .exec-summary { background: #f8f7ff; border-left: 4px solid #6c5ce7; padding: 16px 20px; border-radius: 0 8px 8px 0; margin-bottom: 32px; font-size: 14px; line-height: 1.75; color: #374151; font-style: italic; }
  .section { margin-bottom: 28px; }
  .section h2 { font-size: 16px; font-weight: 700; margin-bottom: 14px; color: #1a1a2e; padding-bottom: 6px; border-bottom: 1px solid #e5e7eb; }
  .topic-card { background: #fafafa; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 16px; margin-bottom: 10px; }
  .topic-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
  .topic-title { font-weight: 600; font-size: 14px; }
  .outcome-badge { font-size: 10px; font-weight: 600; padding: 2px 8px; border-radius: 10px; text-transform: uppercase; letter-spacing: 0.3px; }
  .topic-summary { font-size: 13px; color: #64748b; line-height: 1.6; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: left; background: #f1f5f9; padding: 10px 12px; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; color: #475569; border-bottom: 2px solid #e2e8f0; }
  td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
  tr:hover { background: #fafafa; }
  .priority-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; }
  .priority-tag, .impact-tag { font-weight: 600; font-size: 12px; text-transform: uppercase; }
  .quote-cell { font-style: italic; color: #64748b; font-size: 12px; }
  .risk-item { background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 10px 14px; margin-bottom: 8px; font-size: 13px; }
  .raised-by { color: #94a3b8; font-size: 12px; }
  ul { padding-left: 20px; font-size: 13px; color: #475569; }
  li { margin-bottom: 6px; }
  .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb; text-align: center; font-size: 11px; color: #94a3b8; }
  .print-btn { display: block; margin: 0 auto 32px; background: #6c5ce7; color: white; border: none; padding: 12px 32px; border-radius: 8px; font-size: 15px; font-weight: 600; cursor: pointer; font-family: inherit; }
  .print-btn:hover { background: #5b4dd4; }
</style>
</head>
<body>
  <button class="print-btn no-print" onclick="window.print()">
    🖨️ Сохранить как PDF / Печать
  </button>

  <div class="header">
    <h1>${moodEmoji[summary.mood] || '✨'} ${summary.title}</h1>
    <div class="meta">
      <span>📅 ${today}</span>
      ${summary.duration_estimate ? `<span>⏱ ${summary.duration_estimate}</span>` : ''}
      <span>👥 ${(summary.participants || []).length} участников</span>
      <span class="mood-badge">${moodLabel[summary.mood] || summary.mood}</span>
    </div>
  </div>

  <div class="exec-summary">${summary.summary_paragraph}</div>

  <div class="section">
    <h2>📌 Обсуждаемые темы</h2>
    ${topicsHtml}
  </div>

  <div class="section">
    <h2>✅ Задачи</h2>
    <table>
      <thead><tr><th>Задача</th><th>Ответственный</th><th>Срок</th><th>Приоритет</th></tr></thead>
      <tbody>${actionsHtml}</tbody>
    </table>
  </div>

  <div class="section">
    <h2>🎯 Решения</h2>
    <table>
      <thead><tr><th>Решение</th><th>Инициатор</th><th>Влияние</th></tr></thead>
      <tbody>${decisionsHtml}</tbody>
    </table>
  </div>

  ${risksHtml}
  ${followUpsHtml}

  <div class="section">
    <h2>👥 Участники</h2>
    <table>
      <thead><tr><th>Имя</th><th>Роль</th><th>Выступл.</th><th>Ключевые цитаты</th></tr></thead>
      <tbody>${participantsHtml}</tbody>
    </table>
  </div>

  <div class="footer">
    Сводка сгенерирована с помощью ИИ • Аналитика встреч • ${today}
  </div>
</body>
</html>`;
}

const Icons = {
  Sparkle: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z"/>
    </svg>
  ),
  Check: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  Flag: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/>
      <line x1="4" y1="22" x2="4" y2="15"/>
    </svg>
  ),
  Users: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  Clock: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  AlertTriangle: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  ),
  Copy: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
    </svg>
  ),
  Upload: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  FileText: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
      <line x1="10" y1="9" x2="8" y2="9"/>
    </svg>
  ),
  X: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  Download: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
};

function LoadingDots() {
  return (
    <span style={{ display: "inline-flex", gap: 4 }}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{
          width: 6, height: 6, borderRadius: "50%",
          background: "var(--accent)", opacity: 0.5,
          animation: `pulse-dot 1.4s ease-in-out ${i * 0.2}s infinite`,
        }} />
      ))}
    </span>
  );
}

export function MeetingSummaryApp() {
  const [transcript, setTranscript] = useState("");
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadingMessages = [
    "Читаю разговор…",
    "Определяю участников и темы…",
    "Извлекаю решения и задачи…",
    "Готовлю сводку на русском…",
  ];

  useEffect(() => {
    if (!loading) return;
    let i = 0;
    setLoadingMsg(loadingMessages[0]);
    const interval = setInterval(() => {
      i = (i + 1) % loadingMessages.length;
      setLoadingMsg(loadingMessages[i]);
    }, 3200);
    return () => clearInterval(interval);
  }, [loading]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".docx")) {
      setError("Поддерживаются только файлы .docx");
      return;
    }
    setFileLoading(true);
    setError(null);
    setUploadedFile(file.name);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = result.value.trim();
      if (!text) throw new Error("Файл пуст или не содержит текст");
      setTranscript(text);
      setSummary(null);
    } catch (err) {
      setError((err as Error).message);
      setUploadedFile(null);
    } finally {
      setFileLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function clearFile() {
    setUploadedFile(null);
    setTranscript("");
    setSummary(null);
    setError(null);
  }

  const handleDownloadPdf = useCallback(() => {
    if (!summary) return;
    const html = buildPdfHtml(summary);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const w = window.open(url, "_blank");
    if (w) {
      w.addEventListener("afterprint", () => URL.revokeObjectURL(url));
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = (summary.title || "meeting-summary").replace(/[^a-zA-Z0-9\u0400-\u04ff\s-]/g, "").trim().replace(/\s+/g, "-") + ".html";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  }, [summary]);

  async function handleSummarize() {
    if (!transcript.trim()) return;
    setLoading(true);
    setError(null);
    setSummary(null);
    try {
      // Check if API key is configured
      const response = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{
            role: "user",
            content: "Ты — аналитик встреч с ИИ. Проанализируй этот транскрипт встречи и верни ТОЛЬКО JSON-объект (без markdown, без backticks, без преамбулы). ВСЕ ТЕКСТОВЫЕ ЗНАЧЕНИЯ ДОЛЖНЫ БЫТЬ НА РУССКОМ ЯЗЫКЕ (кроме имён участников — их оставь как есть). Вот структура:\n\n{\n  \"title\": \"краткое название встречи на русском\",\n  \"date_guess\": \"предположительная дата или 'Не указано'\",\n  \"duration_estimate\": \"оценка продолжительности\",\n  \"mood\": \"одно из: productive, tense, exploratory, celebratory, routine, urgent\",\n  \"one_line\": \"одно предложение на русском, передающее суть встречи\",\n  \"participants\": [\n    {\n      \"name\": \"Полное имя (как в оригинале)\",\n      \"role_guess\": \"предполагаемая роль на русском\",\n      \"contributions\": 3,\n      \"key_quote\": \"самая важная цитата, переведённая на русский (коротко)\"\n    }\n  ],\n  \"topics\": [\n    {\n      \"title\": \"название темы на русском\",\n      \"summary\": \"резюме на 2-3 предложения на русском\",\n      \"outcome\": \"decided / deferred / in-progress / needs-follow-up\"\n    }\n  ],\n  \"decisions\": [\n    {\n      \"decision\": \"что было решено (на русском)\",\n      \"made_by\": \"кто принял решение\",\n      \"impact\": \"high / medium / low\"\n    }\n  ],\n  \"action_items\": [\n    {\n      \"task\": \"что нужно сделать (на русском)\",\n      \"owner\": \"ответственный\",\n      \"deadline\": \"срок или 'Не указан'\",\n      \"priority\": \"high / medium / low\"\n    }\n  ],\n  \"risks\": [\n    {\n      \"risk\": \"выявленный риск (на русском)\",\n      \"raised_by\": \"кто поднял\"\n    }\n  ],\n  \"follow_ups\": [\"пункты для дальнейших обсуждений (на русском)\"],\n  \"summary_paragraph\": \"Хорошо написанное резюме на 3-4 предложения на русском языке.\"\n}\n\nТРАНСКРИПТ:\n" + transcript
          }],
        }),
      });

      if (!response.ok) {
        // If API key not configured, show demo data
        if (response.status === 500) {
          const demoSummary: SummaryData = {
            title: "Демо: Обсуждение квартального плана продукта",
            date_guess: "Не указано",
            duration_estimate: "45 минут",
            mood: "productive",
            one_line: "Команда обсудила мобильное приложение и приняла решения по приоритетам",
            participants: [
              {
                name: "Sarah Chen",
                role_guess: "Ведущая встречи",
                contributions: 5,
                key_quote: "Давайте сосредоточимся на основных функциях"
              },
              {
                name: "Marcus Johnson",
                role_guess: "Дизайнер продукта",
                contributions: 4,
                key_quote: "Пользователи хотят упрощенную навигацию"
              },
              {
                name: "Priya Patel",
                role_guess: "Разработчик",
                contributions: 3,
                key_quote: "Нужно исправить утечку памяти срочно"
              }
            ],
            topics: [
              {
                title: "Редизайн мобильного приложения",
                summary: "Обсудили необходимость упрощения навигации. Пользователи жалуются на сложный интерфейс. Решили перейти на нижнюю панель навигации с пятью основными разделами.",
                outcome: "decided"
              },
              {
                title: "Проблемы производительности API",
                summary: "Выявили утечку памяти в сервисе уведомлений. Это вызывает периодические сбои и влияет на мобильное приложение. Решили выделить ресурсы для исправления.",
                outcome: "in-progress"
              },
              {
                title: "Выбор облачного провайдера",
                summary: "Нужно выбрать между AWS и GCP для новой аналитики. Обсудили преимущества каждого варианта и решили провести дополнительную встречу для принятия решения.",
                outcome: "needs-follow-up"
              }
            ],
            decisions: [
              {
                decision: "Перейти на нижнюю панель навигации в мобильном приложении",
                made_by: "Sarah Chen",
                impact: "high"
              },
              {
                decision: "Приостановить разработку платежей для исправления утечки памяти",
                made_by: "Priya Patel",
                impact: "medium"
              },
              {
                decision: "Провести встречу по выбору облачного провайдера на следующей неделе",
                made_by: "Sarah Chen",
                impact: "medium"
              }
            ],
            action_items: [
              {
                task: "Создать PRD для редизайна мобильной навигации",
                owner: "Marcus Johnson",
                deadline: "Следующий понедельник",
                priority: "high"
              },
              {
                task: "Исправить утечку памяти в сервисе уведомлений",
                owner: "Priya Patel",
                deadline: "Конец недели",
                priority: "high"
              },
              {
                task: "Отправить обновленный график платежей заинтересованным сторонам",
                owner: "Priya Patel",
                deadline: "Конец дня",
                priority: "medium"
              },
              {
                task: "Организовать встречу по выбору облачного провайдера",
                owner: "Sarah Chen",
                deadline: "Четверг, 14:00",
                priority: "medium"
              }
            ],
            risks: [
              {
                risk: "Задержка релиза платежей на 3-4 дня",
                raised_by: "Priya Patel"
              }
            ],
            follow_ups: [
              "Провести встречу по выбору облачного провайдера (AWS vs GCP)",
              "Получить оценку стоимости редизайна мобильного приложения",
              "Протестировать исправление утечки памяти в staging среде"
            ],
            summary_paragraph: "Встреча была продуктивной и сфокусированной на ключевых вопросах развития продукта. Команда обсудила редизайн мобильного приложения, где основное внимание уделено упрощению навигации для улучшения пользовательского опыта. Были выявлены критические проблемы с производительностью API, требующие немедленного вмешательства. Приняты конкретные решения по приоритетам и распределению ресурсов, что позволит эффективно двигаться вперед."
          };
          setSummary(demoSummary);
          setActiveTab("overview");
          return;
        }
        throw new Error("Ошибка API");
      }

      const data = await response.json();
      const text = data.content?.map((c: any) => c.text || "").join("") || "";
      const parsed = parseSummary(text);
      if (!parsed) throw new Error("Не удалось разобрать ответ. Попробуйте ещё раз.");
      setSummary(parsed);
      setActiveTab("overview");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function handleLoadSample() {
    setTranscript(SAMPLE_TRANSCRIPT);
    setUploadedFile(null);
    setSummary(null);
    setError(null);
  }

  function handleCopy() {
    if (!summary) return;
    const text = "# " + summary.title + "\n\n" + summary.summary_paragraph + "\n\n## Задачи\n" + (summary.action_items?.map((a) => "- [ ] " + a.task + " (" + a.owner + ", " + a.deadline + ")").join("\n") || "") + "\n\n## Решения\n" + (summary.decisions?.map((d) => "- " + d.decision + " [" + d.made_by + "]").join("\n") || "");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tabs = [
    { id: "overview", label: "Обзор" },
    { id: "actions", label: "Задачи" + (summary?.action_items ? " (" + summary.action_items.length + ")" : "") },
    { id: "decisions", label: "Решения" },
    { id: "people", label: "Участники" },
  ];

  return (
    <div style={{
      minHeight: "100vh", fontFamily: "'DM Sans', 'Segoe UI', system-ui, sans-serif",
      background: "var(--bg)", color: "var(--fg)",
      "--bg": "#0c0c0e", "--fg": "#e8e6e3", "--surface": "#161619",
      "--surface2": "#1e1e22", "--border": "#2a2a30", "--muted": "#7a7a85",
      "--accent": "#a78bfa", "--accent2": "#818cf8", "--accent-dim": "rgba(167,139,250,0.12)",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=JetBrains+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes pulse-dot { 0%,80%,100% { transform: scale(0.6); opacity:0.3 } 40% { transform: scale(1); opacity:1 } }
        @keyframes fade-up { from { opacity:0; transform: translateY(12px) } to { opacity:1; transform: translateY(0) } }
        @keyframes shimmer { 0% { background-position: -200% 0 } 100% { background-position: 200% 0 } }
        textarea:focus { outline: none; border-color: var(--accent) !important; box-shadow: 0 0 0 3px var(--accent-dim) !important; }
        .card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 20px; }
        .card-hover:hover { border-color: var(--accent); transition: border-color 0.2s; }
        .tag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; letter-spacing: 0.4px; text-transform: uppercase; }
        .section-enter { animation: fade-up 0.4s ease-out both; }
        .btn-primary { background: linear-gradient(135deg, var(--accent), var(--accent2)); color: #fff; border: none; padding: 12px 28px; border-radius: 10px; font-size: 15px; font-weight: 600; cursor: pointer; transition: all 0.2s; font-family: inherit; }
        .btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 24px rgba(167,139,250,0.3); }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
        .btn-ghost { background: transparent; color: var(--muted); border: 1px solid var(--border); padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.15s; font-family: inherit; }
        .btn-ghost:hover { color: var(--fg); border-color: var(--muted); }
        .btn-pdf { background: linear-gradient(135deg, #ef4444, #dc2626); color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s; font-family: inherit; }
        .btn-pdf:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(239,68,68,0.3); }
        .btn-upload { background: var(--surface2); color: var(--fg); border: 2px dashed var(--border); padding: 16px 24px; border-radius: 12px; font-size: 14px; font-weight: 500; cursor: pointer; transition: all 0.2s; font-family: inherit; display: flex; align-items: center; gap: 10px; justify-content: center; width: 100%; }
        .btn-upload:hover { border-color: var(--accent); background: var(--accent-dim); }
        .tab { padding: 8px 18px; border-radius: 8px; font-size: 13px; font-weight: 500; cursor: pointer; border: none; background: transparent; color: var(--muted); transition: all 0.15s; font-family: inherit; }
        .tab.active { background: var(--accent-dim); color: var(--accent); }
        .tab:hover:not(.active) { color: var(--fg); }
        .shimmer-bar { height: 14px; border-radius: 7px; background: linear-gradient(90deg, var(--surface2) 25%, var(--border) 50%, var(--surface2) 75%); background-size: 200% 100%; animation: shimmer 1.8s infinite; }
        .file-chip { display: inline-flex; align-items: center; gap: 8px; background: var(--accent-dim); border: 1px solid rgba(167,139,250,0.25); color: var(--accent); padding: 6px 14px; border-radius: 8px; font-size: 13px; font-weight: 500; }
        .file-chip button { background: none; border: none; color: var(--accent); cursor: pointer; display: flex; padding: 2px; border-radius: 4px; }
        .file-chip button:hover { background: rgba(167,139,250,0.2); }
        .divider-text { display: flex; align-items: center; gap: 14px; color: var(--muted); font-size: 12px; font-weight: 500; text-transform: uppercase; letter-spacing: 1px; margin: 16px 0; }
        .divider-text::before, .divider-text::after { content: ''; flex: 1; height: 1px; background: var(--border); }
      `}</style>

      <input ref={fileInputRef} type="file" accept=".docx" onChange={handleFileUpload} style={{ display: "none" }} />

      <div style={{ maxWidth: 820, margin: "0 auto", padding: "40px 20px" }}>
        <div style={{ marginBottom: 36, textAlign: "center" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: "linear-gradient(135deg, var(--accent), var(--accent2))", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icons.Sparkle />
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: "-0.5px" }}>Аналитика встреч</h1>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 14, maxWidth: 520, margin: "0 auto" }}>
            Загрузите .docx или вставьте транскрипт — получите мгновенную ИИ-сводку с задачами, решениями и аналитикой на русском.
          </p>
          <div style={{ marginTop: 16, padding: 12, background: "var(--surface2)", borderRadius: 8, border: "1px solid var(--border)" }}>
            <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>
              🔄 <strong>Демо-режим:</strong> API ключ не настроен. Используйте пример транскрипта для тестирования интерфейса.
            </p>
          </div>
        </div>

        {!summary && (
          <div className="section-enter">
            <div className="card" style={{ marginBottom: 16 }}>
              <button className="btn-upload" onClick={() => fileInputRef.current?.click()} disabled={fileLoading}>
                {fileLoading ? (<><LoadingDots /> Читаю файл…</>) : (<><Icons.Upload /> Загрузить .docx файл</>)}
              </button>
              {uploadedFile && (
                <div style={{ marginTop: 12 }}>
                  <div className="file-chip"><Icons.FileText />{uploadedFile}<button onClick={clearFile} title="Убрать"><Icons.X /></button></div>
                </div>
              )}
              <div className="divider-text">или вставьте текст</div>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}>
                <button className="btn-ghost" onClick={handleLoadSample} style={{ fontSize: 12 }}>Пример транскрипта</button>
              </div>
              <textarea
                ref={textareaRef} value={transcript}
                onChange={(e) => { setTranscript(e.target.value); setUploadedFile(null); }}
                placeholder={"Вставьте транскрипт встречи сюда…\n\nПоддерживаемые форматы:\n• Экспорт из Zoom (с таймстемпами)\n• Копия из чата или заметок\n• Любые заметки с именами участников"}
                style={{
                  width: "100%", minHeight: 200, padding: 16, background: "var(--surface2)",
                  border: "1px solid var(--border)", borderRadius: 10, color: "var(--fg)",
                  fontSize: 13.5, lineHeight: 1.7, resize: "vertical", fontFamily: "'JetBrains Mono', monospace",
                  transition: "border-color 0.2s, box-shadow 0.2s",
                }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
                <span style={{ fontSize: 12, color: "var(--muted)" }}>
                  {transcript.length > 0 ? transcript.split(/\n/).filter(l => l.trim()).length + " строк" : ""}
                </span>
                <button className="btn-primary" onClick={handleSummarize} disabled={!transcript.trim() || loading}>
                  {loading ? (<span style={{ display: "flex", alignItems: "center", gap: 10 }}><LoadingDots /> Анализ…</span>) : (<span style={{ display: "flex", alignItems: "center", gap: 8 }}><Icons.Sparkle /> Сделать сводку</span>)}
                </button>
              </div>
            </div>
            {loading && (
              <div className="card section-enter" style={{ textAlign: "center", padding: 40 }}>
                <div style={{ fontSize: 14, color: "var(--accent)", marginBottom: 20, fontWeight: 500 }}>{loadingMsg}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 400, margin: "0 auto" }}>
                  <div className="shimmer-bar" style={{ width: "100%" }} /><div className="shimmer-bar" style={{ width: "80%" }} /><div className="shimmer-bar" style={{ width: "60%" }} />
                </div>
              </div>
            )}
            {error && (
              <div className="card section-enter" style={{ borderColor: "#ef4444", background: "rgba(239,68,68,0.06)", padding: 16 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span style={{ color: "#ef4444", marginTop: 1 }}><Icons.AlertTriangle /></span>
                  <div><div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>Ошибка</div><div style={{ fontSize: 13, color: "var(--muted)" }}>{error}</div></div>
                </div>
              </div>
            )}
          </div>
        )}

        {summary && (
          <div className="section-enter">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
              <div>
                <h2 style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.3px", marginBottom: 6 }}>
                  {moodEmoji[summary.mood] || "✨"} {summary.title}
                </h2>
                <div style={{ display: "flex", gap: 12, alignItems: "center", color: "var(--muted)", fontSize: 12, flexWrap: "wrap" }}>
                  {summary.duration_estimate && (<span style={{ display: "flex", alignItems: "center", gap: 4 }}><Icons.Clock /> {summary.duration_estimate}</span>)}
                  {summary.participants && (<span style={{ display: "flex", alignItems: "center", gap: 4 }}><Icons.Users /> {summary.participants.length} участн.</span>)}
                  <span className="tag" style={{ background: "var(--accent-dim)", color: "var(--accent)" }}>{moodLabel[summary.mood] || summary.mood}</span>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button className="btn-pdf" onClick={handleDownloadPdf}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}><Icons.Download /> Скачать PDF</span>
                </button>
                <button className="btn-ghost" onClick={handleCopy}>
                  <span style={{ display: "flex", alignItems: "center", gap: 5 }}><Icons.Copy /> {copied ? "Скопировано!" : "Копировать"}</span>
                </button>
                <button className="btn-ghost" onClick={() => { setSummary(null); setError(null); setUploadedFile(null); }}>Новая сводка</button>
              </div>
            </div>

            <div className="card" style={{ marginBottom: 20, borderLeft: "3px solid var(--accent)", paddingLeft: 20 }}>
              <p style={{ fontSize: 14.5, lineHeight: 1.75, color: "var(--fg)", fontStyle: "italic", opacity: 0.92 }}>{summary.summary_paragraph}</p>
            </div>

            <div style={{ display: "flex", gap: 4, marginBottom: 20, background: "var(--surface)", borderRadius: 10, padding: 4, border: "1px solid var(--border)", flexWrap: "wrap" }}>
              {tabs.map((t) => (<button key={t.id} className={"tab" + (activeTab === t.id ? " active" : "")} onClick={() => setActiveTab(t.id)}>{t.label}</button>))}
            </div>

            <div className="section-enter" key={activeTab}>
              {activeTab === "overview" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div className="card">
                    <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14, display: "flex", alignItems: "center", gap: 8 }}><Icons.Flag /> Обсуждаемые темы</h3>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {summary.topics?.map((t, i) => (
                        <div key={i} style={{ padding: 14, background: "var(--surface2)", borderRadius: 10, border: "1px solid var(--border)" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6, flexWrap: "wrap", gap: 8 }}>
                            <span style={{ fontWeight: 600, fontSize: 14 }}>{t.title}</span>
                            <span className="tag" style={{ background: (outcomeColor[t.outcome] || "#6b7280") + "18", color: outcomeColor[t.outcome] || "#6b7280" }}>{outcomeLabel[t.outcome] || t.outcome}</span>
                          </div>
                          <p style={{ fontSize: 13, lineHeight: 1.65, color: "var(--muted)" }}>{t.summary}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  {summary.risks && summary.risks.length > 0 && (
                    <div className="card" style={{ borderColor: "rgba(239,68,68,0.2)" }}>
                      <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 14, display: "flex", alignItems: "center", gap: 8, color: "#f87171" }}><Icons.AlertTriangle /> Риски и проблемы</h3>
                      {summary.risks.map((r, i) => (
                        <div key={i} style={{ padding: 10, background: "rgba(239,68,68,0.04)", borderRadius: 8, marginBottom: i < summary.risks.length - 1 ? 8 : 0, fontSize: 13.5 }}>
                          <span style={{ color: "var(--fg)" }}>{r.risk}</span>
                          <span style={{ color: "var(--muted)", marginLeft: 8, fontSize: 12 }}> — {r.raised_by}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {summary.follow_ups && summary.follow_ups.length > 0 && (
                    <div className="card">
                      <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Требует продолжения</h3>
                      {summary.follow_ups.map((f, i) => (
                        <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 8, fontSize: 13.5, color: "var(--muted)" }}>
                          <span style={{ color: "var(--accent)", marginTop: 2, flexShrink: 0 }}>➡️</span><span>{f}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {activeTab === "actions" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {summary.action_items?.map((a, i) => (
                    <div key={i} className="card card-hover" style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                      <div style={{ width: 22, height: 22, borderRadius: 6, border: "2px solid " + priorityColor[a.priority], display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 }}>
                        <span style={{ fontSize: 9, fontWeight: 800, color: priorityColor[a.priority] }}>{a.priority === "high" ? "!" : a.priority === "medium" ? "—" : "·"}</span>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>{a.task}</div>
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                          <span className="tag" style={{ background: "var(--surface2)", color: "var(--fg)" }}><Icons.Users /> {a.owner}</span>
                          <span className="tag" style={{ background: "var(--surface2)", color: "var(--muted)" }}><Icons.Clock /> {a.deadline}</span>
                          <span className="tag" style={{ background: priorityColor[a.priority] + "18", color: priorityColor[a.priority] }}>{priorityLabel[a.priority] || a.priority}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {activeTab === "decisions" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {summary.decisions?.map((d, i) => (
                    <div key={i} className="card card-hover">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6 }}><span style={{ color: "#22c55e" }}><Icons.Check /></span><span style={{ fontWeight: 600, fontSize: 14 }}>{d.decision}</span></div>
                          <span style={{ fontSize: 12, color: "var(--muted)" }}>Инициатор: {d.made_by}</span>
                        </div>
                        <span className="tag" style={{ background: impactColor[d.impact] + "18", color: impactColor[d.impact] }}>{impactLabel[d.impact] || d.impact} влияние</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {activeTab === "people" && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
                  {summary.participants?.map((p, i) => (
                    <div key={i} className="card card-hover" style={{ position: "relative", overflow: "hidden" }}>
                      <div style={{ position: "absolute", top: 0, right: 0, width: 60, height: 60, background: "radial-gradient(circle at top right, var(--accent-dim), transparent)", borderRadius: "0 14px 0 0" }} />
                      <div style={{
                        width: 40, height: 40, borderRadius: 10,
                        background: "linear-gradient(135deg, " + ["#a78bfa","#818cf8","#f472b6","#34d399","#fbbf24"][i%5] + ", " + ["#818cf8","#6366f1","#ec4899","#10b981","#f59e0b"][i%5] + ")",
                        display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 700, color: "#fff", marginBottom: 12,
                      }}>{p.name.split(" ").map(n => n[0]).join("")}</div>
                      <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 2 }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10 }}>{p.role_guess}</div>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>{p.contributions} выступл.</div>
                      <div style={{ fontSize: 12.5, fontStyle: "italic", color: "var(--fg)", opacity: 0.7, borderTop: "1px solid var(--border)", paddingTop: 10, lineHeight: 1.55 }}>
                        «{p.key_quote}»
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
