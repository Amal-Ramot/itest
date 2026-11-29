"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import type { ClassGroup, ExamSession } from "@/lib/types";
import { fullName, sessionStudents, sortSessions, uid } from "@/lib/logic";
import { Badge, Button, Card, EmptyState, Field, Icon, Input, Modal, PageHeader, Select, confirmDelete } from "@/components/ui";
import { MasterDetail, Avatar } from "@/components/MasterDetail";
import { SessionRow } from "@/components/SessionCard";
import { SessionForm, newSession } from "@/components/SessionForm";
import { useQueryId } from "@/components/useQueryId";

export default function ClassesPage() {
  const { data, upsert, remove } = useStore();
  const [id, setId] = useQueryId();
  const [q, setQ] = useState("");
  const [form, setForm] = useState<ClassGroup | null>(null);
  const [editing, setEditing] = useState<{ s: ExamSession; isNew?: boolean } | null>(null);

  const items = data.classes.filter((c) => c.name.includes(q) || c.grade.includes(q));
  const cls = data.classes.find((c) => c.id === id);
  const students = cls ? data.students.filter((s) => s.classId === cls.id) : [];
  const sessions = cls ? data.sessions.filter((s) => sessionStudents(data, s).some((st) => st.classId === cls.id)).sort(sortSessions) : [];
  const homeroom = data.teachers.find((t) => t.id === cls?.homeroomTeacherId);

  return (
    <>
      <PageHeader title="כיתות" subtitle="לוח מבחנים ורשימת תלמידים לכל כיתה"
        actions={<Button onClick={() => setForm({ id: uid(), name: "", grade: "י" })}><Icon name="plus" className="size-4" /> כיתה חדשה</Button>} />
      <MasterDetail
        items={items} selectedId={cls ? id : ""} onSelect={setId} search={q} onSearch={setQ} emptyText="אין כיתות"
        renderItem={(c) => (
          <>
            <Avatar text={c.name} />
            <div className="flex-1"><div className="font-medium">{c.name}</div>
              <div className="text-xs text-slate-500">{data.students.filter((s) => s.classId === c.id).length} תלמידים</div></div>
            <Badge>שכבה {c.grade}</Badge>
          </>
        )}
        detail={cls && (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Avatar text={cls.name} />
                  <div>
                    <h2 className="text-xl font-bold">כיתה {cls.name}</h2>
                    <p className="text-sm text-slate-500">שכבה {cls.grade} · מחנך/ת: {homeroom?.name ?? "—"} · {students.length} תלמידים</p>
                  </div>
                </div>
                <div className="no-print flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => window.print()}><Icon name="printer" className="size-4" /> הדפסה</Button>
                  <Button variant="secondary" size="sm" onClick={() => setForm(cls)}><Icon name="edit" className="size-4" /> עריכה</Button>
                  <Button size="sm" onClick={() => setEditing({ s: newSession({ classIds: [cls.id] }), isNew: true })}><Icon name="plus" className="size-4" /> שיבוץ לכיתה</Button>
                </div>
              </div>
            </Card>
            <div>
              <h3 className="mb-3 font-semibold">לוח מבחנים</h3>
              {sessions.length ? <div className="space-y-2">{sessions.map((s) => <SessionRow key={s.id} session={s} onClick={() => setEditing({ s })} />)}</div>
                : <Card><EmptyState icon="calendar" title="אין מבחנים משובצים לכיתה" /></Card>}
            </div>
            <Card className="overflow-hidden">
              <h3 className="border-b border-slate-100 px-5 py-3 font-semibold">תלמידי הכיתה</h3>
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500"><tr><th className="px-5 py-2 text-start font-medium">שם</th><th className="px-5 py-2 text-start font-medium">ת״ז</th><th className="px-5 py-2 text-start font-medium">התאמות</th><th className="px-5 py-2 text-start font-medium">מבחנים</th></tr></thead>
                <tbody>
                  {students.map((st) => (
                    <tr key={st.id} className="border-t border-slate-100">
                      <td className="px-5 py-2 font-medium">{fullName(st)}</td>
                      <td className="px-5 py-2 tabular-nums text-slate-500">{st.idNumber}</td>
                      <td className="px-5 py-2">{st.extraTime ? <Badge tone="amber">+{st.extraTime}% זמן</Badge> : "—"}</td>
                      <td className="px-5 py-2 tabular-nums">{data.sessions.filter((s) => sessionStudents(data, s).some((x) => x.id === st.id)).length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>
        )}
      />

      {form && (
        <Modal open title={data.classes.some((c) => c.id === form.id) ? "עריכת כיתה" : "כיתה חדשה"} onClose={() => setForm(null)}
          footer={<>
            {data.classes.some((c) => c.id === form.id) && <Button variant="danger" className="me-auto" onClick={() => { if (confirmDelete(`כיתה ${form.name} וכל תלמידיה`)) { remove("classes", form.id); setForm(null); setId(""); } }}>מחיקה</Button>}
            <Button variant="secondary" onClick={() => setForm(null)}>ביטול</Button>
            <Button disabled={!form.name} onClick={() => { upsert("classes", form); setId(form.id); setForm(null); }}>שמירה</Button>
          </>}>
          <div className="grid gap-4">
            <Field label="שם הכיתה"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="לדוגמה: י'3" autoFocus /></Field>
            <Field label="שכבה">
              <Select value={form.grade} onChange={(e) => setForm({ ...form, grade: e.target.value })}>
                {["ז", "ח", "ט", "י", "יא", "יב"].map((g) => <option key={g}>{g}</option>)}
              </Select>
            </Field>
            <Field label="מחנך/ת">
              <Select value={form.homeroomTeacherId ?? ""} onChange={(e) => setForm({ ...form, homeroomTeacherId: e.target.value || undefined })}>
                <option value="">ללא</option>{data.teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
            </Field>
          </div>
        </Modal>
      )}
      {editing && <SessionForm session={editing.s} isNew={editing.isNew} onClose={() => setEditing(null)} />}
    </>
  );
}
