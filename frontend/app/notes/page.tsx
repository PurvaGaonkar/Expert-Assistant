"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Tag,
  Trash2,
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
import type { Note } from "@/types/workspace";

function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }

  return result;
}

function formatUpdatedDate(updatedAt?: string): string {
  if (!updatedAt) return "Unknown date";
  const parsed = Date.parse(updatedAt);
  if (Number.isNaN(parsed)) return updatedAt;
  return new Date(parsed).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Create / Edit form state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Search & per-item action state
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingNoteId, setPendingNoteId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch<Note[]>("/api/notes")
      .then((data) => {
        if (!cancelled) {
          setNotes(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load notes."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRefresh() {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiFetch<Note[]>("/api/notes");
      setNotes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notes.");
    } finally {
      setIsLoading(false);
    }
  }

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return [...notes]
      .sort((a, b) => {
        const timeA = Date.parse(a.updated_at);
        const timeB = Date.parse(b.updated_at);
        const safeA = Number.isNaN(timeA) ? 0 : timeA;
        const safeB = Number.isNaN(timeB) ? 0 : timeB;
        return safeB - safeA;
      })
      .filter((note) => {
        if (!query) return true;
        const noteTitle = note.title?.toLowerCase() ?? "";
        const noteContent = note.content?.toLowerCase() ?? "";
        return noteTitle.includes(query) || noteContent.includes(query);
      });
  }, [notes, searchQuery]);

  function resetForm() {
    setEditingNoteId(null);
    setTitle("");
    setContent("");
    setTagsInput("");
    setFormError(null);
  }

  function handleStartEdit(note: Note) {
    setEditingNoteId(note.id);
    setTitle(note.title ?? "");
    setContent(note.content ?? "");
    setTagsInput(Array.isArray(note.tags) ? note.tags.join(", ") : "");
    setFormError(null);
    setSuccessMessage(null);
    setConfirmDeleteId(null);
  }

  async function handleSubmitNote(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setFormError("Please enter a note title.");
      return;
    }

    setFormError(null);
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    const payload = {
      title: trimmedTitle,
      content: content.trim(),
      tags: parseTags(tagsInput),
    };

    try {
      if (editingNoteId) {
        const updated = await apiFetch<Note>(`/api/notes/${editingNoteId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setNotes((prev) =>
          prev.map((item) => (item.id === editingNoteId ? updated : item))
        );
        resetForm();
        setSuccessMessage("Note updated.");
      } else {
        const created = await apiFetch<Note>("/api/notes", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setNotes((prev) => [created, ...prev]);
        resetForm();
        setSuccessMessage("Note created.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : editingNoteId
            ? "Failed to update note."
            : "Failed to create note."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteNote(noteId: string) {
    if (pendingNoteId) return;

    setPendingNoteId(noteId);
    setError(null);
    setSuccessMessage(null);

    try {
      await apiFetch<void>(`/api/notes/${noteId}`, {
        method: "DELETE",
      });
      setNotes((prev) => prev.filter((item) => item.id !== noteId));
      setConfirmDeleteId(null);
      if (editingNoteId === noteId) {
        resetForm();
      }
      setSuccessMessage("Note deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete note.");
    } finally {
      setPendingNoteId(null);
    }
  }

  const isEditing = editingNoteId !== null;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Notes
          </h1>
          <p className="text-sm text-muted-foreground">
            Create, search, edit, and organize your Markdown and plain-text notes.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleRefresh()}
          disabled={isLoading}
        >
          <RefreshCw
            className={cn("size-3.5", isLoading && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="xs"
            onClick={() => void handleRefresh()}
            disabled={isLoading}
          >
            Retry
          </Button>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="h-fit">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {isEditing ? (
                    <Pencil
                      className="size-4 text-primary"
                      aria-hidden="true"
                    />
                  ) : (
                    <Plus className="size-4 text-primary" aria-hidden="true" />
                  )}
                  <span>{isEditing ? "Edit Note" : "New Note"}</span>
                </CardTitle>
                <CardDescription>
                  {isEditing
                    ? "Update the selected note and save your changes."
                    : "Write a note with optional Markdown content and tags."}
                </CardDescription>
              </div>

              {isEditing && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Cancel editing"
                  onClick={resetForm}
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmitNote} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="note-title"
                  className="block text-sm font-medium"
                >
                  Title
                </label>
                <input
                  id="note-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. MongoDB Atlas Setup Notes"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  required
                />
                {formError && (
                  <p className="text-xs text-destructive">{formError}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="note-content"
                  className="block text-sm font-medium"
                >
                  Content
                </label>
                <textarea
                  id="note-content"
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write plain text or Markdown notes..."
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="note-tags"
                  className="block text-sm font-medium"
                >
                  Tags
                </label>
                <input
                  id="note-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  placeholder="e.g. workshop, fastapi, mongodb"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
                <p className="text-xs text-muted-foreground">
                  Separate multiple tags with commas.
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      {isEditing ? "Saving..." : "Creating..."}
                    </>
                  ) : isEditing ? (
                    <>
                      <Save className="size-4" aria-hidden="true" />
                      Save Changes
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" aria-hidden="true" />
                      Create Note
                    </>
                  )}
                </Button>

                {isEditing && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FileText
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <span>All Notes</span>
                </CardTitle>
                <CardDescription>
                  Search across note titles and content in real time.
                </CardDescription>
              </div>

              <div className="relative w-full sm:w-64">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search notes"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes..."
                  className="h-8 w-full rounded-lg border border-input bg-background pr-3 pl-8 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Loading notes...</span>
              </div>
            ) : filteredNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-10 text-center">
                <FileText
                  className="mb-2 size-8 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">
                  {notes.length === 0
                    ? "No notes yet"
                    : "No matching notes found"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {notes.length === 0
                    ? "Create a note using the form once your backend API is running."
                    : "Try clearing or adjusting your search query."}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {filteredNotes.map((note) => {
                  const tags = Array.isArray(note.tags)
                    ? note.tags.filter(Boolean)
                    : [];
                  const isBusy = pendingNoteId === note.id;
                  const isConfirmingDelete = confirmDeleteId === note.id;
                  const isCurrentlyEditing = editingNoteId === note.id;

                  return (
                    <li
                      key={note.id}
                      className={cn(
                        "rounded-lg border bg-card/50 p-4 transition-colors",
                        isCurrentlyEditing && "border-primary bg-muted/30"
                      )}
                    >
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <h2 className="truncate text-sm font-semibold">
                            {note.title?.trim() || "Untitled note"}
                          </h2>

                          {note.content?.trim() ? (
                            <p className="line-clamp-3 text-sm text-muted-foreground">
                              {note.content}
                            </p>
                          ) : (
                            <p className="text-xs italic text-muted-foreground">
                              No content
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
                            <span>
                              Updated {formatUpdatedDate(note.updated_at)}
                            </span>

                            {tags.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1">
                                <Tag className="size-3" aria-hidden="true" />
                                {tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-md bg-muted px-2 py-0.5 font-medium text-muted-foreground"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleStartEdit(note)}
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                            Edit
                          </Button>

                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => void handleDeleteNote(note.id)}
                              >
                                Confirm
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Delete ${note.title}`}
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(note.id)}
                            >
                              <Trash2
                                className="size-4 text-destructive"
                                aria-hidden="true"
                              />
                            </Button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
