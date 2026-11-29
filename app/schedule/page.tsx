"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { HEB_DAYS, addDays, formatDate, fromMin, isoDate, parseDate, sessionRange, sessionStudents, sortSessions, weekStart } from "@/lib/logic";
import type { ExamSession } from "@/lib/types";
import { Button, Card, EmptyState, Icon, PageHeader, Select, cx } from "@/components/ui";
import { SessionRow } from "@/components/SessionCard";
import { SessionForm, newSession } from "@/components/SessionForm";

const DAY_START = 7 * 60 + 30;
const DAY_END = 17 * 60;
const PX_PER_MIN = 1.3;

export default function SchedulePage() {
  const { data, conflicts } = useStore();
  const [week, setWeek] = useState(() => weekStart(isoDate(new Date())));
  const [view, setView] = useState<"week" | "list">("week");
  const [f, setF] = useState({ classId: "", teacherId: "", roomId: "" });
  const [editing, setEditing] = useState<{ s: ExamSession; isNew?: boolean } | null>(null);
  const today = isoDate(new Date());

  const filtered = useMemo(
    () => data.sessions.filter((s) =>
      (!f.classId || s.classIds.includes(f.classId) || sessionStudents(data, s).some((st) => st.classId === f.classId)) &&
      (!f.teacherId || s.proctorIds.includes(f.teacherId)) &&
      (!f.roomId || s.roomId === f.roomId)).sort(sortSessions),
    [data, f],
  );
  const days = Array.from({ length: 6 }, (_, i) => addDays(week, i));
  const conflictIds = new Set(conflicts.map((c) => c.sessionId));
  const hours = Array.from({ length: Math.ceil((DAY_END - DAY_START) / 60) + 1 }, (_, i) => DAY_START - (DAY_START % 60) + i * 60).filter((m) => m <= DAY_END);
  const wsDate = parseDate(week);

  return (
    <>
      <PageHeader
        title="לוח שיבוצים"
        subtitle="תכנון מועדי בחינה לפי שבוע, כיתה, משגיח וחדר"
        actions={<>
          <Button variant="secondary" onClick={() => window.print()}><Icon name="printer" className="size-4" /> הדפסה</Button>
          <Button onClick={() => setEditing({ s: newSession({ date: days.includes(today) ? today : addDays(week, 0) }), isNew: true })}>
            <Icon name="plus" className="size-4" /> שיבוץ חדש
          </Button>
        </>}
      />

      <Card className="no-print mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setWeek(addDays(week, -7))} aria-label="שבוע קודם"><Icon name="chevronR" className="size-4" /></Button>
          <Button variant="secondary" size="sm" onClick={() => setWeek(weekStart(today))}>השבוע</Button>
          <Button variant="ghost" size="sm" onClick={() => setWeek(addDays(week, 7))} aria-label="שבוע הבא"><Icon name="chevronL" className="size-4" /></Button>
          <span className="ms-2 text-sm font-semibold">{formatDate(week, false)} – {formatDate(addDays(week, 5), false)}</span>
          <input type="date" className="ms-2 rounded-lg px-2 py-1 text-sm ring-1 ring-slate-200" value={week}
            onChange={(e) => e.target.value && setWeek(weekStart(e.target.value))} aria-label="קפיצה לתאריך" />
        </div>
        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <Select className="h-9 w-auto" value={f.classId} onChange={(e) => setF({ ...f, classId: e.target.value })}>
            <option value="">כל הכיתות</option>{data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select className="h-9 w-auto" value={f.teacherId} onChange={(e) => setF({ ...f, teacherId: e.target.value })}>
            <option value="">כל המשגיחים</option>{data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
          <Select className="h-9 w-auto" value={f.roomId} onChange={(e) => setF({ ...f, roomId: e.target.value })}>
            <option value="">כל החדרים</option>{data.rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
          <div className="flex rounded-xl bg-slate-100 p-1">
            {(["week", "list"] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={cx("flex items-center gap-1 rounded-lg px-3 py-1 text-sm", view === v ? "bg-white shadow-sm" : "text-slate-500")}>
                <Icon name={v === "week" ? "grid" : "list"} className="size-4" />{v === "week" ? "שבועי" : "רשימה"}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {view === "week" ? (
        <Card className="overflow-x-auto scrollbar-thin">
          <div className="grid min-w-[980px]" style={{ gridTemplateColumns: "56px repeat(6, 1fr)" }}>
            <div className="border-b border-slate-100" />
            {days.map((d, i) => (
              <div key={d} className={cx("border-b border-s border-slate-100 p-3 text-center", d === today && "bg-brand-50/60")}>
                <div className="text-xs text-slate-500">{HEB_DAYS[i]}</div>
                <div className={cx("text-lg font-bold", d === today && "text-brand-600")}>{new Date(wsDate.getFullYear(), wsDate.getMonth(), wsDate.getDate() + i).getDate()}</div>
              </div>
            ))}
            <div className="relative" style={{ height: (DAY_END - DAY_START) * PX_PER_MIN }}>
              {hours.map((m) => m >= DAY_START && (
                <div key={m} className="absolute inset-x-0 -translate-y-2 pe-2 text-end text-[11px] text-slate-400 tabular-nums" style={{ top: (m - DAY_START) * PX_PER_MIN }}>{fromMin(m)}</div>
              ))}
            </div>
            {days.map((d) => (
              <div key={d} className={cx("relative border-s border-slate-100", d === today && "bg-brand-50/30")} style={{ height: (DAY_END - DAY_START) * PX_PER_MIN }}
                onDoubleClick={(e) => {
                  const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
                  const m = Math.round((DAY_START + y / PX_PER_MIN) / 15) * 15;
                  setEditing({ s: newSession({ date: d, start: fromMin(m) }), isNew: true });
                }}>
                {hours.map((m) => m >= DAY_START && <div key={m} className="absolute inset-x-0 border-t border-dashed border-slate-100" style={{ top: (m - DAY_START) * PX_PER_MIN }} />)}
                {filtered.filter((s) => s.date === d).map((s, idx, arr) => {
                  const r = sessionRange(data, s);
                  const exam = data.exams.find((e) => e.id === s.examId);
                  const room = data.rooms.find((x) => x.id === s.roomId);
                  const lanes = arr.filter((o) => { const or = sessionRange(data, o); return or.start < r.extendedEnd && r.start < or.extendedEnd; });
                  const lane = lanes.indexOf(s);
                  const top = Math.max(0, (r.start - DAY_START) * PX_PER_MIN);
                  const h = Math.max(36, (r.extendedEnd - r.start) * PX_PER_MIN);
                  const mainH = ((r.end - r.start) / (r.extendedEnd - r.start)) * 100;
                  const color = exam?.color ?? "#94a3b8";
                  return (
                    <button key={s.id} onClick={() => setEditing({ s })}
                      className={cx("absolute overflow-hidden rounded-xl p-2 text-start text-xs shadow-sm ring-1 transition hover:z-10 hover:shadow-lg", conflictIds.has(s.id) ? "ring-2 ring-rose-500" : "ring-black/5")}
                      style={{
                        top, height: h,
                        insetInlineStart: `calc(${(lane / lanes.length) * 100}% + 3px)`, width: `calc(${100 / lanes.length}% - 6px)`,
                        background: `linear-gradient(to bottom, ${color}22 ${mainH}%, ${color}10 ${mainH}%)`, borderInlineStart: `4px solid ${color}`,
                      }}>
                      <div className="font-semibold text-slate-900 line-clamp-2">{conflictIds.has(s.id) && "⚠️ "}{exam?.title}</div>
                      <div className="mt-0.5 text-slate-600 tabular-nums">{s.start}–{fromMin(r.end)}</div>
                      <div className="truncate text-slate-500">{room?.name}</div>
                      <div className="truncate text-slate-500">{s.classIds.map((id) => data.classes.find((c) => c.id === id)?.name).join(", ")}</div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="no-print border-t border-slate-100 px-4 py-2 text-xs text-slate-500">טיפ: לחיצה כפולה על משבצת ריקה יוצרת שיבוץ חדש באותה שעה. האזור הבהיר בתחתית כל מבחן מסמן הארכת זמן.</p>
        </Card>
      ) : filtered.length === 0 ? (
        <Card><EmptyState icon="calendar" title="לא נמצאו שיבוצים" text="נסו לשנות את הסינון או ליצור שיבוץ חדש" /></Card>
      ) : (
        <div className="space-y-2">{filtered.map((s) => <SessionRow key={s.id} session={s} onClick={() => setEditing({ s })} />)}</div>
      )}

      {editing && <SessionForm session={editing.s} isNew={editing.isNew} onClose={() => setEditing(null)} />}
    </>
  );
}
