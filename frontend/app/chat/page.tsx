"use client";

import {
  type ChangeEvent,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  Bot,
  FileText,
  Info,
  Loader2,
  Paperclip,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Upload,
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
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { WorkspaceDocument } from "@/types/workspace";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachmentName?: string;
  createdAt: string;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".pdf", ".txt", ".md"];

function formatBytes(sizeBytes: number): string {
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${(sizeBytes / 1024).toFixed(1)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(2)} MB`;
}

function hasAllowedExtension(filename: string): boolean {
  const lower = filename.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [documents, setDocuments] = useState<WorkspaceDocument[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [deletingDocId, setDeletingDocId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch<WorkspaceDocument[]>("/api/documents")
      .then((data) => {
        if (!cancelled) {
          setDocuments(Array.isArray(data) ? data : []);
          setDocsError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setDocsError(
            err instanceof Error ? err.message : "Failed to load documents."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingDocs(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRefreshDocuments() {
    setIsLoadingDocs(true);
    setDocsError(null);
    try {
      const data = await apiFetch<WorkspaceDocument[]>("/api/documents");
      setDocuments(Array.isArray(data) ? data : []);
    } catch (err) {
      setDocsError(
        err instanceof Error ? err.message : "Failed to load documents."
      );
    } finally {
      setIsLoadingDocs(false);
    }
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setNotice(null);
    setUploadError(null);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!hasAllowedExtension(file.name)) {
      setUploadError(
        "Unsupported file type. Allowed: .pdf, .txt, and .md files."
      );
      e.target.value = "";
      setSelectedFile(null);
      return;
    }

    if (file.size === 0) {
      setUploadError("Selected file is empty.");
      e.target.value = "";
      setSelectedFile(null);
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setUploadError("File exceeds the 5 MB size limit.");
      e.target.value = "";
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  function handleClearFile() {
    setSelectedFile(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function uploadSelectedFile(file: File): Promise<WorkspaceDocument> {
    const formData = new FormData();
    formData.append("file", file);

    return apiFetch<WorkspaceDocument>("/api/documents/upload", {
      method: "POST",
      body: formData,
    });
  }

  async function handleUploadOnly() {
    if (!selectedFile || isSending) return;
    setIsSending(true);
    setUploadError(null);
    setNotice(null);

    try {
      const uploaded = await uploadSelectedFile(selectedFile);
      setDocuments((prev) => [uploaded, ...prev]);
      handleClearFile();
      setNotice(`Uploaded "${uploaded.filename}" to your workspace.`);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload document."
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleSubmitMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSending) return;

    const trimmed = input.trim();
    if (!trimmed && !selectedFile) return;

    setIsSending(true);
    setNotice(null);
    setUploadError(null);

    let uploadedDoc: WorkspaceDocument | null = null;
    if (selectedFile) {
      try {
        uploadedDoc = await uploadSelectedFile(selectedFile);
        setDocuments((prev) => [uploadedDoc!, ...prev]);
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : "Failed to upload attachment."
        );
        setIsSending(false);
        return;
      }
    }

    const newMessage: ChatMessage = {
      id: `${Date.now()}-${messages.length}`,
      role: "user",
      content: trimmed || "Uploaded a study document.",
      attachmentName: uploadedDoc?.filename,
      createdAt: new Date().toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, newMessage]);
    setInput("");
    handleClearFile();
    setNotice(
      uploadedDoc
        ? `Uploaded "${uploadedDoc.filename}". AI chat responses will be connected on Day 2.`
        : "Frontend shell only: message added locally. AI chat responses will be connected on Day 2."
    );
    setIsSending(false);
  }

  async function handleDeleteDocument(documentId: string) {
    if (deletingDocId) return;
    setDeletingDocId(documentId);
    setDocsError(null);

    try {
      await apiFetch<void>(`/api/documents/${documentId}`, {
        method: "DELETE",
      });
      setDocuments((prev) => prev.filter((doc) => doc.id !== documentId));
      setConfirmDeleteId(null);
    } catch (err) {
      setDocsError(
        err instanceof Error ? err.message : "Failed to delete document."
      );
    } finally {
      setDeletingDocId(null);
    }
  }

  return (
    <main className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_320px] lg:px-8">
      <Card className="flex min-h-[70vh] flex-col">
        <CardHeader className="border-b">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" aria-hidden="true" />
                <span>AI Assistant</span>
              </CardTitle>
              <CardDescription>
                Chat UI shell with real study-document upload (.pdf, .txt, .md).
              </CardDescription>
            </div>
            <span className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
              Chat Shell + Upload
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
                  Attach a study document (.pdf, .txt, or .md up to 5 MB) to
                  persist it to the backend, or type a message to preview the
                  chat layout. AI replies will be connected on Day 2.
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
                <span>Processing...</span>
              </div>
            )}
          </div>

          <div className="space-y-2 border-t pt-3">
            {uploadError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{uploadError}</span>
              </div>
            )}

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
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-1.5 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <Paperclip
                    className="size-3.5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium">
                    {selectedFile.name}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    ({formatBytes(selectedFile.size)})
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={isSending}
                    onClick={() => void handleUploadOnly()}
                  >
                    <Upload className="size-3" aria-hidden="true" />
                    Upload now
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Remove attachment"
                    disabled={isSending}
                    onClick={handleClearFile}
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmitMessage}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
                className="hidden"
                aria-label="Attach study document"
                onChange={handleFileChange}
              />

              <div className="flex flex-1 items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Attach study document"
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
                  placeholder="Type a message or attach a .pdf / .txt / .md file..."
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

      <Card className="h-fit">
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="size-4 text-primary" aria-hidden="true" />
                <span>Documents</span>
              </CardTitle>
              <CardDescription>
                Uploaded files stored for your account
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Refresh documents"
              disabled={isLoadingDocs}
              onClick={() => void handleRefreshDocuments()}
            >
              <RefreshCw
                className={cn("size-3.5", isLoadingDocs && "animate-spin")}
                aria-hidden="true"
              />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3 pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            disabled={isSending}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="size-3.5" aria-hidden="true" />
            Select .pdf, .txt, or .md
          </Button>

          {docsError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{docsError}</span>
            </div>
          )}

          {isLoadingDocs ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              <span>Loading documents...</span>
            </div>
          ) : documents.length === 0 ? (
            <div className="rounded-lg border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
              No documents uploaded yet.
            </div>
          ) : (
            <ul className="space-y-2">
              {documents.map((doc) => {
                const isDeleting = deletingDocId === doc.id;
                const isConfirming = confirmDeleteId === doc.id;

                return (
                  <li
                    key={doc.id}
                    className="rounded-lg border bg-card/50 p-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <p className="truncate font-medium">{doc.filename}</p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                          <span>{formatBytes(doc.size_bytes)}</span>
                          <span className="rounded bg-muted px-1.5 py-0.5 font-medium capitalize">
                            {doc.status}
                          </span>
                        </div>
                      </div>

                      {isConfirming ? (
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            variant="destructive"
                            size="xs"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteDocument(doc.id)}
                          >
                            Confirm
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Delete ${doc.filename}`}
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(doc.id)}
                        >
                          <Trash2
                            className="size-3.5 text-destructive"
                            aria-hidden="true"
                          />
                        </Button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
