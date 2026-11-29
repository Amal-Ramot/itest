"use client";
import { useStore } from "@/lib/store";
import type { ExamSession } from "@/lib/types";
import { formatDate, fromMin, sessionRange, sessionStudents } from "@/lib/logic";
import { Badge, Icon, cx } from "./ui";

export function SessionRow({ session, onClick, showDate = true }: { session: ExamSession; onClick?: () => void; showDate?: boolean }) {
  const { data, conflicts } = useStore();
  const exam = data.exams.find((e) => e.id === session.examId);
  const room = data.rooms.find((r) => r.id === session.roomId);
  const range = sessionRange(data, session);
  const count = sessionStudents(data, session).length;
  const issues = conflicts.filter((c) => c.sessionId === session.id);
  const classes = session.classIds.map((id) => data.classes.find((c) => c.id === id)?.name).filter(Boolean);
  const proctors = session.proctorIds.map((id) => data.teachers.find((t) => t.id === id)?.name).filter(Boolean);

  return (
    <button
      type="button" onClick={onClick}
      className={cx("group flex w-full items-stretch gap-4 rounded-2xl bg-white p-4 text-start ring-1 transition hover:shadow-md",
        issues.length ? "ring-rose-200" : "ring-slate-200/70 hover:ring-brand-200")}
    >
      <span className="w-1.5 shrink-0 rounded-full" style={{ background: exam?.color ?? "#94a3b8" }} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-900">{exam?.title ?? "מבחן לא ידוע"}</span>
          {issues.length > 0 && <Badge tone="rose"><Icon name="alert" className="size-3" />{new Set(issues.map((i) => i.message)).size} התנגשויות</Badge>}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
          {showDate && <span className="flex items-center gap-1"><Icon name="calendar" className="size-4" />{formatDate(session.date)}</span>}
          <span className="flex items-center gap-1 tabular-nums"><Icon name="clock" className="size-4" />{session.start}–{fromMin(range.end)}
            {range.extendedEnd > range.end && <span className="text-amber-600">(+{fromMin(range.extendedEnd)})</span>}</span>
          <span className="flex items-center gap-1"><Icon name="monitor" className="size-4" />{room?.name ?? "ללא חדר"}</span>
          <span className="flex items-center gap-1"><Icon name="users" className="size-4" />{count} נבחנים{classes.length ? ` · ${classes.join(", ")}` : ""}</span>
          <span className="flex items-center gap-1"><Icon name="teacher" className="size-4" />{proctors.length ? proctors.join(", ") : <span className="text-rose-600">ללא משגיח</span>}</span>
        </div>
      </div>
      <Icon name="chevronL" className="size-5 self-center text-slate-300 transition group-hover:text-brand-500" />
    </button>
  );
}
