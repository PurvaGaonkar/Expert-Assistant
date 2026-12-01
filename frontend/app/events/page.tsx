"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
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
import type { CalendarEvent } from "@/types/workspace";

function formatEventDate(startsAt: string): string {
  const parsed = Date.parse(startsAt);
  if (Number.isNaN(parsed)) return startsAt;
  return new Date(parsed).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatEventTime(startsAt: string): string {
  const parsed = Date.parse(startsAt);
  if (Number.isNaN(parsed)) return "";
  return new Date(parsed).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EventsPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [referenceTime, setReferenceTime] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Create form state
  const [title, setTitle] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Per-item action state
  const [pendingEventId, setPendingEventId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;

    apiFetch<CalendarEvent[]>("/api/events")
      .then((data) => {
        if (!cancelled) {
          setEvents(Array.isArray(data) ? data : []);
          setReferenceTime(Date.now());
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load events."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setReferenceTime(Date.now());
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
      const data = await apiFetch<CalendarEvent[]>("/api/events");
      setEvents(Array.isArray(data) ? data : []);
      setReferenceTime(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load events.");
    } finally {
      setIsLoading(false);
    }
  }

  const upcomingEvents = useMemo(() => {
    if (referenceTime === null) return [];
    return [...events]
      .filter((event) => {
        const parsed = Date.parse(event.starts_at);
        return !Number.isNaN(parsed) && parsed >= referenceTime;
      })
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  }, [events, referenceTime]);

  async function handleCreateEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setFormError("Please enter an event title.");
      return;
    }

    if (!startsAt) {
      setFormError("Please select a start date and time.");
      return;
    }

    const parsedStart = Date.parse(startsAt);
    if (Number.isNaN(parsedStart)) {
      setFormError("Please enter a valid start date and time.");
      return;
    }

    setFormError(null);
    setError(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    const trimmedLocation = location.trim();

    try {
      const payload = {
        title: trimmedTitle,
        starts_at: new Date(parsedStart).toISOString(),
        ...(trimmedLocation ? { location: trimmedLocation } : {}),
      };

      const created = await apiFetch<CalendarEvent>("/api/events", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setEvents((prev) => [...prev, created]);
      setReferenceTime(Date.now());
      setTitle("");
      setStartsAt("");
      setLocation("");
      setSuccessMessage("Event created.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create event."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteEvent(eventId: string) {
    if (pendingEventId) return;

    setPendingEventId(eventId);
    setError(null);
    setSuccessMessage(null);

    try {
      await apiFetch<void>(`/api/events/${eventId}`, {
        method: "DELETE",
      });
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
      setConfirmDeleteId(null);
      setSuccessMessage("Event deleted.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete event."
      );
    } finally {
      setPendingEventId(null);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Calendar &amp; Events
          </h1>
          <p className="text-sm text-muted-foreground">
            Schedule upcoming events and keep track of dates, times, and
            locations.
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
              <span>New Event</span>
            </CardTitle>
            <CardDescription>
              Add an event with a start date, time, and optional location.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form
              onSubmit={handleCreateEvent}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="event-title"
                  className="block text-sm font-medium"
                >
                  Title
                </label>
                <input
                  ref={titleInputRef}
                  id="event-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. GDG Workshop Review"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="event-starts-at"
                  className="block text-sm font-medium"
                >
                  Start date &amp; time
                </label>
                <input
                  id="event-starts-at"
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => {
                    setStartsAt(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="event-location"
                  className="block text-sm font-medium"
                >
                  Location
                </label>
                <input
                  id="event-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Room 302 or Google Meet"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              </div>

              {formError && (
                <p className="text-xs text-destructive">{formError}</p>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Creating Event...
                  </>
                ) : (
                  <>
                    <Plus className="size-4" aria-hidden="true" />
                    Create Event
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="size-4 text-primary" aria-hidden="true" />
              <span>Upcoming Events</span>
            </CardTitle>
            <CardDescription>
              Sorted chronologically with past events excluded.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Loading events...</span>
              </div>
            ) : upcomingEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-10 text-center">
                <Calendar
                  className="mb-2 size-8 text-muted-foreground/60"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium">No upcoming events</p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  {events.length === 0
                    ? "You have no scheduled events yet. Add an upcoming event to see it here."
                    : "All fetched events are in the past. Schedule a new upcoming event."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => titleInputRef.current?.focus()}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Create an event
                </Button>
              </div>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((event) => {
                  const isBusy = pendingEventId === event.id;
                  const isConfirmingDelete = confirmDeleteId === event.id;
                  const formattedTime = formatEventTime(event.starts_at);
                  const eventLocation = event.location?.trim();

                  return (
                    <li
                      key={event.id}
                      className="flex flex-col justify-between gap-3 rounded-lg border bg-card/50 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <h2 className="truncate text-sm font-semibold">
                          {event.title}
                        </h2>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="size-3" aria-hidden="true" />
                            {formatEventDate(event.starts_at)}
                          </span>

                          {formattedTime && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="size-3" aria-hidden="true" />
                              {formattedTime}
                            </span>
                          )}

                          {eventLocation && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="size-3" aria-hidden="true" />
                              {eventLocation}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void handleDeleteEvent(event.id)}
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
                            aria-label={`Delete ${event.title}`}
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(event.id)}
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
