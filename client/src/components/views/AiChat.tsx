/*************************************************
 * CineCircle
 * AiChat.tsx
 * Created by Sarankumar on 10/01/2025
 * Copyright ©
 *************************************************/

import { FormEvent, useEffect, useRef, useState, KeyboardEvent } from "react";
import {
  Sparkles, X, Send, ChevronDown, RotateCcw, Film,
  Copy, Check, History, MessageSquare, Trash2,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { apiConfigured, apiRequest } from "../../api";
import { IMovie } from "../../entities";
import {
  AiHistoryMessage,
} from "../../redux/service/aiService";
import { useStore } from "../../hooks/useStore";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  pending?: boolean;
  error?: boolean;
  movieContextTitle?: string | null;
}

type PanelView = "chat" | "history";

type AiChatProps = {
  movieContext?: Pick<IMovie, "title" | "year" | "genres" | "director" | "overview">;
};

// ─── Suggested prompts ───────────────────────────────────────────────────────

const SUGGESTIONS = [
  "Recommend a mind-bending thriller",
  "Best Indian regional films to start with",
  "What's a great film for a Friday night?",
  "Underrated sci-fi films from the 2010s",
  "Films like Parasite",
];

const MOVIE_PAGE_SUGGESTIONS = (title: string) => [
  `Why is ${title} considered a classic?`,
  `Films similar to ${title}`,
  `What themes does ${title} explore?`,
  `Who else directed films like ${title}?`,
];

// ─── Date group helper ───────────────────────────────────────────────────────

