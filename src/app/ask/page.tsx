"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import { EditorialShell } from "@/components/EditorialShell";
import { ASK_EMAIL, PRIMARY_SOURCE_URL } from "@/lib/constants";

interface RAGSource {
  text: string;
  section_header: string;
  section_anchor: string;
  episode_title: string;
  episode_id: string;
  show: string;
  date_published: string | null;
  audio_url: string | null;
  score: number;
  url?: string | null;
}

interface RAGResponse {
  answer: string;
  sources: RAGSource[];
  query: string;
}

interface EmailMessage {
  id: number;
  from: string;
  to: string;
  subject: string;
  body: string;
  date: string;
  sources?: RAGSource[];
  isUser: boolean;
}

const SAMPLE_QUESTIONS = [
  "What does Ray Peat say about thyroid and metabolism?",
  "How does serotonin affect the body?",
  "What are Ray Peat's views on aspirin?",
  "How does Ray Peat describe estrogen dominance?",
];

const THINKING_PHRASES = [
  "Consulting the archives...",
  "Searching interview transcripts...",
  "Cross-referencing newsletters...",
  "Checking bioenergetic pathways...",
  "Drafting cited reply...",
];

const WELCOME_EMAIL: EmailMessage = {
  id: 0,
  from: ASK_EMAIL,
  to: "reader@raypeat.wiki",
  subject: "Welcome to Ask Peat Mail",
  date: "Archive Desk",
  isUser: false,
  body: [
    "Write any physiological or dietary question in the compose pane, enter your email in **From**, and press **Send Message**.",
    "Replies are synthesized directly from Ray Peat's interviews, newsletters, and articles, with clickable primary source attachments included below each answer.",
    "Need quick starting points? Pick any sample topic on the left to load a draft right away.",
  ].join("\n\n"),
};

