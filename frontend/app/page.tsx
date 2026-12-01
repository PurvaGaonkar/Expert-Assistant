"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Clock,
  FileText,
  MapPin,
  Sparkles,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import type { CalendarEvent, Note } from "@/types/workspace";

function formatEventDate(startsAt: string): string {
  const parsed = Date.parse(startsAt);
  if (Number.isNaN(parsed)) return startsAt;
  return new Date(parsed).toLocaleDateString(undefined, {
    weekday: "short",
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

export default function DashboardPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [referenceTime, setReferenceTime] = useState<number | null>(null);
  const [backendConnected, setBackendConnected] = useState<boolean | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      apiFetch<Note[]>("/api/notes"),
      apiFetch<CalendarEvent[]>("/api/events"),
    ])
      .then(([notesResult, eventsResult]) => {
        if (cancelled) return;

        let anySuccess = false;
        if (notesResult.status === "fulfilled") {
          setNotes(Array.isArray(notesResult.value) ? notesResult.value : []);
          anySuccess = true;
        }
        if (eventsResult.status === "fulfilled") {
          setEvents(
            Array.isArray(eventsResult.value) ? eventsResult.value : []
          );
          anySuccess = true;
        }

        setBackendConnected(anySuccess);
        setReferenceTime(Date.now());
      })
      .catch(() => {
        if (!cancelled) {
          setBackendConnected(false);
          setReferenceTime(Date.now());
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const recentNotes = useMemo(() => {
    return [...notes]
      .sort((a, b) => {
        const timeA = Date.parse(a.updated_at);
        const timeB = Date.parse(b.updated_at);
        const safeA = Number.isNaN(timeA) ? 0 : timeA;
        const safeB = Number.isNaN(timeB) ? 0 : timeB;
        return safeB - safeA;
      })
      .slice(0, 3);
  }, [notes]);

  const upcomingEvents = useMemo(() => {
    if (referenceTime === null) return [];
    return [...events]
      .filter((event) => {
        const parsed = Date.parse(event.starts_at);
        return !Number.isNaN(parsed) && parsed >= referenceTime;
      })
      .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))
      .slice(0, 3);
  }, [events, referenceTime]);

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Expert Assistant
          </h1>
          <p className="text-sm text-muted-foreground">
            Workspace overview for your notes and scheduled events.
          </p>
        </header>

        <section
          aria-label="Workspace summary"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <Card>
            <CardHeader>
              <CardDescription>Total Notes</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums">
                {notes.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-2 text-xs text-muted-foreground">
              <FileText className="size-4 text-primary" aria-hidden="true" />
              <span>Knowledge entries in workspace</span>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Calendar Events</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums">
                {events.length}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="size-4 text-primary" aria-hidden="true" />
              <span>Events tracked in workspace</span>
            </CardContent>
          </Card>

          <Card className="sm:col-span-2 lg:col-span-1">
            <CardHeader>
              <CardDescription>Workspace Status</CardDescription>
              <CardTitle className="text-2xl font-semibold">
                {backendConnected ? "Connected" : "Ready"}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="size-4 text-primary" aria-hidden="true" />
              <span>
                {backendConnected
                  ? "Live backend connected"
                  : "Runs safely without a live backend"}
              </span>
            </CardContent>
          </Card>
        </section>

        <section
          aria-label="Dashboard previews"
          className="grid gap-4 lg:grid-cols-2"
        >
          <Card>
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2">
                <FileText className="size-4 text-primary" aria-hidden="true" />
                <span>Recent Notes</span>
              </CardTitle>
              <CardDescription>
                Your 3 most recently updated notes
              </CardDescription>
              <CardAction>
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/notes" />}
                >
                  View all
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              </CardAction>
            </CardHeader>

            <CardContent>
              {recentNotes.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-8 text-center">
                  <FileText
                    className="mb-2 size-8 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium">No notes yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Create a note in your workspace and your latest updates will
                    appear here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {recentNotes.map((note) => {
                    const tags = Array.isArray(note.tags)
                      ? note.tags.filter(Boolean)
                      : [];

                    return (
                      <li
                        key={note.id}
                        className="rounded-lg border bg-card/50 p-3 transition-colors hover:bg-muted/40"
                      >
                        <p className="truncate text-sm font-medium">
                          {note.title?.trim() || "Untitled note"}
                        </p>

                        {tags.length > 0 ? (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <Tag
                              className="size-3 text-muted-foreground"
                              aria-hidden="true"
                            />
                            {tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            No tags
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="size-4 text-primary" aria-hidden="true" />
                <span>Upcoming Events</span>
              </CardTitle>
              <CardDescription>
                Your next 3 upcoming scheduled events
              </CardDescription>
              <CardAction>
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/events" />}
                >
                  View all
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Button>
              </CardAction>
            </CardHeader>

            <CardContent>
              {upcomingEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-8 text-center">
                  <Calendar
                    className="mb-2 size-8 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium">No upcoming events</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Schedule an event in your calendar and upcoming items will
                    appear here.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {upcomingEvents.map((event) => {
                    const formattedTime = formatEventTime(event.starts_at);
                    const eventLocation = event.location?.trim();

                    return (
                      <li
                        key={event.id}
                        className="rounded-lg border bg-card/50 p-3 transition-colors hover:bg-muted/40"
                      >
                        <p className="truncate text-sm font-medium">
                          {event.title?.trim() || "Untitled event"}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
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
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
