"use client";
import { useEffect, useId, useRef, useState } from "react";
import {
  MessageCircle,
  RotateCcw,
  SendHorizontal,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { ChatBubble } from "@/components/chat/chat-message";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useUser } from "@/lib/auth";
import {
  CHAT_MESSAGE_MAX_LENGTH,
  CHAT_SUGGESTIONS,
  useChat,
  type ChatAudience,
} from "@/lib/chat";
import { useActiveOrganization } from "@/lib/organizations";

// Floating assistant for every page. It does not block the page (not a modal).
export function ChatWidget() {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const { user, ready } = useUser();
  const isStaff = !!user && user.role !== "candidate";
  // Sends x-organization-id for staff, so answers match the organization they are working in.
  const organization = useActiveOrganization({ enabled: open && isStaff });
  const audience: ChatAudience = !user
    ? "guest"
    : !isStaff
      ? "candidate"
      : user.backendRole === "INTERVIEWER"
        ? "interviewer"
        : "recruiter";

  const { messages, isStreaming, send, stop, reset } = useChat(!!user);
  const busy = !ready || (isStaff && organization.loading);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // History is per user and per organization: start clean when either changes.
  const identity = `${user?.id ?? "guest"}:${organization.active?.id ?? ""}`;
  const previousIdentity = useRef(identity);
  useEffect(() => {
    const [previousUser, previousOrg] = previousIdentity.current.split(":");
    const [currentUser, currentOrg] = identity.split(":");
    previousIdentity.current = identity;
    if (
      previousUser !== currentUser ||
      (previousOrg && currentOrg && previousOrg !== currentOrg)
    )
      reset();
  }, [identity, reset]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const submit = (text: string) => {
    if (!text.trim() || isStreaming || busy) return;
    void send(text);
    setDraft("");
  };

  return (
    <>
      {open && (
        <section
          id={panelId}
          aria-label="HireFlow Assistant chat"
          className="fixed inset-x-3 bottom-20 z-50 flex h-[min(34rem,calc(100svh-7rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-xl sm:inset-x-auto sm:right-5 sm:w-96"
        >
          <header className="flex items-center gap-2 border-b px-4 py-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">HireFlow Assistant</p>
              <p className="truncate text-xs text-muted-foreground">
                AI can make mistakes. Check important details.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={reset}
              disabled={!messages.length}
              aria-label="Start a new chat"
              title="New chat"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
            >
              <X className="h-4 w-4" />
            </Button>
          </header>

          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
            aria-live="polite"
          >
            {!messages.length ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Hi! I can help with jobs, applications and how HireFlow works.
                  Try one of these:
                </p>
                <ul className="flex flex-col items-start gap-2">
                  {CHAT_SUGGESTIONS[audience].map((suggestion) => (
                    <li key={suggestion}>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => submit(suggestion)}
                        className="rounded-xl border px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {suggestion}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              messages.map((message) => (
                <ChatBubble key={message.id} message={message} />
              ))
            )}
          </div>

          <form
            className="flex items-end gap-2 border-t p-3"
            onSubmit={(event) => {
              event.preventDefault();
              submit(draft);
            }}
          >
            <Textarea
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                // Enter sends, Shift+Enter adds a new line
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  submit(draft);
                }
              }}
              rows={1}
              maxLength={CHAT_MESSAGE_MAX_LENGTH}
              placeholder="Type a message…"
              aria-label="Message"
              className="max-h-28 min-h-10 resize-none"
            />
            {isStreaming ? (
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={stop}
                aria-label="Stop generating"
              >
                <Square className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                disabled={!draft.trim() || busy}
                aria-label="Send message"
              >
                <SendHorizontal className="h-4 w-4" />
              </Button>
            )}
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? "Close chat" : "Open chat assistant"}
        className="fixed bottom-4 right-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:bottom-5 sm:right-5"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageCircle className="h-5 w-5" />
        )}
      </button>
    </>
  );
}
