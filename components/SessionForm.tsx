"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import type { ExamSession } from "@/lib/types";
import { findConflicts, fromMin, fullName, isoDate, sessionRange, sessionStudents, uid } from "@/lib/logic";
import { Badge, Button, Chip, Field, Icon, Input, Modal, Select, confirmDelete, cx } from "./ui";

export function newSession(partial?: Partial<ExamSession>): ExamSession {
  return {
    id: uid(), examId: "", date: isoDate(new Date()), start: "08:30", roomId: "",
    proctorIds: [], classIds: [], extraStudentIds: [], excludedStudentIds: [], notes: "", ...partial,
  };
}

export function SessionForm({ session, onClose, isNew }: { session: ExamSession; onClose: () => void; isNew?: boolean }) {
  const { data, upsert, remove } = useStore();
  const [s, setS] = useState<ExamSession>(session);
  const [q, setQ] = useState("");
  const [showStudents, setShowStudents] = useState(false);
  const set = <K extends keyof ExamSession>(k: K, v: ExamSession[K]) => setS((p) => ({ ...p, [k]: v }));
  const toggle = (k: "proctorIds" | "classIds" | "extraStudentIds" | "excludedStudentIds", id: string) =>
    setS((p) => ({ ...p, [k]: p[k].includes(id) ? p[k].filter((x) => x !== id) : [...p[k], id] }));

  const preview = useMemo(() => {
    const d = { ...data, sessions: [...data.sessions.filter((x) => x.id !== s.id), s] };
    const students = sessionStudents(d, s);
    const range = sessionRange(d, s);
    const conflicts = findConflicts(d).filter((c) => c.sessionId === s.id);
    return { students, range, conflicts };
  }, [data, s]);

  const room = data.rooms.find((r) => r.id === s.roomId);
  const valid = s.examId && s.date && s.start;

  const searchResults = q.trim()
    ? data.students.filter((st) => !s.classIds.includes(st.classId) && (fullName(st).includes(q) || st.idNumber.includes(q))).slice(0, 6)
    : [];

  const save = () => { upsert("sessions", s); onClose(); };

  return (
    <Modal
      open wide onClose={onClose} title={isNew ? "שיבוץ מבחן חדש" : "עריכת שיבוץ"}
      footer={
        <>
          {!isNew && (
            <Button variant="danger" className="me-auto" onClick={() => { if (confirmDelete("השיבוץ")) { remove("sessions", s.id); onClose(); } }}>
              <Icon name="trash" className="size-4" /> מחיקה
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>ביטול</Button>
          <Button disabled={!valid} onClick={save}><Icon name="check" className="size-4" /> שמירה</Button>
        </>
      }
    >
      <div className="grid gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="מבחן">
            <Select value={s.examId} onChange={(e) => set("examId", e.target.value)}>
              <option value="">בחירת מבחן…</option>
              {data.exams.map((e) => <option key={e.id} value={e.id}>{e.title} ({e.durationMin} דק׳)</option>)}
            </Select>
          </Field>
          <Field label="חדר / מעבדה">
            <Select value={s.roomId} onChange={(e) => set("roomId", e.target.value)}>
              <option value="">בחירת חדר…</option>
              {data.rooms.map((r) => <option key={r.id} value={r.id}>{r.name} · {r.computers} עמדות</option>)}
            </Select>
          </Field>
          <Field label="תאריך"><Input type="date" value={s.date} onChange={(e) => set("date", e.target.value)} /></Field>
          <Field label="שעת התחלה"><Input type="time" step={300} value={s.start} onChange={(e) => set("start", e.target.value)} /></Field>
        </div>

        <Field label="כיתות נבחנות">
          <div className="flex flex-wrap gap-2">
            {data.classes.map((c) => (
              <Chip key={c.id} active={s.classIds.includes(c.id)} onClick={() => toggle("classIds", c.id)}>
                {c.name} <span className="opacity-70">({data.students.filter((x) => x.classId === c.id).length})</span>
              </Chip>
            ))}
            {data.classes.length === 0 && <span className="text-sm text-slate-500">אין כיתות במערכת</span>}
          </div>
        </Field>

        <Field label="משגיחים">
          <div className="flex flex-wrap gap-2">
            {data.teachers.map((t) => (
              <Chip key={t.id} active={s.proctorIds.includes(t.id)} onClick={() => toggle("proctorIds", t.id)}>{t.name}</Chip>
            ))}
          </div>
        </Field>

        <Field label="הוספת תלמידים בודדים (מכיתות אחרות)">
          <div className="relative">
            <Input placeholder="חיפוש לפי שם או ת״ז…" value={q} onChange={(e) => setQ(e.target.value)} />
            {searchResults.length > 0 && (
              <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200">
                {searchResults.map((st) => (
                  <button key={st.id} type="button" className="flex w-full items-center justify-between px-3 py-2 text-start text-sm hover:bg-slate-50"
                    onClick={() => { if (!s.extraStudentIds.includes(st.id)) toggle("extraStudentIds", st.id); setQ(""); }}>
                    <span>{fullName(st)}</span>
                    <span className="text-xs text-slate-500">{data.classes.find((c) => c.id === st.classId)?.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {s.extraStudentIds.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {s.extraStudentIds.map((id) => {
                const st = data.students.find((x) => x.id === id);
                return st && (
                  <Badge key={id} tone="sky" className="py-1">
                    {fullName(st)}
                    <button type="button" onClick={() => toggle("extraStudentIds", id)} aria-label="הסרה"><Icon name="x" className="size-3" /></button>
                  </Badge>
                );
              })}
            </div>
          )}
        </Field>

        {/* סיכום חי */}
        <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-100">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            <span className="flex items-center gap-1.5"><Icon name="users" className="size-4 text-slate-400" />
              <b className={cx(room && preview.students.length > room.computers && "text-rose-600")}>{preview.students.length}</b>
              {room ? ` / ${room.computers} עמדות` : " תלמידים"}
            </span>
            {s.examId && (
              <span className="flex items-center gap-1.5"><Icon name="clock" className="size-4 text-slate-400" />
                {s.start}–{fromMin(preview.range.end)}
                {preview.range.extendedEnd > preview.range.end && <span className="text-slate-500">(הארכת זמן עד {fromMin(preview.range.extendedEnd)})</span>}
              </span>
            )}
            <button type="button" className="ms-auto text-sm font-medium text-brand-600 hover:underline" onClick={() => setShowStudents((v) => !v)}>
              {showStudents ? "הסתרת רשימת התלמידים" : "ניהול רשימת התלמידים"}
            </button>
          </div>

          {valid && preview.conflicts.length > 0 ? (
            <ul className="mt-3 space-y-1.5">
              {[...new Set(preview.conflicts.map((c) => c.message))].slice(0, 6).map((m) => (
                <li key={m} className="flex items-start gap-2 text-sm text-rose-700"><Icon name="alert" className="mt-0.5 size-4 shrink-0" />{m}</li>
              ))}
            </ul>
          ) : valid ? (
            <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700"><Icon name="check" className="size-4" /> אין התנגשויות בשיבוץ</p>
          ) : null}

          {showStudents && (
            <div className="mt-4 max-h-56 overflow-y-auto rounded-xl bg-white p-2 ring-1 ring-slate-200 scrollbar-thin">
              {data.students.filter((st) => s.classIds.includes(st.classId) || s.extraStudentIds.includes(st.id)).map((st) => {
                const excluded = s.excludedStudentIds.includes(st.id);
                return (
                  <label key={st.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
                    <input type="checkbox" className="size-4 accent-brand-600" checked={!excluded} onChange={() => toggle("excludedStudentIds", st.id)} />
                    <span className={cx("flex-1", excluded && "text-slate-400 line-through")}>{fullName(st)}</span>
                    {st.extraTime > 0 && <Badge tone="amber">+{st.extraTime}%</Badge>}
                    <span className="text-xs text-slate-400">{data.classes.find((c) => c.id === st.classId)?.name}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <Field label="הערות"><Input value={s.notes ?? ""} onChange={(e) => set("notes", e.target.value)} placeholder="לדוגמה: להביא אוזניות" /></Field>
      </div>
    </Modal>
  );
}
