"use client";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { formatDate, isoDate, sessionStudents, sortSessions } from "@/lib/logic";
import type { ExamSession } from "@/lib/types";
import { Badge, Button, Card, EmptyState, Icon, PageHeader, Stat } from "@/components/ui";
import { SessionRow } from "@/components/SessionCard";
import { SessionForm, newSession } from "@/components/SessionForm";

export default function Dashboard() {
  const { data, conflicts } = useStore();
  const [editing, setEditing] = useState<{ s: ExamSession; isNew?: boolean } | null>(null);
  const today = isoDate(new Date());
  const upcoming = data.sessions.filter((s) => s.date >= today).sort(sortSessions);
  const scheduledStudents = new Set(data.sessions.flatMap((s) => sessionStudents(data, s).map((x) => x.id)));
  const unscheduled = data.students.length - scheduledStudents.size;
  const uniqueConflicts = [...new Map(conflicts.map((c) => [c.message, c])).values()];

  const byDay = upcoming.slice(0, 12).reduce<Record<string, ExamSession[]>>((acc, s) => {
    (acc[s.date] ??= []).push(s);
    return acc;
  }, {});

  return (
    <>
      <PageHeader
        title="שלום, ברוכים הבאים 👋"
        subtitle="תמונת מצב של שיבוצי בחינות ה־iTest בבית הספר"
        actions={<Button onClick={() => setEditing({ s: newSession(), isNew: true })}><Icon name="plus" className="size-4" /> שיבוץ חדש</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="מועדי בחינה מתוכננים" value={upcoming.length} icon="calendar" />
        <Stat label="תלמידים משובצים" value={`${scheduledStudents.size}/${data.students.length}`} icon="users" tone="green" />
        <Stat label="תלמידים ללא שיבוץ" value={unscheduled} icon="user" tone="amber" />
        <Stat label="התנגשויות פתוחות" value={uniqueConflicts.length} icon="alert" tone={uniqueConflicts.length ? "rose" : "green"} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">מבחנים קרובים</h2>
            <Link href="/schedule/" className="text-sm font-medium text-brand-600 hover:underline">ללוח המלא</Link>
          </div>
          {upcoming.length === 0 ? (
            <EmptyState icon="calendar" title="אין מבחנים מתוכננים" text="צרו שיבוץ ראשון כדי להתחיל" />
          ) : (
            <div className="space-y-5">
              {Object.entries(byDay).map(([day, list]) => (
                <div key={day}>
                  <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500">
                    {formatDate(day)} {day === today && <Badge tone="brand">היום</Badge>}
                  </div>
                  <div className="space-y-2">
                    {list.map((s) => <SessionRow key={s.id} session={s} showDate={false} onClick={() => setEditing({ s })} />)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="mb-4 text-lg font-semibold">התנגשויות ואזהרות</h2>
            {uniqueConflicts.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
                <Icon name="check" /> כל השיבוצים תקינים
              </div>
            ) : (
              <ul className="space-y-2">
                {uniqueConflicts.slice(0, 8).map((c) => (
                  <li key={c.message}>
                    <button
                      className="flex w-full items-start gap-2 rounded-xl bg-rose-50/60 p-3 text-start text-sm text-rose-800 hover:bg-rose-50"
                      onClick={() => { const s = data.sessions.find((x) => x.id === c.sessionId); if (s) setEditing({ s }); }}
                    >
                      <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {c.message}
                    </button>
                  </li>
                ))}
                {uniqueConflicts.length > 8 && <li className="text-sm text-slate-500">ועוד {uniqueConflicts.length - 8}…</li>}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="mb-4 text-lg font-semibold">כיסוי לפי כיתה</h2>
            <div className="space-y-3">
              {data.classes.map((c) => {
                const st = data.students.filter((s) => s.classId === c.id);
                const done = st.filter((s) => scheduledStudents.has(s.id)).length;
                const pct = st.length ? Math.round((done / st.length) * 100) : 0;
                return (
                  <Link key={c.id} href={`/classes/?id=${c.id}`} className="block">
                    <div className="mb-1 flex justify-between text-sm"><span className="font-medium">{c.name}</span><span className="text-slate-500 tabular-nums">{done}/{st.length}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-gradient-to-l from-brand-500 to-sky-400 transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {editing && <SessionForm session={editing.s} isNew={editing.isNew} onClose={() => setEditing(null)} />}
    </>
  );
}
