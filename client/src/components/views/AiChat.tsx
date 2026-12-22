/*************************************************
 * CineCircle
 * AiChat.tsx
 * Created by Sarankumar on 10/01/2025
 * Copyright ©
 *************************************************/

import { FormEvent, useEffect, useRef, useState, KeyboardEvent } from "react";
import { Sparkles, X, Send, ChevronDown, RotateCcw, Film, Copy, Check } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { apiConfigured, apiRequest } from "../../api";
import { IMovie } from "../../entities";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  pending?: boolean;
  error?: boolean;
}

type AiChatProps = {
  /** Optional movie context — when provided the AI is primed about the film */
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
        // Headings
        h1: ({ children }) => <h1 className="ai-md-h1">{children}</h1>,
        h2: ({ children }) => <h2 className="ai-md-h2">{children}</h2>,
        h3: ({ children }) => <h3 className="ai-md-h3">{children}</h3>,
        // Paragraph — suppress default <p> margins inside bubbles
        p: ({ children }) => <p className="ai-md-p">{children}</p>,
        // Bold and italic
        strong: ({ children }) => <strong className="ai-md-strong">{children}</strong>,
        em: ({ children }) => <em className="ai-md-em">{children}</em>,
        // Lists
        ul: ({ children }) => <ul className="ai-md-ul">{children}</ul>,
        ol: ({ children }) => <ol className="ai-md-ol">{children}</ol>,
        li: ({ children }) => <li className="ai-md-li">{children}</li>,
        // Blockquote
        blockquote: ({ children }) => (
          <blockquote className="ai-md-blockquote">{children}</blockquote>
        ),
        // Inline code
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
        // Pre — handled by code above, suppress default styling
        pre: ({ children }) => <>{children}</>,
        // Horizontal rule
        hr: () => <hr className="ai-md-hr" />,
        // Links — open in new tab safely
        a: ({ href, children }) => (
          <a
            href={href}
            className="ai-md-link"
            target="_blank"
            rel="noopener noreferrer"
          >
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
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const suggestions = movieContext?.title
    ? MOVIE_PAGE_SUGGESTIONS(movieContext.title)
    : SUGGESTIONS;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (open) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open, messages.length]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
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

    // Resize textarea back to single line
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
          m.id === pendingReply.id
            ? { ...m, content: result.reply, pending: false }
            : m
        )
      );
    } catch (err) {
      const message = (err as Error).message ?? "Something went wrong. Please try again.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingReply.id
            ? { ...m, content: message, pending: false, error: true }
            : m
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

  // Send on Enter, newline on Shift+Enter
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  // Auto-grow textarea
  const onInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
  };

  const onReset = () => {
    setMessages([]);
    setInput("");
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
        {messages.length > 0 && (
          <button
            className="icon-button subtle"
            aria-label="Clear conversation"
            title="New conversation"
            onClick={onReset}
          >
            <RotateCcw size={14} />
          </button>
        )}
        <button
          className="icon-button subtle"
          aria-label="Minimise chat"
          onClick={() => setOpen(false)}
        >
          <ChevronDown size={16} />
        </button>
        <button
          className="icon-button subtle"
          aria-label="Close chat"
          onClick={() => setOpen(false)}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );

  const render_movie_context_badge = () => {
    if (!movieContext?.title) return null;
    return (
      <div className="ai-movie-context">
        <Film size={12} />
        <span>Chatting about <b>{movieContext.title}</b></span>
      </div>
    );
  };

  const render_empty = () => (
    <div className="ai-chat-empty">
      <div className="ai-welcome-icon"><Sparkles size={24} /></div>
      <p className="ai-welcome-title">Your film companion</p>
      <p className="ai-welcome-sub">
        Ask for recommendations, explore themes, compare directors, or discover hidden gems.
      </p>
      {!isConfigured && (
        <p className="ai-not-configured">
          Connect the backend API to enable AI chat.
        </p>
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

  const render_messages = () => (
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
              <span className="ai-typing">
                <span /><span /><span />
              </span>
            ) : msg.role === "assistant" && !msg.error ? (
              <AiMarkdown content={msg.content} />
            ) : (
              <span className="ai-message-text">{msg.content}</span>
            )}
          </div>
        </div>
      ))}
      <div ref={messagesEndRef} />
    </div>
  );

  const render_input = () => (
    <form className="ai-chat-input-row" onSubmit={onSubmit}>
      <div className="ai-input-wrap">
        <textarea
          ref={inputRef}
          className="ai-chat-input"
          value={input}
          onChange={onInputChange}
          onKeyDown={onKeyDown}
          placeholder={isConfigured ? "Ask about any film…  Shift+Enter for new line" : "API not configured"}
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
          <div className="ai-chat-body">
            {messages.length === 0 ? render_empty() : render_messages()}
          </div>
          {messages.length === 0 && render_suggestions()}
          {render_input()}
        </div>
      )}
    </>
  );
}
