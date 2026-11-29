"use client";
import { useMemo, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import type { AppData, ExamSession } from "@/lib/types";
import { addDays, formatDate, fromMin, fullName, isoDate, sessionRange, sessionStudents, sortSessions, weekStart } from "@/lib/logic";
import { Button, Card, Field, Icon, Input, PageHeader, Select, cx, type IconName } from "@/components/ui";

type ReportKind = "overview" | "class" | "teacher" | "student" | "attendance" | "conflicts";

const KINDS: { id: ReportKind; label: string; desc: string; icon: IconName }[] = [
  { id: "overview", label: "לוח בחינות כללי", desc: "כל המועדים בטווח תאריכים", icon: "calendar" },
  { id: "class", label: "לוח מבחנים לכיתה", desc: "עמוד נפרד לכל כיתה", icon: "school" },
  { id: "teacher", label: "לוח השגחות למורים", desc: "עמוד נפרד לכל משגיח/ה", icon: "teacher" },
  { id: "student", label: "זימונים אישיים לתלמידים", desc: "כרטיס זימון לכל תלמיד/ה", icon: "user" },
  { id: "attendance", label: "רשימת נוכחות למבחן", desc: "טופס חתימה לכל מועד", icon: "list" },
  { id: "conflicts", label: "דוח התנגשויות", desc: "חפיפות, עומס חדרים וחוסר משגיחים", icon: "alert" },
];

export default function ReportsPage() {
  const { data, conflicts } = useStore();
  const ws = weekStart(isoDate(new Date()));
  const [kind, setKind] = useState<ReportKind>("overview");
  const [from, setFrom] = useState(ws);
  const [to, setTo] = useState(addDays(ws, 13));
  const [classId, setClassId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [title, setTitle] = useState("בית הספר");

  const inRange = useMemo(
    () => data.sessions.filter((s) => s.date >= from && s.date <= to).sort(sortSessions),
    [data.sessions, from, to],
  );
  const usesRange = kind !== "attendance" && kind !== "conflicts";
  const meta = KINDS.find((k) => k.id === kind)!;

  return (
    <>
      <div className="no-print"><PageHeader title="דוחות והדפסה" subtitle="הפקת דוחות מוכנים להדפסה או לשמירה כ-PDF"
        actions={<Button onClick={() => window.print()}><Icon name="printer" className="size-4" /> הדפסה / שמירה כ-PDF</Button>} /></div>

      <div className="print-full grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="no-print space-y-4">
          <Card className="p-2">
            {KINDS.map((k) => (
              <button key={k.id} onClick={() => setKind(k.id)}
                className={cx("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition", kind === k.id ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-slate-50")}>
                <span className={cx("grid size-9 place-items-center rounded-lg", kind === k.id ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}><Icon name={k.icon} className="size-4" /></span>
                <span><span className="block text-sm font-medium">{k.label}</span><span className="block text-xs text-slate-500">{k.desc}</span></span>
              </button>
            ))}
          </Card>
          <Card className="grid gap-4 p-4">
            <Field label="כותרת (שם בית הספר)"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            {usesRange && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="מתאריך"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
                <Field label="עד תאריך"><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
              </div>
            )}
            {(kind === "class" || kind === "student") && (
              <Field label="כיתה">
                <Select value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">כל הכיתות</option>{data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
            )}
            {kind === "teacher" && (
              <Field label="מורה">
                <Select value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                  <option value="">כל המורים המשגיחים</option>{data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </Select>
              </Field>
            )}
            {kind === "attendance" && (
              <Field label="מועד בחינה">
                <Select value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
                  <option value="">כל המועדים בטווח השבועיים הקרובים</option>
                  {[...data.sessions].sort(sortSessions).map((s) => (
                    <option key={s.id} value={s.id}>{formatDate(s.date, false)} {s.start} · {data.exams.find((e) => e.id === s.examId)?.title}</option>
                  ))}
                </Select>
              </Field>
            )}
          </Card>
        </div>

        <div className="report min-w-0">
          {kind === "overview" && <Overview data={data} sessions={inRange} title={title} from={from} to={to} />}
          {kind === "class" && <ByClass data={data} sessions={inRange} title={title} from={from} to={to} classId={classId} />}
          {kind === "teacher" && <ByTeacher data={data} sessions={inRange} title={title} from={from} to={to} teacherId={teacherId} />}
          {kind === "student" && <StudentSlips data={data} sessions={inRange} title={title} classId={classId} />}
          {kind === "attendance" && (
            <Attendance data={data} title={title}
              sessions={sessionId ? data.sessions.filter((s) => s.id === sessionId) : data.sessions.filter((s) => s.date >= isoDate(new Date()) && s.date <= addDays(isoDate(new Date()), 14)).sort(sortSessions)} />
          )}
          {kind === "conflicts" && <Conflicts data={data} title={title} conflicts={conflicts} />}
          <p className="no-print mt-3 text-center text-xs text-slate-400">{meta.label} · תצוגה מקדימה של ההדפסה</p>
        </div>
      </div>
    </>
  );
}

/* ---------------- רכיבי עזר ---------------- */

function Sheet({ title, heading, sub, children }: { title: string; heading: string; sub?: string; children: ReactNode }) {
  return (
    <section className="report-page report-sheet mb-6 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
      <header className="mb-5 flex items-end justify-between border-b-2 border-slate-800 pb-3">
        <div>
          <div className="text-xs text-slate-500">{title} · מערכת שיבוץ בחינות iTest</div>
          <h2 className="text-xl font-bold">{heading}</h2>
          {sub && <div className="text-sm text-slate-600">{sub}</div>}
        </div>
        <div className="text-xs text-slate-500">הופק: {formatDate(isoDate(new Date()), false)}</div>
      </header>
      {children}
    </section>
  );
}

const Empty = ({ text }: { text: string }) => <p className="py-8 text-center text-sm text-slate-500">{text}</p>;

function useHelpers(data: AppData) {
  return {
    exam: (s: ExamSession) => data.exams.find((e) => e.id === s.examId),
    room: (s: ExamSession) => data.rooms.find((r) => r.id === s.roomId)?.name ?? "—",
    classes: (s: ExamSession) => s.classIds.map((id) => data.classes.find((c) => c.id === id)?.name).filter(Boolean).join(", ") || "—",
    proctors: (s: ExamSession) => s.proctorIds.map((id) => data.teachers.find((t) => t.id === id)?.name).filter(Boolean).join(", ") || "—",
    time: (s: ExamSession) => { const r = sessionRange(data, s); return `${s.start}–${fromMin(r.end)}${r.extendedEnd > r.end ? ` (עד ${fromMin(r.extendedEnd)})` : ""}`; },
  };
}

type RangeProps = { data: AppData; sessions: ExamSession[]; title: string; from: string; to: string };
const rangeLabel = (from: string, to: string) => `${formatDate(from, false)} – ${formatDate(to, false)}`;

function Overview({ data, sessions, title, from, to }: RangeProps) {
  const h = useHelpers(data);
  return (
    <Sheet title={title} heading="לוח בחינות כללי" sub={rangeLabel(from, to)}>
      {sessions.length === 0 ? <Empty text="אין מבחנים בטווח התאריכים" /> : (
        <table>
          <thead><tr><th>תאריך</th><th>שעות</th><th>מבחן</th><th>שאלון</th><th>כיתות</th><th>נבחנים</th><th>חדר</th><th>משגיחים</th></tr></thead>
          <tbody>
            {sessions.map((s) => (
              <tr key={s.id}>
                <td className="whitespace-nowrap">{formatDate(s.date)}</td>
                <td className="whitespace-nowrap tabular-nums">{h.time(s)}</td>
                <td className="font-medium">{h.exam(s)?.title}</td>
                <td dir="ltr" className="text-start">{h.exam(s)?.code}</td>
                <td>{h.classes(s)}</td>
                <td className="tabular-nums">{sessionStudents(data, s).length}</td>
                <td>{h.room(s)}</td>
                <td>{h.proctors(s)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Sheet>
  );
}

function ByClass({ classId, ...p }: RangeProps & { classId: string }) {
  const h = useHelpers(p.data);
  const list = p.data.classes.filter((c) => !classId || c.id === classId);
  return <>{list.map((c) => {
    const ss = p.sessions.filter((s) => sessionStudents(p.data, s).some((st) => st.classId === c.id));
    const homeroom = p.data.teachers.find((t) => t.id === c.homeroomTeacherId)?.name;
    return (
      <Sheet key={c.id} title={p.title} heading={`לוח מבחנים – כיתה ${c.name}`} sub={`${rangeLabel(p.from, p.to)}${homeroom ? ` · מחנך/ת: ${homeroom}` : ""}`}>
        {ss.length === 0 ? <Empty text="אין מבחנים לכיתה בטווח זה" /> : (
          <table>
            <thead><tr><th>תאריך</th><th>שעות</th><th>מבחן</th><th>חדר</th><th>משגיחים</th><th>הערות</th></tr></thead>
            <tbody>{ss.map((s) => (
              <tr key={s.id}><td className="whitespace-nowrap">{formatDate(s.date)}</td><td className="whitespace-nowrap tabular-nums">{h.time(s)}</td>
                <td className="font-medium">{h.exam(s)?.title}</td><td>{h.room(s)}</td><td>{h.proctors(s)}</td><td>{s.notes}</td></tr>
            ))}</tbody>
          </table>
        )}
      </Sheet>
    );
  })}</>;
}

function ByTeacher({ teacherId, ...p }: RangeProps & { teacherId: string }) {
  const h = useHelpers(p.data);
  const list = p.data.teachers.filter((t) => (teacherId ? t.id === teacherId : p.sessions.some((s) => s.proctorIds.includes(t.id))));
  if (!list.length) return <Sheet title={p.title} heading="לוח השגחות" sub={rangeLabel(p.from, p.to)}><Empty text="אין השגחות בטווח זה" /></Sheet>;
  return <>{list.map((t) => {
    const ss = p.sessions.filter((s) => s.proctorIds.includes(t.id));
    const mins = ss.reduce((m, s) => { const r = sessionRange(p.data, s); return m + r.extendedEnd - r.start; }, 0);
    return (
      <Sheet key={t.id} title={p.title} heading={`לוח השגחות – ${t.name}`} sub={`${rangeLabel(p.from, p.to)} · ${ss.length} השגחות · ${(mins / 60).toFixed(1)} שעות`}>
        {ss.length === 0 ? <Empty text="אין השגחות בטווח זה" /> : (
          <table>
            <thead><tr><th>תאריך</th><th>שעות</th><th>מבחן</th><th>כיתות</th><th>נבחנים</th><th>חדר</th><th>משגיחים נוספים</th></tr></thead>
            <tbody>{ss.map((s) => (
              <tr key={s.id}><td className="whitespace-nowrap">{formatDate(s.date)}</td><td className="whitespace-nowrap tabular-nums">{h.time(s)}</td>
                <td className="font-medium">{h.exam(s)?.title}</td><td>{h.classes(s)}</td><td className="tabular-nums">{sessionStudents(p.data, s).length}</td><td>{h.room(s)}</td>
                <td>{s.proctorIds.filter((x) => x !== t.id).map((x) => p.data.teachers.find((y) => y.id === x)?.name).join(", ") || "—"}</td></tr>
            ))}</tbody>
          </table>
        )}
      </Sheet>
    );
  })}</>;
}

function StudentSlips({ data, sessions, title, classId }: { data: AppData; sessions: ExamSession[]; title: string; classId: string }) {
  const h = useHelpers(data);
  const classes = data.classes.filter((c) => !classId || c.id === classId);
  return <>{classes.map((c) => {
    const students = data.students.filter((s) => s.classId === c.id).sort((a, b) => a.lastName.localeCompare(b.lastName, "he"));
    return (
      <Sheet key={c.id} title={title} heading={`זימונים אישיים – כיתה ${c.name}`}>
        <div className="grid grid-cols-2 gap-3">
          {students.map((st) => {
            const ss = sessions.filter((s) => sessionStudents(data, s).some((x) => x.id === st.id));
            return (
              <div key={st.id} className="break-inside-avoid rounded-lg border border-dashed border-slate-400 p-3 text-xs">
                <div className="mb-1 flex justify-between"><b className="text-sm">{fullName(st)}</b><span>ת״ז {st.idNumber}</span></div>
                {st.extraTime > 0 && <div className="mb-1 text-amber-700">זכאות להארכת זמן: {st.extraTime}%</div>}
                {ss.length === 0 ? <div className="text-slate-500">אין מבחנים משובצים</div> : (
                  <ul className="space-y-0.5">{ss.map((s) => {
                    const r = sessionRange(data, s);
                    const end = r.start + Math.round((h.exam(s)?.durationMin ?? 60) * (1 + st.extraTime / 100));
                    return <li key={s.id}>• {formatDate(s.date, false)} {s.start}–{fromMin(end)} · <b>{h.exam(s)?.title}</b> · {h.room(s)}</li>;
                  })}</ul>
                )}
              </div>
            );
          })}
        </div>
      </Sheet>
    );
  })}</>;
}

function Attendance({ data, sessions, title }: { data: AppData; sessions: ExamSession[]; title: string }) {
  const h = useHelpers(data);
  if (!sessions.length) return <Sheet title={title} heading="רשימת נוכחות"><Empty text="אין מועדים להצגה" /></Sheet>;
  return <>{sessions.map((s) => {
    const students = sessionStudents(data, s).sort((a, b) => a.lastName.localeCompare(b.lastName, "he"));
    return (
      <Sheet key={s.id} title={title} heading={`רשימת נוכחות – ${h.exam(s)?.title}`}
        sub={`${formatDate(s.date)} · ${h.time(s)} · ${h.room(s)} · שאלון ${h.exam(s)?.code ?? "—"} · משגיחים: ${h.proctors(s)}`}>
        <table>
          <thead><tr><th style={{ width: 32 }}>#</th><th>שם התלמיד/ה</th><th>ת״ז</th><th>כיתה</th><th>הארכה</th><th style={{ width: 60 }}>עמדה</th><th style={{ width: 70 }}>נוכח/ת</th><th style={{ width: 70 }}>שעת סיום</th><th style={{ width: 110 }}>חתימה</th></tr></thead>
          <tbody>{students.map((st, i) => (
            <tr key={st.id}><td className="tabular-nums">{i + 1}</td><td className="font-medium">{fullName(st)}</td><td className="tabular-nums">{st.idNumber}</td>
              <td>{data.classes.find((c) => c.id === st.classId)?.name}</td><td>{st.extraTime ? `${st.extraTime}%` : ""}</td><td /><td /><td /><td /></tr>
          ))}</tbody>
        </table>
        <div className="mt-6 grid grid-cols-3 gap-6 text-sm">
          <div>סה״כ רשומים: <b>{students.length}</b></div><div>נוכחים: ________</div><div>חתימת משגיח/ה: ______________</div>
        </div>
      </Sheet>
    );
  })}</>;
}

function Conflicts({ data, title, conflicts }: { data: AppData; title: string; conflicts: ReturnType<typeof useStore>["conflicts"] }) {
  const h = useHelpers(data);
  const unique = [...new Map(conflicts.map((c) => [c.message, c])).values()];
  const label = { student: "תלמיד", proctor: "משגיח", room: "חדר", capacity: "קיבולת", noProctor: "ללא משגיח" };
  return (
    <Sheet title={title} heading="דוח התנגשויות ואזהרות" sub={`${unique.length} בעיות פתוחות`}>
      {unique.length === 0 ? <Empty text="✓ לא נמצאו התנגשויות. כל השיבוצים תקינים." /> : (
        <table>
          <thead><tr><th>סוג</th><th>תיאור</th><th>מועד</th><th>מבחן</th></tr></thead>
          <tbody>{unique.map((c) => {
            const s = data.sessions.find((x) => x.id === c.sessionId)!;
            return <tr key={c.message}><td>{label[c.kind]}</td><td>{c.message}</td><td className="whitespace-nowrap">{s && `${formatDate(s.date, false)} ${s.start}`}</td><td>{s && h.exam(s)?.title}</td></tr>;
          })}</tbody>
        </table>
      )}
    </Sheet>
  );
}
