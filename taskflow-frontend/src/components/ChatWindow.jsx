import React, { useState, useEffect, useRef } from "react";
import { sendMessage, getMessages } from "../services/chatService";
import { getUser } from "../services/authService";

/**
 * ChatWindow component — shows a chat panel for a specific task.
 *
 * Props:
 *   taskId    {number}  - the task to chat about
 *   taskTitle {string}  - shown in the chat header
 *   onClose   {func}    - called when user closes the chat
 */
function ChatWindow({ taskId, taskTitle, onClose }) {
  const [messages, setMessages]   = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading]     = useState(true);
  const [sending, setSending]     = useState(false);
  const [error, setError]         = useState("");

  // Auto-scroll to bottom ref
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  const currentUser = getUser();

  // Load messages when chat opens
  useEffect(() => {
    loadMessages();
    // Poll every 5 seconds for new messages (simple REST approach)
    const interval = setInterval(() => loadMessages(true), 5000);
    return () => clearInterval(interval);
  }, [taskId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Scroll to bottom whenever messages update
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Request browser notification permission when chat opens
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  async function loadMessages(isPolling = false) {
    try {
      const data = await getMessages(taskId);

      // Detect new messages from others and show push notification
      if (isPolling && data.length > 0) {
        setMessages(prev => {
          const prevIds = new Set(prev.map(m => m.id));
          const newMsgs = data.filter(m =>
            !prevIds.has(m.id) &&
            m.senderName !== currentUser?.username &&
            m.senderEmail !== currentUser?.email
          );
          if (newMsgs.length > 0) {
            const last = newMsgs[newMsgs.length - 1];
            if ("Notification" in window && Notification.permission === "granted") {
              const n = new Notification(`💬 ${last.senderName} sent a message`, {
                body: last.content.length > 60 ? last.content.slice(0, 60) + "…" : last.content,
                icon: "/logo192.png",
                tag: `chat-task-${taskId}`,
              });
              n.onclick = () => { window.focus(); n.close(); };
            }
          }
          return data;
        });
      } else {
        setMessages(data);
      }
      setError("");
    } catch {
      setError("Failed to load messages.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSend() {
    const text = newMessage.trim();
    if (!text) return;

    setSending(true);
    setError("");
    try {
      const sent = await sendMessage(taskId, text);
      setMessages(prev => [...prev, sent]);
      setNewMessage("");
      inputRef.current?.focus();
    } catch {
      setError("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  }

  // Send on Enter key (Shift+Enter for new line)
  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function formatTime(timestamp) {
    if (!timestamp) return "";
    return new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatDate(timestamp) {
    if (!timestamp) return "";
    return new Date(timestamp).toLocaleDateString([], {
      day: "numeric",
      month: "short",
    });
  }

  function isMine(msg) {
    return msg.senderEmail === currentUser?.email ||
           msg.senderName  === currentUser?.username;
  }

  return (
    <div className="tf-chat-overlay" role="dialog" aria-label="Chat window">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="tf-chat-header">
        <div className="tf-chat-header-info">
          <i className="bi bi-chat-dots-fill" style={{ color: "#4e8cff", marginRight: 8 }} />
          <div>
            <div className="tf-chat-title">Task Chat</div>
            <div className="tf-chat-subtitle">{taskTitle}</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="tf-chat-live-badge">● Live</span>
          <button
            className="tf-chat-close"
            onClick={onClose}
            aria-label="Close chat"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>
      </div>

      {/* ── Messages Area ────────────────────────────────────────────────── */}
      <div className="tf-chat-messages">
        {loading && (
          <div className="tf-chat-loading">
            <span className="tf-spinner" /> Loading messages…
          </div>
        )}

        {!loading && messages.length === 0 && (
          <div className="tf-chat-empty">
            <i className="bi bi-chat-square-text" style={{ fontSize: 32, color: "#4e8cff" }} />
            <p>No messages yet.</p>
            <p style={{ fontSize: 13, color: "#888" }}>
              Start the conversation about this task!
            </p>
          </div>
        )}

        {messages.map((msg, idx) => {
          const mine = isMine(msg);
          const showDate =
            idx === 0 ||
            formatDate(msg.timestamp) !== formatDate(messages[idx - 1]?.timestamp);

          return (
            <React.Fragment key={msg.id}>
              {/* Date separator */}
              {showDate && (
                <div className="tf-chat-date-sep">
                  <span>{formatDate(msg.timestamp)}</span>
                </div>
              )}

              {/* Message bubble */}
              <div className={`tf-chat-msg ${mine ? "tf-chat-msg-mine" : "tf-chat-msg-other"}`}>
                {/* Sender name (only for others' messages) */}
                {!mine && (
                  <div className="tf-chat-sender">
                    <span className="tf-chat-sender-name">{msg.senderName}</span>
                    <span className={`tf-chat-role-badge tf-role-${msg.senderRole?.toLowerCase()}`}>
                      {msg.senderRole}
                    </span>
                  </div>
                )}

                {/* Message bubble */}
                <div className="tf-chat-bubble">
                  <span className="tf-chat-content">{msg.content}</span>
                  <span className="tf-chat-time">{formatTime(msg.timestamp)}</span>
                </div>
              </div>
            </React.Fragment>
          );
        })}

        {/* Auto-scroll anchor */}
        <div ref={bottomRef} />
      </div>

      {/* ── Error ───────────────────────────────────────────────────────── */}
      {error && (
        <div className="tf-chat-error">
          <i className="bi bi-exclamation-circle" /> {error}
        </div>
      )}

      {/* ── Input Area ───────────────────────────────────────────────────── */}
      <div className="tf-chat-input-area">
        <textarea
          ref={inputRef}
          className="tf-chat-input"
          placeholder="Type a message… (Enter to send, Shift+Enter for new line)"
          value={newMessage}
          onChange={e => setNewMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          maxLength={1000}
          disabled={sending}
        />
        <button
          className="tf-chat-send-btn"
          onClick={handleSend}
          disabled={sending || !newMessage.trim()}
          aria-label="Send message"
        >
          {sending
            ? <span className="tf-spinner" />
            : <i className="bi bi-send-fill" />}
        </button>
      </div>
    </div>
  );
}

export default ChatWindow;