function dateLabel(iso: string): string {
  if (!iso) return "Earlier";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "Earlier";
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - d.getTime()) / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return d.toLocaleDateString(undefined, { weekday: "long" });
  if (diffDays < 365) return d.toLocaleDateString(undefined, { month: "long", day: "numeric" });
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function timeLabel(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

/** Group a flat message list into date-keyed pairs (user Q + assistant A) */
function groupHistoryByDate(messages: AiHistoryMessage[]) {
  // Build pairs: [user, assistant]
  const pairs: Array<{ user: AiHistoryMessage; assistant: AiHistoryMessage | null }> = [];
  for (let i = 0; i < messages.length; i++) {
    if (messages[i].role === "user") {
      const next = messages[i + 1];
      pairs.push({
        user: messages[i],
        assistant: next?.role === "assistant" ? next : null,
      });
      if (next?.role === "assistant") i++;
    }
  }

  // Group pairs by date label derived from the user message timestamp
  const groups: Array<{ label: string; pairs: typeof pairs }> = [];
  for (const pair of pairs) {
    const label = dateLabel(pair.user.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.pairs.push(pair);
    } else {
      groups.push({ label, pairs: [pair] });
    }
  }

  return groups;
}

// ─── Copy-code button ─────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button className="ai-copy-btn" onClick={copy} aria-label="Copy code">
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

// ─── Markdown renderer ───────────────────────────────────────────────────────

function AiMarkdown({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: ({ children }) => <h1 className="ai-md-h1">{children}</h1>,
        h2: ({ children }) => <h2 className="ai-md-h2">{children}</h2>,
        h3: ({ children }) => <h3 className="ai-md-h3">{children}</h3>,
        p: ({ children }) => <p className="ai-md-p">{children}</p>,
        strong: ({ children }) => <strong className="ai-md-strong">{children}</strong>,
        em: ({ children }) => <em className="ai-md-em">{children}</em>,
        ul: ({ children }) => <ul className="ai-md-ul">{children}</ul>,
        ol: ({ children }) => <ol className="ai-md-ol">{children}</ol>,
        li: ({ children }) => <li className="ai-md-li">{children}</li>,
        blockquote: ({ children }) => (
          <blockquote className="ai-md-blockquote">{children}</blockquote>
        ),
        code: ({ children, className }) => {
          const isBlock = className?.startsWith("language-");
          const text = String(children).replace(/\n$/, "");
          if (isBlock) {
            const lang = className?.replace("language-", "") ?? "";
            return (
              <div className="ai-code-block">
                <div className="ai-code-block-header">
                  <span className="ai-code-lang">{lang}</span>
                  <CopyButton text={text} />
                </div>
                <pre className="ai-code-pre"><code>{text}</code></pre>
              </div>
            );
          }
          return <code className="ai-md-code">{children}</code>;
        },
        pre: ({ children }) => <>{children}</>,
        hr: () => <hr className="ai-md-hr" />,
        a: ({ href, children }) => (
          <a href={href} className="ai-md-link" target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────

export function AiChat({ movieContext }: AiChatProps) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PanelView>("chat");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [isFetchingHistory, setIsFetchingHistory] = useState(false);
  // Raw history from server for the History tab
  const [serverHistory, setServerHistory] = useState<AiHistoryMessage[]>([]);
  const [historyFetchedAt, setHistoryFetchedAt] = useState<number | null>(null);
  const [expandedPairId, setExpandedPairId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { authUser } = useStore();
  const isLoggedIn = Boolean(authUser);

  const suggestions = movieContext?.title
    ? MOVIE_PAGE_SUGGESTIONS(movieContext.title)
    : SUGGESTIONS;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Fetch history from the server and populate both the History tab and the
  // chat message list. Skips if already fetched within the last 30 seconds
  // (prevents redundant calls on rapid tab switches).
  const loadHistory = async () => {
    if (!isLoggedIn || isFetchingHistory) return;
    const now = Date.now();
    if (historyFetchedAt && now - historyFetchedAt < 30_000) return;

    setIsFetchingHistory(true);
    try {
      const res = await apiRequest<{ messages: AiHistoryMessage[] }>("/ai/history");
      const loaded = res.messages;
      setServerHistory(loaded);
      setMessages(
        loaded.map((m) => ({
          id: m._id,
          role: m.role,
          content: m.content,
          movieContextTitle: m.movieContextTitle,
        }))
      );
      setHistoryFetchedAt(Date.now());
    } catch {
      // Non-critical — leave existing state untouched
    } finally {
      setIsFetchingHistory(false);
    }
  };

  // Fetch when the history tab becomes visible
  useEffect(() => {
    if (open && view === "history" && isLoggedIn) {
      loadHistory();
    }
  }, [open, view, isLoggedIn]);

  // Also seed the chat view when the panel first opens on the chat tab
  useEffect(() => {
    if (open && view === "chat" && isLoggedIn && historyFetchedAt === null) {
      loadHistory();
    }
  }, [open, isLoggedIn]);

  useEffect(() => {
    if (open && view === "chat") {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open, view, messages.length]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    // Switch to chat view if the user sends from the history tab's suggestion
    setView("chat");

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
      movieContextTitle: movieContext?.title ?? null,
    };
    const pendingReply: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      pending: true,
    };

    setMessages((prev) => [...prev, userMessage, pendingReply]);
    setInput("");
    setLoading(true);

    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }

    const history = messages
      .filter((m) => !m.pending && !m.error)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const payload: Record<string, unknown> = { message: trimmed, history };
      if (movieContext?.title) {
        payload.movieContext = {
          title: movieContext.title,
          year: movieContext.year,
          genres: movieContext.genres,
          director: movieContext.director,
          overview: movieContext.overview,
        };
      }

      const result = await apiRequest<{ reply: string }>("/ai/chat", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingReply.id ? { ...m, content: result.reply, pending: false } : m
        )
      );

      // Append to local server-history snapshot so the History tab is in sync
      setServerHistory((prev) => [
        ...prev,
        {
          _id: userMessage.id,
          role: "user",
          content: trimmed,
          movieContextTitle: movieContext?.title ?? null,
          createdAt: new Date().toISOString(),
        },
        {
          _id: pendingReply.id,
          role: "assistant",
          content: result.reply,
          movieContextTitle: null,
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      const message = (err as Error).message ?? "Something went wrong. Please try again.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingReply.id ? { ...m, content: message, pending: false, error: true } : m
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    sendMessage(input);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  };

  const [clearing, setClearing] = useState(false);

  const onReset = async () => {
    setMessages([]);
    setServerHistory([]);
    setInput("");
    setExpandedPairId(null);
    setHistoryFetchedAt(null);
    if (isLoggedIn) {
      setClearing(true);
      await apiRequest("/ai/history", { method: "DELETE" }).catch(() => { });
      setClearing(false);
    }
    setTimeout(() => inputRef.current?.focus(), 80);
  };

  const isConfigured = apiConfigured;

  // ─── Sub-renders ─────────────────────────────────────────────────────────

  const render_bubble = () => (
    <button
      className="ai-chat-bubble"
      aria-label="Open CineCircle AI"
      title="Ask CineCircle AI"
      onClick={() => setOpen(true)}
    >
      <Sparkles size={20} />
    </button>
  );

  const render_header = () => (
    <div className="ai-chat-header">
      <div className="ai-chat-title">
        <span className="ai-chat-icon"><Sparkles size={15} /></span>
        <div>
          <strong>CineCircle AI</strong>
          <small>Powered by Groq</small>
        </div>
      </div>
      <div className="ai-chat-header-actions">
        {/* Tab toggles */}
        <button
          className={`ai-tab-btn${view === "chat" ? " active" : ""}`}
          aria-label="Chat"
          title="Chat"
          onClick={() => setView("chat")}
        >
          <MessageSquare size={14} />
        </button>
        <button
          className={`ai-tab-btn${view === "history" ? " active" : ""}`}
          aria-label="History"
          title="History"
          onClick={() => setView("history")}
        >
          <History size={14} />
        </button>
        {/* New conversation / clear (only in chat view with messages) */}
        {view === "chat" && messages.length > 0 && (
          <button
            className="icon-button subtle"
            aria-label="New conversation"
            title="New conversation"
            onClick={onReset}
            disabled={clearing}
          >
            <RotateCcw size={14} />
          </button>
        )}
        <button
          className="icon-button subtle"
          aria-label="Minimise"
          onClick={() => setOpen(false)}
        >
          <ChevronDown size={16} />
        </button>
        <button
          className="icon-button subtle"
          aria-label="Close"
          onClick={() => setOpen(false)}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );

  const render_movie_context_badge = () => {
    if (!movieContext?.title || view === "history") return null;
    return (
      <div className="ai-movie-context">
        <Film size={12} />
        <span>Chatting about <b>{movieContext.title}</b></span>
      </div>
    );
  };

  const render_empty_chat = () => (
    <div className="ai-chat-empty">
      <div className="ai-welcome-icon"><Sparkles size={24} /></div>
      <p className="ai-welcome-title">Your film companion</p>
      <p className="ai-welcome-sub">
        Ask for recommendations, explore themes, compare directors, or discover hidden gems.
      </p>
      {!isConfigured && (
        <p className="ai-not-configured">Connect the backend API to enable AI chat.</p>
      )}
    </div>
  );

  const render_suggestions = () => (
    <div className="ai-suggestions">
      {suggestions.map((s) => (
        <button
          key={s}
          className="ai-suggestion-pill"
          onClick={() => sendMessage(s)}
          disabled={loading || !isConfigured}
        >
          {s}
        </button>
      ))}
    </div>
  );

  const render_chat_messages = () => (
    <div className="ai-chat-messages">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`ai-message ai-message-${msg.role}${msg.error ? " ai-message-error" : ""}`}
        >
          {msg.role === "assistant" && (
            <span className="ai-avatar"><Sparkles size={12} /></span>
          )}
          <div className="ai-message-bubble">
            {msg.pending ? (
              <span className="ai-typing"><span /><span /><span /></span>
            ) : msg.role === "assistant" && !msg.error ? (
              <AiMarkdown content={msg.content} />
            ) : (
              <>
                {msg.movieContextTitle && (
                  <span className="ai-msg-movie-badge">
                    <Film size={10} /> {msg.movieContextTitle}
                  </span>
                )}
                <span className="ai-message-text">{msg.content}</span>
              </>
            )}
          </div>
        </div>
      ))}
      <div ref={messagesEndRef} />
    </div>
  );

  const render_history = () => {
    if (!isLoggedIn) {
      return (
        <div className="ai-history-empty">
          <History size={28} />
          <p>Sign in to see your chat history.</p>
        </div>
      );
    }

    if (isFetchingHistory) {
      return (
        <div className="ai-history-loading">
          <span className="ai-typing"><span /><span /><span /></span>
          <p>Loading history…</p>
        </div>
      );
    }

    const groups = groupHistoryByDate(serverHistory);

    if (groups.length === 0) {
      return (
        <div className="ai-history-empty">
          <History size={28} />
          <p>No chat history yet.</p>
          <p className="ai-history-empty-sub">Your conversations will appear here.</p>
        </div>
      );
    }

    return (
      <div className="ai-history-list">
        {/* Clear all button */}
        <div className="ai-history-toolbar">
          <span className="ai-history-count">
            {serverHistory.filter((m) => m.role === "user").length} messages
          </span>
          <button
            className="ai-history-clear-btn"
            onClick={onReset}
            disabled={clearing}
            aria-label="Clear all history"
          >
            <Trash2 size={12} />
            {clearing ? "Clearing…" : "Clear all"}
          </button>
        </div>

        {groups.map((group) => (
          <div key={group.label} className="ai-history-group">
            <div className="ai-history-date-label">{group.label}</div>
            {group.pairs.map((pair) => {
              const pairId = pair.user._id;
              const isExpanded = expandedPairId === pairId;
              const preview = pair.assistant?.content
                ? pair.assistant.content.replace(/[#*`>]/g, "").slice(0, 90).trimEnd() +
                (pair.assistant.content.length > 90 ? "…" : "")
                : null;

              return (
                <div
                  key={pairId}
                  className={`ai-history-item${isExpanded ? " expanded" : ""}`}
                >
                  {/* Collapsed header — always visible */}
                  <button
                    className="ai-history-item-header"
                    onClick={() => setExpandedPairId(isExpanded ? null : pairId)}
                    aria-expanded={isExpanded}
                  >
                    <div className="ai-history-item-left">
                      {pair.user.movieContextTitle && (
                        <span className="ai-history-movie-badge">
                          <Film size={9} /> {pair.user.movieContextTitle}
                        </span>
                      )}
                      <span className="ai-history-question">{pair.user.content}</span>
                      {preview && !isExpanded && (
                        <span className="ai-history-preview">{preview}</span>
                      )}
                    </div>
                    <span className="ai-history-time">{timeLabel(pair.user.createdAt)}</span>
                  </button>

                  {/* Expanded — show full assistant reply */}
                  {isExpanded && pair.assistant && (
                    <div className="ai-history-reply">
                      <span className="ai-history-reply-icon"><Sparkles size={11} /></span>
                      <div className="ai-history-reply-body">
                        <AiMarkdown content={pair.assistant.content} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  };

  const render_input = () => (
    <form className="ai-chat-input-row" onSubmit={onSubmit}>
      <div className="ai-input-wrap">
        <textarea
          ref={inputRef}
          className="ai-chat-input"
          value={input}
          onChange={onInputChange}
          onKeyDown={onKeyDown}
          placeholder={
            isConfigured ? "Ask about any film…  Shift+Enter for new line" : "API not configured"
          }
          disabled={loading || !isConfigured}
          maxLength={1000}
          autoComplete="off"
          rows={1}
          aria-label="Message CineCircle AI"
        />
      </div>
      <button
        className="ai-send-button"
        type="submit"
        disabled={loading || !input.trim() || !isConfigured}
        aria-label="Send message"
      >
        <Send size={15} />
      </button>
    </form>
  );

  return (
    <>
      {!open && render_bubble()}
      {open && (
        <div className="ai-chat-panel" role="dialog" aria-label="CineCircle AI Chat">
          {render_header()}
          {render_movie_context_badge()}

          {view === "chat" ? (
            <>
              <div className="ai-chat-body">
                {messages.length === 0 ? render_empty_chat() : render_chat_messages()}
              </div>
              {messages.length === 0 && render_suggestions()}
              {render_input()}
            </>
          ) : (
            <div className="ai-chat-body ai-history-body">
              {render_history()}
            </div>
          )}
        </div>
      )}
    </>
  );
}
