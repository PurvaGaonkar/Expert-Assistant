"use client";

import { type FormEvent, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Monitor,
  Moon,
  RefreshCw,
  Save,
  Settings,
  Sun,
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
import type { TaskPriority, WorkspacePreferences } from "@/types/workspace";

const DEFAULT_PREFERENCES: WorkspacePreferences = {
  theme: "system",
  compact_mode: false,
  default_task_priority: "medium",
  daily_digest: false,
};

const THEME_OPTIONS: {
  value: WorkspacePreferences["theme"];
  label: string;
  icon: typeof Sun;
}[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

function applyDocumentTheme(theme: WorkspacePreferences["theme"]) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else if (theme === "light") {
    root.classList.remove("dark");
  } else {
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    root.classList.toggle("dark", prefersDark);
  }
}

export default function SettingsPage() {
  const [formState, setFormState] =
    useState<WorkspacePreferences>(DEFAULT_PREFERENCES);
  const [savedPreferences, setSavedPreferences] =
    useState<WorkspacePreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch<WorkspacePreferences>("/api/preferences")
      .then((data) => {
        if (!cancelled && data) {
          const normalized: WorkspacePreferences = {
            theme: data.theme ?? DEFAULT_PREFERENCES.theme,
            compact_mode: Boolean(data.compact_mode),
            default_task_priority:
              data.default_task_priority ??
              DEFAULT_PREFERENCES.default_task_priority,
            daily_digest: Boolean(data.daily_digest),
          };
          setFormState(normalized);
          setSavedPreferences(normalized);
          applyDocumentTheme(normalized.theme);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load preferences."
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
    setSuccessMessage(null);
    try {
      const data = await apiFetch<WorkspacePreferences>("/api/preferences");
      if (data) {
        const normalized: WorkspacePreferences = {
          theme: data.theme ?? DEFAULT_PREFERENCES.theme,
          compact_mode: Boolean(data.compact_mode),
          default_task_priority:
            data.default_task_priority ??
            DEFAULT_PREFERENCES.default_task_priority,
          daily_digest: Boolean(data.daily_digest),
        };
        setFormState(normalized);
        setSavedPreferences(normalized);
        applyDocumentTheme(normalized.theme);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load preferences."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSavePreferences(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const updated = await apiFetch<WorkspacePreferences>("/api/preferences", {
        method: "PATCH",
        body: JSON.stringify(formState),
      });

      const synced: WorkspacePreferences = {
        theme: updated?.theme ?? formState.theme,
        compact_mode:
          updated?.compact_mode !== undefined
            ? Boolean(updated.compact_mode)
            : formState.compact_mode,
        default_task_priority:
          updated?.default_task_priority ?? formState.default_task_priority,
        daily_digest:
          updated?.daily_digest !== undefined
            ? Boolean(updated.daily_digest)
            : formState.daily_digest,
      };

      setFormState(synced);
      setSavedPreferences(synced);
      applyDocumentTheme(synced.theme);
      setSuccessMessage("Preferences saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save preferences."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Workspace Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage appearance, task defaults, and notification preferences.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void handleRefresh()}
          disabled={isLoading || isSaving}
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
            disabled={isLoading || isSaving}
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

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <Settings className="size-4 text-primary" aria-hidden="true" />
            <span>Preferences</span>
          </CardTitle>
          <CardDescription>
            Changes are persisted to your backend workspace preferences.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Loading preferences...</span>
            </div>
          ) : (
            <form onSubmit={handleSavePreferences} className="space-y-6">
              <div className="space-y-2">
                <span className="block text-sm font-medium">Theme</span>
                <div
                  role="radiogroup"
                  aria-label="Theme"
                  className="grid gap-2 sm:grid-cols-3"
                >
                  {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
                    const selected = formState.theme === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={isSaving}
                        onClick={() => {
                          setFormState((prev) => ({ ...prev, theme: value }));
                          setSuccessMessage(null);
                        }}
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors",
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-input bg-background hover:bg-muted"
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="default-task-priority"
                  className="block text-sm font-medium"
                >
                  Default Task Priority
                </label>
                <select
                  id="default-task-priority"
                  value={formState.default_task_priority}
                  disabled={isSaving}
                  onChange={(e) => {
                    setFormState((prev) => ({
                      ...prev,
                      default_task_priority: e.target.value as TaskPriority,
                    }));
                    setSuccessMessage(null);
                  }}
                  className="h-9 w-full max-w-xs rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {PRIORITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-3 border-t pt-4">
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border p-3.5">
                  <div>
                    <span className="block text-sm font-medium">
                      Compact Mode
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Use tighter spacing across workspace cards and lists.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formState.compact_mode}
                    disabled={isSaving}
                    onChange={(e) => {
                      setFormState((prev) => ({
                        ...prev,
                        compact_mode: e.target.checked,
                      }));
                      setSuccessMessage(null);
                    }}
                    className="size-4 accent-primary"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border p-3.5">
                  <div>
                    <span className="block text-sm font-medium">
                      Daily Digest
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Receive a daily summary of pending tasks and upcoming
                      events.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={formState.daily_digest}
                    disabled={isSaving}
                    onChange={(e) => {
                      setFormState((prev) => ({
                        ...prev,
                        daily_digest: e.target.checked,
                      }));
                      setSuccessMessage(null);
                    }}
                    className="size-4 accent-primary"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-xs text-muted-foreground">
                  {savedPreferences
                    ? `Saved: ${savedPreferences.theme} theme · ${savedPreferences.default_task_priority} priority · compact ${savedPreferences.compact_mode ? "on" : "off"} · digest ${savedPreferences.daily_digest ? "on" : "off"}`
                    : "No saved server preferences loaded yet."}
                </p>

                <Button type="submit" disabled={isSaving}>
                  {isSaving ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="size-4" aria-hidden="true" />
                      Save Preferences
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
