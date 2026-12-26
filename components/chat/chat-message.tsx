import { TriangleAlert } from "lucide-react";
import type { ChatMessage } from "@/lib/chat";
import { cn } from "@/lib/utils";
import { ChatMarkdown } from "./chat-markdown";

function TypingDots() {
  return (
    <span role="status" aria-label="Assistant is typing" className="flex items-center gap-1 py-1">
      {[0, 1, 2].map((dot) => (
        <span key={dot} className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted-foreground" style={{ animationDelay: `${dot * 150}ms` }} />
      ))}
    </span>
  );
}

export function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const isError = message.status === "error";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
          isUser ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted text-foreground",
          isError && "bg-destructive/10 text-destructive",
        )}
      >
        {message.status === "streaming" && !message.content ? (
          <TypingDots />
        ) : isUser ? (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : isError ? (
          <p className="flex items-start gap-2">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="break-words">{message.content}</span>
          </p>
        ) : (
          <ChatMarkdown content={message.content} />
        )}
      </div>
    </div>
  );
}