function formatEmailDate(): string {
  return new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export default function AskPeatPage() {
  const [emails, setEmails] = useState<EmailMessage[]>([WELCOME_EMAIL]);
  const [userEmail, setUserEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedEmail, setSelectedEmail] = useState<EmailMessage | null>(WELCOME_EMAIL);
  const [view, setView] = useState<"compose" | "read">("compose");
  const [folderFilter, setFolderFilter] = useState<"inbox" | "sent" | "all">("inbox");
  const [thinkingPhrase, setThinkingPhrase] = useState(THINKING_PHRASES[0]);
  const emailIdRef = useRef(0);

  useEffect(() => {
    const saved = localStorage.getItem("askpeat_email");
    if (saved) setUserEmail(saved);
  }, []);

  useEffect(() => {
    if (!isLoading) return;
    const interval = setInterval(() => {
      setThinkingPhrase((prev) => {
        const idx = THINKING_PHRASES.indexOf(prev);
        return THINKING_PHRASES[(idx + 1) % THINKING_PHRASES.length];
      });
    }, 2000);
    return () => clearInterval(interval);
  }, [isLoading]);

  const replies = useMemo(() => emails.filter((e) => !e.isUser), [emails]);

  const visibleMessages = useMemo(() => {
    if (folderFilter === "inbox") return emails.filter((e) => !e.isUser);
    if (folderFilter === "sent") return emails.filter((e) => e.isUser);
    return emails;
  }, [emails, folderFilter]);

  const persistEmailIfValid = (val: string) => {
    const trimmed = val.trim();
    if (isValidEmail(trimmed)) {
      localStorage.setItem("askpeat_email", trimmed);
      return true;
    }
    return false;
  };

  const resetDraft = () => {
    setSubject("");
    setBody("");
    setError(null);
  };

  const handleSend = async () => {
    if (isLoading) return;
    const trimmedEmail = userEmail.trim();
    const trimmedBody = body.trim();
    const trimmedSubject = subject.trim() || "Question for Dr. Peat";

    if (!isValidEmail(trimmedEmail)) {
      setError("Enter a valid email address in the From field before sending.");
      return;
    }
    if (!trimmedBody) {
      setError("Write a question in the message body before sending.");
      return;
    }

    localStorage.setItem("askpeat_email", trimmedEmail);
    setError(null);

    const sentEmail: EmailMessage = {
      id: ++emailIdRef.current,
      from: trimmedEmail,
      to: ASK_EMAIL,
      subject: trimmedSubject,
      body: trimmedBody,
      date: formatEmailDate(),
      isUser: true,
    };

    setEmails((prev) => [sentEmail, ...prev]);
    setSubject("");
    setBody("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-User-Email": trimmedEmail,
        },
        body: JSON.stringify({ question: trimmedBody, limit: 12 }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Failed to get response");
      }

      const data: RAGResponse = await response.json();

      const replyEmail: EmailMessage = {
        id: ++emailIdRef.current,
        from: ASK_EMAIL,
        to: trimmedEmail,
        subject: `Re: ${trimmedSubject}`,
        body: data.answer,
        date: formatEmailDate(),
        sources: data.sources,
        isUser: false,
      };

      setEmails((prev) => [replyEmail, ...prev]);
      setSelectedEmail(replyEmail);
      setFolderFilter("inbox");
      setView("read");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <EditorialShell>
      <div className="w-full max-w-[1440px] px-5 py-6 sm:px-8 xl:px-10">
        {/* Compact Swiss Header */}
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="editorial-h1 text-[#141413]">Ask Peat Mail</h1>
            <p className="mt-1 font-body text-sm text-[#45433e]">
              Compose questions to the Ray Peat archive and inspect cited transcript and article
              sources.
            </p>
          </div>
          <a
            href={`mailto:${ASK_EMAIL}`}
            className="font-body text-xs font-medium text-[#1d3557] hover:underline"
          >
            {ASK_EMAIL}
          </a>
        </div>

        {/* Tactile Windows 95 Email Client Window */}
        <div className="win-window overflow-hidden">
          {/* 1. Titlebar */}
          <div className="win-titlebar">
            <div className="flex min-w-0 items-center gap-2">
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect
                  x="1.5"
                  y="3.5"
                  width="13"
                  height="9"
                  fill="#faf8f4"
                  stroke="#e6bc3a"
                  strokeWidth="1.1"
                />
                <path
                  d="M2 4L8 9L14 4"
                  stroke="#1d3557"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="truncate">
                Ray Peat Mail: {ASK_EMAIL}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setView("read")}
                aria-label="View inbox"
                title="View Inbox"
                className="win-ctrl"
              >
                _
              </button>
              <button
                type="button"
                onClick={() => setView("compose")}
                aria-label="New message"
                title="New Message"
                className="win-ctrl"
              >
                □
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDraft();
                  setView("compose");
                }}
                aria-label="Reset draft"
                title="Reset Draft"
                className="win-ctrl"
              >
                ×
              </button>
            </div>
          </div>

          {/* 2. Classic Menu Strip */}
          <div className="flex flex-wrap items-center gap-4 border-b border-[#c5bfb2] bg-[#e8e4da] px-3 py-1 font-body text-xs text-[#45433e]">
            <button
              type="button"
              onClick={() => setView("compose")}
              className="cursor-pointer hover:text-[#141413] hover:underline"
            >
              Compose
            </button>
            <button
              type="button"
              onClick={() => {
                setFolderFilter("inbox");
                if (!selectedEmail && replies[0]) setSelectedEmail(replies[0]);
                setView("read");
              }}
              className="cursor-pointer hover:text-[#141413] hover:underline"
            >
              Inbox
            </button>
            <Link href="/" className="hover:text-[#141413] hover:underline">
              Encyclopedia
            </Link>
            <Link href="/book" className="hover:text-[#141413] hover:underline">
              Book
            </Link>
            <Link href="/bonus" className="hover:text-[#141413] hover:underline">
              Reader Bonus
            </Link>
          </div>

          {/* 3. Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#b8b2a4] bg-[#f0ece2] px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setView("compose")}
                className={
                  view === "compose"
                    ? "win-btn-navy px-3 py-1.5 text-xs font-semibold"
                    : "win-btn px-3 py-1.5 text-xs font-medium"
                }
              >
                New Message
              </button>
              <button
                type="button"
                onClick={() => {
                  setFolderFilter("inbox");
                  if (!selectedEmail && replies[0]) setSelectedEmail(replies[0]);
                  setView("read");
                }}
                className={
                  view === "read"
                    ? "win-btn-navy px-3 py-1.5 text-xs font-semibold tabular-nums"
                    : "win-btn px-3 py-1.5 text-xs font-medium tabular-nums"
                }
              >
                Inbox ({replies.length})
              </button>
              {view === "compose" ? (
                <button
                  type="button"
                  onClick={resetDraft}
                  className="win-btn px-3 py-1.5 text-xs text-[#45433e]"
                >
                  Clear Draft
                </button>
              ) : null}
            </div>

            <div className="font-body text-xs text-[#6e6a62]">
              Archive search with primary citations
            </div>
          </div>

          {/* 4. Two-Pane Outlook / Eudora Desktop Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
            {/* Left Pane: Folder Tabs + Recessed Message List + Quick Starters */}
            <aside className="flex flex-col gap-3 border-b border-[#b8b2a4] bg-[#e8e4da] p-3 lg:col-span-4 lg:border-b-0 lg:border-r">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { key: "inbox", label: `Inbox (${replies.length})` },
                    { key: "sent", label: `Sent (${emails.filter((e) => e.isUser).length})` },
                    { key: "all", label: `All (${emails.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFolderFilter(tab.key)}
                    className={
                      folderFilter === tab.key
                        ? "win-btn-navy px-2.5 py-1 text-xs font-semibold tabular-nums"
                        : "win-btn px-2.5 py-1 text-xs tabular-nums"
                    }
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Recessed Message List */}
              <div className="win-sunken flex-1 max-h-[260px] lg:max-h-[310px] overflow-y-auto divide-y divide-[#e8e4da]">
                {visibleMessages.length === 0 ? (
                  <div className="p-3 font-body text-xs text-[#6e6a62]">
                    No messages in this folder yet.
                  </div>
                ) : (
                  visibleMessages.map((msg) => {
                    const isSelected = view === "read" && selectedEmail?.id === msg.id;
                    return (
                      <button
                        key={msg.id}
                        type="button"
                        onClick={() => {
                          setSelectedEmail(msg);
                          setView("read");
                        }}
                        className={
                          isSelected
                            ? "block w-full cursor-pointer bg-[#1d3557] px-3 py-2.5 text-left text-[#faf8f4]"
                            : "block w-full cursor-pointer bg-white px-3 py-2.5 text-left text-[#141413] hover:bg-[#f0ece2]"
                        }
                      >
                        <div className="flex items-center justify-between gap-2 font-body text-[11px] tabular-nums">
                          <span
                            className={
                              isSelected ? "font-semibold text-[#faf8f4]" : "font-semibold text-[#1d3557]"
                            }
                          >
                            {msg.isUser ? `To: ${msg.to}` : msg.from}
                          </span>
                          <span
                            className={
                              isSelected ? "text-[#faf8f4]/75" : "text-[#6e6a62]"
                            }
                          >
                            {msg.date}
                          </span>
                        </div>
                        <div
                          className={
                            isSelected
                              ? "mt-0.5 truncate font-body text-xs font-medium text-[#faf8f4]"
                              : "mt-0.5 truncate font-body text-xs font-medium text-[#141413]"
                          }
                        >
                          {msg.subject}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Starter Questions Box */}
              <div className="space-y-1.5 pt-1">
                <div className="font-body text-[11px] font-semibold uppercase tracking-wider text-[#45433e]">
                  Sample Questions
                </div>
                <div className="space-y-1.5">
                  {SAMPLE_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => {
                        setSubject(q);
                        setBody(q);
                        setError(null);
                        setView("compose");
                      }}
                      className="win-btn w-full justify-start px-2.5 py-1.5 text-left font-body text-xs leading-4 text-[#141413]"
                    >
                      <span className="truncate">{q}</span>
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Right Pane: Compose Editor OR Read Email + Source Attachments */}
            <section className="flex flex-col bg-[#f0ece2] p-4 sm:p-5 lg:col-span-8">
              {view === "compose" ? (
                <div className="flex flex-1 flex-col">
                  {/* Structured Header Rows */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[72px_1fr]">
                      <span className="font-body text-xs font-semibold text-[#45433e]">
                        To:
                      </span>
                      <div className="win-sunken-warm px-3 py-1.5 font-body text-xs font-medium text-[#1d3557]">
                        {ASK_EMAIL}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[72px_1fr]">
                      <label
                        htmlFor="ask-from-email"
                        className="font-body text-xs font-semibold text-[#45433e]"
                      >
                        From:
                      </label>
                      <input
                        id="ask-from-email"
                        type="email"
                        value={userEmail}
                        onChange={(e) => {
                          setUserEmail(e.target.value);
                          if (error) setError(null);
                        }}
                        onBlur={() => persistEmailIfValid(userEmail)}
                        placeholder="you@email.com (required to send)"
                        className="win-sunken h-9 w-full px-3 font-body text-xs text-[#141413] placeholder:text-[#6e6a62]"
                      />
                    </div>

                    <div className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-[72px_1fr]">
                      <label
                        htmlFor="ask-subject"
                        className="font-body text-xs font-semibold text-[#45433e]"
                      >
                        Subject:
                      </label>
                      <input
                        id="ask-subject"
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Question about thyroid, sugar, PUFA..."
                        className="win-sunken h-9 w-full px-3 font-body text-xs text-[#141413] placeholder:text-[#6e6a62]"
                      />
                    </div>
                  </div>

                  {/* Message Composer Well */}
                  <div className="mt-3 flex flex-1 flex-col">
                    <label htmlFor="ask-body" className="sr-only">
                      Message body
                    </label>
                    <textarea
                      id="ask-body"
                      value={body}
                      onChange={(e) => {
                        setBody(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Write your question for Dr. Peat's published archive..."
                      rows={9}
                      className="win-sunken min-h-[240px] w-full flex-1 resize-y p-3.5 font-body text-sm leading-6 text-[#141413] placeholder:text-[#6e6a62]"
                    />
                  </div>

                  {/* Bottom Send Bar */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {error ? (
                        <p className="font-body text-xs font-medium text-[#dc2626]">{error}</p>
                      ) : (
                        <p className="font-body text-xs text-[#6e6a62]">
                          Answers return right here in your Inbox with source links.
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={resetDraft}
                        className="win-btn px-3.5 py-2 text-xs font-medium"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={handleSend}
                        disabled={isLoading}
                        className="win-btn-navy px-5 py-2 text-xs font-semibold sm:text-sm"
                      >
                        {isLoading ? thinkingPhrase : "Send Message"}
                      </button>
                    </div>
                  </div>
                </div>
              ) : selectedEmail ? (
                <div className="flex flex-1 flex-col">
                  {/* Email Envelope Header */}
                  <div className="win-sunken-warm p-3.5 space-y-1 font-body text-xs">
                    <div className="flex flex-wrap justify-between gap-2 text-[#6e6a62] tabular-nums">
                      <span>
                        <strong className="text-[#45433e]">From:</strong> {selectedEmail.from}
                      </span>
                      <span>{selectedEmail.date}</span>
                    </div>
                    <div className="text-[#6e6a62]">
                      <strong className="text-[#45433e]">To:</strong> {selectedEmail.to}
                    </div>
                    <h2 className="pt-1 font-serif text-xl font-medium leading-7 text-[#141413]">
                      {selectedEmail.subject}
                    </h2>
                  </div>

                  {/* Message Body Well */}
                  <div className="win-sunken mt-3 flex-1 overflow-y-auto p-5">
                    <div className="article-body prose">
                      {selectedEmail.isUser ? (
                        <p className="whitespace-pre-wrap">{selectedEmail.body}</p>
                      ) : (
                        <ReactMarkdown>{selectedEmail.body}</ReactMarkdown>
                      )}
                    </div>
                  </div>

                  {/* Source Attachments */}
                  {selectedEmail.sources && selectedEmail.sources.length > 0 ? (
                    <div className="mt-4 space-y-2">
                      <div className="font-body text-xs font-semibold uppercase tracking-wider text-[#45433e]">
                        Attachments · Primary Sources ({Math.min(6, selectedEmail.sources.length)})
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                        {selectedEmail.sources.slice(0, 6).map((source, j) => {
                          const href =
                            source.url ||
                            (source.episode_id ? `/episode/${source.episode_id}` : null);
                          return href ? (
                            <Link
                              key={j}
                              href={href}
                              className="win-panel group block p-3 transition-colors hover:bg-[#f0ece2]"
                            >
                              <div className="truncate font-body text-xs font-semibold text-[#141413] group-hover:text-[#1d3557] group-hover:underline">
                                {source.episode_title}
                              </div>
                              <div className="mt-0.5 truncate font-body text-[11px] text-[#6e6a62]">
                                {source.section_header} · {source.show}
                              </div>
                            </Link>
                          ) : (
                            <div key={j} className="win-panel p-3">
                              <div className="truncate font-body text-xs font-semibold text-[#141413]">
                                {source.episode_title}
                              </div>
                              <div className="mt-0.5 truncate font-body text-[11px] text-[#6e6a62]">
                                {source.section_header} · {source.show}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setView("compose")}
                      className="win-btn-navy px-4 py-2 text-xs font-semibold"
                    >
                      Reply / Ask Another Question
                    </button>
                  </div>
                </div>
              ) : (
                <div className="win-sunken flex flex-1 items-center justify-center p-8 font-body text-sm text-[#6e6a62]">
                  Select a message from your Inbox or write a new question.
                </div>
              )}
            </section>
          </div>

          {/* 5. Classic 3-Cell Recessed Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ffffff] bg-[#e8e4da] px-2.5 py-1.5 font-body text-xs text-[#45433e] tabular-nums">
            <div className="win-status-cell min-w-[180px] flex-1">
              {isLoading ? thinkingPhrase : "Ready"}
            </div>
            <div className="win-status-cell">
              {emails.length} message{emails.length === 1 ? "" : "s"}
            </div>
            <div className="win-status-cell flex items-center gap-1.5">
              <span className="inline-block h-2 w-2 rounded-full bg-[#0d9488]" />
              <span>Connected: Ray Peat Archive</span>
            </div>
          </div>
        </div>

        {/* Concise Disclaimer */}
        <p className="mt-4 font-body text-xs leading-5 text-[#6e6a62]">
          Independent research tool over the published writings and interviews of Raymond Peat, PhD
          (1936-2022). Not Ray Peat, not affiliated with his estate, and not medical advice. Primary
          sources:{" "}
          <a
            href={PRIMARY_SOURCE_URL}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:text-[#141413]"
          >
            RayPeat.com
          </a>
          .
        </p>
      </div>
    </EditorialShell>
  );
}
