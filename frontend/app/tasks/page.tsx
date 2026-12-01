"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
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
import type { Task, TaskPriority, TaskStatus } from "@/types/workspace";

type PriorityFilter = "all" | TaskPriority;

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const FILTER_OPTIONS: { value: PriorityFilter; label: string }[] = [
  { value: "all", label: "All" },
  ...PRIORITY_OPTIONS,
];

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  todo: "in_progress",
  in_progress: "done",
  done: "todo",
};

const STATUS_META: Record<
  TaskStatus,
  { label: string; badgeClass: string }
> = {
  todo: {
    label: "To Do",
    badgeClass: "bg-muted text-muted-foreground",
  },
  in_progress: {
    label: "In Progress",
    badgeClass:
      "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  },
  done: {
    label: "Done",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
};

const PRIORITY_BADGE: Record<TaskPriority, string> = {
  low: "bg-muted text-muted-foreground",
  medium:
    "bg-blue-500/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  high: "bg-destructive/15 text-destructive",
};

function formatDueDate(dueDate?: string | null): string {
  if (!dueDate) return "No due date";
  const parsed = Date.parse(dueDate);
  if (Number.isNaN(parsed)) return dueDate;
  return new Date(parsed).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function StatusIcon({ status }: { status: TaskStatus }) {
  if (status === "done") {
    return <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />;
  }
  if (status === "in_progress") {
    return <Clock className="size-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />;
  }
  return <Circle className="size-4 text-muted-foreground" aria-hidden="true" />;
}

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Create form state
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filter & per-item action state
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [pendingTaskId, setPendingTaskId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch<Task[]>("/api/tasks")
      .then((data) => {
        if (!cancelled) {
          setTasks(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load tasks."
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
      const data = await apiFetch<Task[]>("/api/tasks");
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load tasks."
      );
    } finally {
      setIsLoading(false);
    }
  }

  const filteredTasks = useMemo(() => {
    if (priorityFilter === "all") return tasks;
    return tasks.filter((task) => task.priority === priorityFilter);
  }, [tasks, priorityFilter]);

  async function handleCreateTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setFormError("Please enter a task title.");
      return;
    }

    setFormError(null);
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    try {
      const payload = {
        title: trimmedTitle,
        priority,
        due_date: dueDate || null,
      };
      const created = await apiFetch<Task>("/api/tasks", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setTasks((prev) => [created, ...prev]);
      setTitle("");
      setPriority("medium");
      setDueDate("");
      setSuccessMessage("Task created.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create task."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggleStatus(task: Task) {
    if (pendingTaskId) return;

    const nextStatus = NEXT_STATUS[task.status];
    setPendingTaskId(task.id);
    setError(null);
    setSuccessMessage(null);

    try {
      const updated = await apiFetch<Task>(`/api/tasks/${task.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setTasks((prev) =>
        prev.map((item) => (item.id === task.id ? updated : item))
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update task status."
      );
    } finally {
      setPendingTaskId(null);
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (pendingTaskId) return;

    setPendingTaskId(taskId);
    setError(null);
    setSuccessMessage(null);

    try {
      await apiFetch<void>(`/api/tasks/${taskId}`, {
        method: "DELETE",
      });
      setTasks((prev) => prev.filter((item) => item.id !== taskId));
      setConfirmDeleteId(null);
      setSuccessMessage("Task deleted.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete task."
      );
    } finally {
      setPendingTaskId(null);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Tasks
          </h1>
          <p className="text-sm text-muted-foreground">
            Create tasks, track progress, and filter by priority.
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

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <Card className="h-fit">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <Plus className="size-4 text-primary" aria-hidden="true" />
              <span>New Task</span>
            </CardTitle>
            <CardDescription>
              Add a task with priority and optional due date.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleCreateTask} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="task-title"
                  className="block text-sm font-medium"
                >
                  Title
                </label>
                <input
                  id="task-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. Prepare FastAPI schema"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  required
                />
                {formError && (
                  <p className="text-xs text-destructive">{formError}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="task-priority"
                  className="block text-sm font-medium"
                >
                  Priority
                </label>
                <select
                  id="task-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {PRIORITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="task-due-date"
                  className="block text-sm font-medium"
                >
                  Due date
                </label>
                <input
                  id="task-due-date"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Adding Task...
                  </>
                ) : (
                  <>
                    <Plus className="size-4" aria-hidden="true" />
                    Add Task
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CheckSquare
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <span>Task List</span>
                </CardTitle>
                <CardDescription>
                  Click a task status to cycle To Do → In Progress → Done.
                </CardDescription>
              </div>

              <div
                role="group"
                aria-label="Filter by priority"
                className="flex flex-wrap gap-1"
              >
                {FILTER_OPTIONS.map((option) => (
                  <Button
                    key={option.value}
                    type="button"
                    size="xs"
                    variant={
                      priorityFilter === option.value ? "default" : "outline"
                    }
                    onClick={() => setPriorityFilter(option.value)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Loading tasks...</span>
              </div>
            ) : filteredTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-10 text-center">
                <CheckSquare
                  className="mb-2 size-8 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">
                  {tasks.length === 0
                    ? "No tasks yet"
                    : "No tasks match this priority filter"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tasks.length === 0
                    ? "Use the form to add your first task once the backend API is connected."
                    : "Try selecting All or another priority level."}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {filteredTasks.map((task) => {
                  const statusMeta =
                    STATUS_META[task.status] ?? STATUS_META.todo;
                  const priorityBadge =
                    PRIORITY_BADGE[task.priority] ?? PRIORITY_BADGE.medium;
                  const isBusy = pendingTaskId === task.id;
                  const isConfirmingDelete = confirmDeleteId === task.id;

                  return (
                    <li
                      key={task.id}
                      className="flex flex-col justify-between gap-3 rounded-lg border bg-card/50 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <StatusIcon status={task.status} />
                          <p
                            className={cn(
                              "truncate text-sm font-medium",
                              task.status === "done" &&
                                "text-muted-foreground line-through"
                            )}
                          >
                            {task.title}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={cn(
                              "rounded-md px-2 py-0.5 font-medium capitalize",
                              priorityBadge
                            )}
                          >
                            {task.priority}
                          </span>
                          <span
                            className={cn(
                              "rounded-md px-2 py-0.5 font-medium",
                              statusMeta.badgeClass
                            )}
                          >
                            {statusMeta.label}
                          </span>
                          <span className="inline-flex items-center gap-1 text-muted-foreground">
                            <Calendar className="size-3" aria-hidden="true" />
                            {formatDueDate(task.due_date)}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => void handleToggleStatus(task)}
                        >
                          {isBusy ? (
                            <Loader2
                              className="size-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : null}
                          Next: {STATUS_META[NEXT_STATUS[task.status]].label}
                        </Button>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void handleDeleteTask(task.id)}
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
                            aria-label={`Delete ${task.title}`}
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(task.id)}
                          >
                            <Trash2
                              className="size-4 text-destructive"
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
      </div>
    </main>
  );
}
