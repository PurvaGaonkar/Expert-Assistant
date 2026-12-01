"use client";

import {
  type ChangeEvent,
  type FormEvent,
  useRef,
  useState,
} from "react";
import {
  Bot,
  Info,
  Loader2,
  Paperclip,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachmentName?: string;
  createdAt: string;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setSelectedFile(file);
    setNotice(null);
  }

  function handleClearFile() {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function handleSubmitMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSending) return;

    const trimmed = input.trim();
    if (!trimmed && !selectedFile) return;

    setIsSending(true);
    setNotice(null);

    const newMessage: ChatMessage = {
      id: `${Date.now()}-${messages.length}`,
      role: "user",
      content: trimmed || "Attached a file.",
      attachmentName: selectedFile?.name,
      createdAt: new Date().toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, newMessage]);
    setInput("");
    handleClearFile();
    setNotice(
      "Frontend shell only: message added locally. No AI backend endpoint is connected yet."
    );
    setIsSending(false);
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8">
      <Card className="flex min-h-[70vh] flex-col">
        <CardHeader className="border-b">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                <span>AI Assistant</span>
              </CardTitle>
              <CardDescription>
                Chat interface shell ready for backend AI integration.
              </CardDescription>
            </div>
            <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              UI Shell
            </span>
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
          <div
            aria-label="Conversation history"
            className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1"
          >
            {messages.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed px-6 py-12 text-center">
                <Bot
                  className="mb-3 size-9 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">
                  Welcome to Expert Assistant Chat
                </p>
                <p className="mt-1 max-w-md text-xs text-muted-foreground">
                  Start typing a message below or attach a file to preview the
                  conversation layout. AI responses will appear once a backend
                  chat endpoint is connected.
                </p>
              </div>
            ) : (
              messages.map((message) => {
                const isUser = message.role === "user";

                return (
                  <div
                    key={message.id}
                    className={cn(
                      "flex items-start gap-2.5",
                      isUser ? "justify-end" : "justify-start"
                    )}
                  >
                    {!isUser && (
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full border bg-muted">
                        <Bot className="size-3.5" aria-hidden="true" />
                      </div>
                    )}

                    <div
                      className={cn(
                        "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm sm:max-w-[75%]",
                        isUser
                          ? "bg-primary text-primary-foreground"
                          : "border bg-muted/60 text-foreground"
                      )}
                    >
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>

                      {message.attachmentName && (
                        <div
                          className={cn(
                            "mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs",
                            isUser
                              ? "bg-primary-foreground/15 text-primary-foreground"
                              : "bg-background text-muted-foreground"
                          )}
                        >
                          <Paperclip className="size-3" aria-hidden="true" />
                          <span>{message.attachmentName}</span>
                        </div>
                      )}

                      <span
                        className={cn(
                          "mt-1 block text-[11px]",
                          isUser
                            ? "text-primary-foreground/75"
                            : "text-muted-foreground"
                        )}
                      >
                        {message.createdAt}
                      </span>
                    </div>

                    {isUser && (
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <User className="size-3.5" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {isSending && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                <span>Sending message...</span>
              </div>
            )}
          </div>

          <div className="space-y-2 border-t pt-3">
            {notice && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border bg-muted/50 px-3 py-2 text-xs text-muted-foreground"
              >
                <Info className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}

            {selectedFile && (
              <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-1.5 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <Paperclip
                    className="size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium">
                    {selectedFile.name}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    (local selection only)
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Remove attachment"
                  onClick={handleClearFile}
                >
                  <X className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            )}

            <form
              onSubmit={handleSubmitMessage}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                aria-label="Attach file"
                onChange={handleFileChange}
              />

              <div className="flex flex-1 items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Attach a file"
                  disabled={isSending}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Paperclip className="size-4" aria-hidden="true" />
                </Button>

                <label htmlFor="chat-message-input" className="sr-only">
                  Message
                </label>
                <input
                  id="chat-message-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type a message..."
                  disabled={isSending}
                  className="h-9 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>

              <Button
                type="submit"
                disabled={isSending || (!input.trim() && !selectedFile)}
                className="sm:w-auto"
              >
                {isSending ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Sending
                  </>
                ) : (
                  <>
                    <Send className="size-4" aria-hidden="true" />
                    Send
                  </>
                )}
              </Button>
            </form>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
