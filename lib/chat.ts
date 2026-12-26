"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, getErrorMessage } from "./http";

export const CHAT_MESSAGE_MAX_LENGTH = 1000;

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  status: "streaming" | "done" | "error";
};

export type ChatAudience = "guest" | "candidate" | "recruiter" | "interviewer";

export const CHAT_SUGGESTIONS: Record<ChatAudience, string[]> = {
  guest: [
    "Show me remote React jobs",
    "How do I apply for a job?",
    "What happens after I apply?",
  ],
  candidate: [
    "What is the status of my applications?",
    "Do I have any upcoming interviews?",
    "Which open jobs need React?",
  ],
  recruiter: [
    "Summarise our hiring pipeline",
    "Find candidates with React skills",
    "What interviews are coming up?",
  ],
  interviewer: [
    "What are my upcoming interviews?",
    "How do I submit an evaluation?",
    "Show open jobs",
  ],
};

type SseMessage = { event: string; data: string };

function parseBlock(block: string): SseMessage | null {
  let event = "message";
  const data: string[] = [];
  for (const line of block.split("\n")) {
    if (!line || line.startsWith(":")) continue;
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    const value = colon === -1 ? "" : line.slice(colon + 1).replace(/^ /, "");
    if (field === "event") event = value;
    else if (field === "data") data.push(value);
  }
  return data.length ? { event, data: data.join("\n") } : null;
}

// EventSource cannot be used because the chat endpoint is a POST.
async function* readSse(
  body: ReadableStream<Uint8Array>,
): AsyncGenerator<SseMessage> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer = (buffer + decoder.decode(value, { stream: true })).replace(
        /\r\n/g,
        "\n",
      );
      let boundary = buffer.indexOf("\n\n");
      while (boundary !== -1) {
        const message = parseBlock(buffer.slice(0, boundary));
        buffer = buffer.slice(boundary + 2);
        if (message) yield message;
        boundary = buffer.indexOf("\n\n");
      }
    }
  } finally {
    reader.releaseLock();
  }
}

let idCounter = 0;
const createId = () => `chat-${Date.now()}-${idCounter++}`;

/** State + streaming logic of the chatbot. Keeps the backend sessionId so follow-ups have context. */
export function useChat(signedIn: boolean) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const sessionIdRef = useRef<string | undefined>(undefined);
  const abortRef = useRef<AbortController | null>(null);

  const updateMessage = useCallback(
    (id: string, update: (message: ChatMessage) => ChatMessage) => {
      setMessages((current) =>
        current.map((message) =>
          message.id === id ? update(message) : message,
        ),
      );
    },
    [],
  );

  const send = useCallback(
    async (text: string) => {
      const message = text.trim().slice(0, CHAT_MESSAGE_MAX_LENGTH);
      if (!message || abortRef.current) return;

      const assistantId = createId();
      setMessages((current) => [
        ...current,
        { id: createId(), role: "user", content: message, status: "done" },
        {
          id: assistantId,
          role: "assistant",
          content: "",
          status: "streaming",
        },
      ]);

      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);

      const fail = (reason: string) =>
        updateMessage(assistantId, (m) => ({
          ...m,
          status: "error",
          content: m.content || reason,
        }));

      try {
        const response = await api.stream(
          "/chat",
          { message, sessionId: sessionIdRef.current },
          controller.signal,
          signedIn,
        );
        let finished = false;
        for await (const event of readSse(response.body!)) {
          const data = JSON.parse(event.data) as {
            sessionId?: string;
            text?: string;
            message?: string;
          };
          if (event.event === "session") sessionIdRef.current = data.sessionId;
          else if (event.event === "text")
            updateMessage(assistantId, (m) => ({
              ...m,
              content: m.content + (data.text ?? ""),
            }));
          else if (event.event === "error") {
            fail(data.message ?? "Chat is unavailable right now");
            finished = true;
            break;
          } else if (event.event === "done") {
            finished = true;
            break;
          }
        }
        if (!finished) fail("The answer was interrupted. Please try again.");
        updateMessage(assistantId, (m) =>
          m.status === "streaming" ? { ...m, status: "done" } : m,
        );
      } catch (error) {
        // Stop button: keep what we already have.
        if (controller.signal.aborted)
          updateMessage(assistantId, (m) => ({ ...m, status: "done" }));
        else fail(getErrorMessage(error));
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setIsStreaming(false);
        }
      }
    },
    [signedIn, updateMessage],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    sessionIdRef.current = undefined;
    setIsStreaming(false);
    setMessages([]);
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  return { messages, isStreaming, send, stop, reset };
}
