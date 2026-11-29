"use client";
import { useRef, useState } from "react";
import { useStore } from "@/lib/store";
import type { ClassGroup, ExamSession, Student } from "@/lib/types";
import { download, fullName, parseCSV, sessionStudents, sortSessions, toCSV, uid } from "@/lib/logic";
import { Badge, Button, Card, EmptyState, Field, Icon, Input, Modal, PageHeader, Select, confirmDelete, cx } from "@/components/ui";
import { SessionRow } from "@/components/SessionCard";
import { SessionForm } from "@/components/SessionForm";

export default function StudentsPage() {
  const { data, upsert, remove, bulkAdd } = useStore();
  const [q, setQ] = useState("");
  const [classId, setClassId] = useState("");
  const [onlyUnscheduled, setOnlyUnscheduled] = useState(false);
  const [form, setForm] = useState<Student | null>(null);
  const [view, setView] = useState<Student | null>(null);
  const [editing, setEditing] = useState<ExamSession | null>(null);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const sessionsOf = (sid: string) => data.sessions.filter((s) => sessionStudents(data, s).some((x) => x.id === sid)).sort(sortSessions);
  const counts = new Map<string, number>();
  for (const s of data.sessions) for (const st of sessionStudents(data, s)) counts.set(st.id, (counts.get(st.id) ?? 0) + 1);

  const rows = data.students
    .filter((s) => (!classId || s.classId === classId) && (!q || fullName(s).includes(q) || s.idNumber.includes(q)) && (!onlyUnscheduled || !counts.get(s.id)))
    .sort((a, b) => a.lastName.localeCompare(b.lastName, "he"));
  const className = (id: string) => data.classes.find((c) => c.id === id)?.name ?? "—";

  const importCSV = async (file: File) => {
    const rowsIn = parseCSV(await file.text());
    const header = rowsIn[0]?.map((h) => h.trim());
    const hasHeader = header && /שם|first|name/i.test(header.join(","));
    const body = hasHeader ? rowsIn.slice(1) : rowsIn;
    const newClasses: ClassGroup[] = [];
    const findClass = (name: string) => {
      const n = name.trim();
      const found = data.classes.find((c) => c.name === n) ?? newClasses.find((c) => c.name === n);
      if (found) return found.id;
      const c: ClassGroup = { id: uid(), name: n, grade: n.replace(/['׳"]?\d+$/, "") || "י" };
      newClasses.push(c);
      return c.id;
    };
    const students: Student[] = body.filter((r) => r[0]?.trim()).map((r) => ({
      id: uid(), firstName: r[0].trim(), lastName: (r[1] ?? "").trim(), idNumber: (r[2] ?? "").trim(),
      classId: findClass(r[3] || "כללי"), extraTime: Number(String(r[4] ?? "").replace("%", "")) || 0,
    }));
    if (newClasses.length) bulkAdd("classes", newClasses);
    bulkAdd("students", students);
    setMsg(`יובאו ${students.length} תלמידים${newClasses.length ? ` ונוצרו ${newClasses.length} כיתות חדשות` : ""}`);
    setTimeout(() => setMsg(""), 5000);
  };

  const exportCSV = () =>
    download("students.csv", toCSV([["שם פרטי", "שם משפחה", "ת״ז", "כיתה", "הארכת זמן %", "מספר מבחנים"],
      ...rows.map((s) => [s.firstName, s.lastName, s.idNumber, className(s.classId), s.extraTime, counts.get(s.id) ?? 0])]));

  return (
    <>
      <PageHeader title="תלמידים" subtitle={`${data.students.length} תלמידים במערכת · ניהול התאמות ושיבוצים אישיים`}
        actions={<>
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importCSV(f); e.target.value = ""; }} />
          <Button variant="secondary" onClick={() => fileRef.current?.click()}><Icon name="upload" className="size-4" /> ייבוא CSV</Button>
          <Button variant="secondary" onClick={exportCSV}><Icon name="download" className="size-4" /> ייצוא</Button>
          <Button onClick={() => setForm({ id: uid(), firstName: "", lastName: "", idNumber: "", classId: classId || data.classes[0]?.id || "", extraTime: 0 })}>
            <Icon name="plus" className="size-4" /> תלמיד/ה חדש/ה
          </Button>
        </>} />

      {msg && <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800"><Icon name="check" className="size-4" />{msg}</div>}

      <Card className="mb-4 flex flex-wrap items-center gap-3 p-3">
        <div className="relative min-w-56 flex-1">
          <Icon name="search" className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-slate-400" />
          <Input className="ps-9" placeholder="חיפוש לפי שם או ת״ז…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select className="w-auto" value={classId} onChange={(e) => setClassId(e.target.value)}>
          <option value="">כל הכיתות</option>{data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" className="size-4 accent-brand-600" checked={onlyUnscheduled} onChange={(e) => setOnlyUnscheduled(e.target.checked)} /> רק ללא שיבוץ
        </label>
      </Card>

      <Card className="overflow-x-auto">
        {rows.length === 0 ? <EmptyState icon="users" title="לא נמצאו תלמידים" text="ניתן לייבא קובץ CSV בפורמט: שם פרטי, שם משפחה, ת״ז, כיתה, הארכת זמן" /> : (
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>{["שם", "ת״ז", "כיתה", "התאמות", "מבחנים משובצים", ""].map((h) => <th key={h} className="px-5 py-3 text-start font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50/70" onClick={() => setView(s)}>
                  <td className="px-5 py-2.5 font-medium">{fullName(s)}</td>
                  <td className="px-5 py-2.5 tabular-nums text-slate-500">{s.idNumber}</td>
                  <td className="px-5 py-2.5"><Badge>{className(s.classId)}</Badge></td>
                  <td className="px-5 py-2.5">{s.extraTime ? <Badge tone="amber">+{s.extraTime}% זמן</Badge> : <span className="text-slate-300">—</span>}</td>
                  <td className="px-5 py-2.5"><span className={cx("font-semibold tabular-nums", !counts.get(s.id) && "text-amber-600")}>{counts.get(s.id) ?? 0}</span></td>
                  <td className="px-5 py-2.5 text-end">
                    <button className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-brand-600" onClick={(e) => { e.stopPropagation(); setForm(s); }} aria-label="עריכה"><Icon name="edit" className="size-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {view && (
        <Modal open wide title={`לוח מבחנים – ${fullName(view)}`} onClose={() => setView(null)}
          footer={<Button variant="secondary" onClick={() => { setForm(view); setView(null); }}><Icon name="edit" className="size-4" /> עריכת פרטים</Button>}>
          <div className="mb-4 flex flex-wrap gap-2 text-sm">
            <Badge>כיתה {className(view.classId)}</Badge><Badge>ת״ז {view.idNumber}</Badge>
            {view.extraTime > 0 && <Badge tone="amber">הארכת זמן {view.extraTime}%</Badge>}
          </div>
          {sessionsOf(view.id).length ? (
            <div className="space-y-2">{sessionsOf(view.id).map((s) => <SessionRow key={s.id} session={s} onClick={() => { setView(null); setEditing(s); }} />)}</div>
          ) : <EmptyState icon="calendar" title="התלמיד/ה אינו/ה משובץ/ת לאף מבחן" />}
        </Modal>
      )}

      {form && (
        <Modal open title={data.students.some((x) => x.id === form.id) ? "עריכת תלמיד/ה" : "תלמיד/ה חדש/ה"} onClose={() => setForm(null)}
          footer={<>
            {data.students.some((x) => x.id === form.id) && <Button variant="danger" className="me-auto" onClick={() => { if (confirmDelete(fullName(form))) { remove("students", form.id); setForm(null); } }}>מחיקה</Button>}
            <Button variant="secondary" onClick={() => setForm(null)}>ביטול</Button>
            <Button disabled={!form.firstName || !form.classId} onClick={() => { upsert("students", form); setForm(null); }}>שמירה</Button>
          </>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="שם פרטי"><Input autoFocus value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></Field>
            <Field label="שם משפחה"><Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></Field>
            <Field label="תעודת זהות"><Input inputMode="numeric" value={form.idNumber} onChange={(e) => setForm({ ...form, idNumber: e.target.value })} /></Field>
            <Field label="כיתה">
              <Select value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                {data.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="הארכת זמן">
              <Select value={form.extraTime} onChange={(e) => setForm({ ...form, extraTime: Number(e.target.value) })}>
                {[0, 25, 33, 50].map((v) => <option key={v} value={v}>{v ? `${v}%` : "ללא"}</option>)}
              </Select>
            </Field>
            <Field label="הערות"><Input value={form.notes ?? ""} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      {editing && <SessionForm session={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
