"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import type { ExamSession, Teacher } from "@/lib/types";
import { sessionRange, sortSessions, uid } from "@/lib/logic";
import { Badge, Button, Card, EmptyState, Field, Icon, Input, Modal, PageHeader, confirmDelete } from "@/components/ui";
import { MasterDetail, Avatar } from "@/components/MasterDetail";
import { SessionRow } from "@/components/SessionCard";
import { SessionForm, newSession } from "@/components/SessionForm";
import { useQueryId } from "@/components/useQueryId";

export default function TeachersPage() {
  const { data, upsert, remove, conflicts } = useStore();
  const [id, setId] = useQueryId();
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Teacher | null>(null);
  const [editing, setEditing] = useState<{ s: ExamSession; isNew?: boolean } | null>(null);

  const load = (tid: string) => data.sessions.filter((s) => s.proctorIds.includes(tid));
  const minutes = (tid: string) => load(tid).reduce((m, s) => { const r = sessionRange(data, s); return m + r.extendedEnd - r.start; }, 0);
  const items = data.teachers.filter((t) => t.name.includes(q) || t.subject.includes(q));
  const t = data.teachers.find((x) => x.id === id);
  const sessions = t ? load(t.id).sort(sortSessions) : [];
  const tConflicts = t ? conflicts.filter((c) => c.kind === "proctor" && c.entityId === t.id) : [];

  return (
    <>
      <PageHeader title="מורים ומשגיחים" subtitle="מעקב אחר שיבוצי השגחה ועומס לכל מורה"
        actions={<Button onClick={() => setForm({ id: uid(), name: "", subject: "" })}><Icon name="plus" className="size-4" /> מורה חדש/ה</Button>} />
      <MasterDetail
        items={items} selectedId={t ? id : ""} onSelect={setId} search={q} onSearch={setQ} emptyText="אין מורים"
        renderItem={(x) => (
          <>
            <Avatar text={x.name} color="#0ea5e9" />
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{x.name}</div><div className="text-xs text-slate-500">{x.subject}</div></div>
            <Badge tone={load(x.id).length ? "brand" : "slate"}>{load(x.id).length} השגחות</Badge>
          </>
        )}
        detail={t && (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Avatar text={t.name} color="#0ea5e9" />
                  <div>
                    <h2 className="text-xl font-bold">{t.name}</h2>
                    <p className="text-sm text-slate-500">{t.subject}{t.email ? ` · ${t.email}` : ""}</p>
                  </div>
                </div>
                <div className="no-print flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => window.print()}><Icon name="printer" className="size-4" /> הדפסה</Button>
                  <Button variant="secondary" size="sm" onClick={() => setForm(t)}><Icon name="edit" className="size-4" /> עריכה</Button>
                  <Button size="sm" onClick={() => setEditing({ s: newSession({ proctorIds: [t.id] }), isNew: true })}><Icon name="plus" className="size-4" /> שיבוץ השגחה</Button>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 p-3"><div className="text-xl font-bold">{sessions.length}</div><div className="text-xs text-slate-500">השגחות</div></div>
                <div className="rounded-xl bg-slate-50 p-3"><div className="text-xl font-bold">{(minutes(t.id) / 60).toFixed(1)}</div><div className="text-xs text-slate-500">שעות השגחה</div></div>
                <div className="rounded-xl bg-slate-50 p-3"><div className={`text-xl font-bold ${tConflicts.length ? "text-rose-600" : ""}`}>{new Set(tConflicts.map((c) => c.sessionId)).size}</div><div className="text-xs text-slate-500">חפיפות</div></div>
              </div>
            </Card>
            <div>
              <h3 className="mb-3 font-semibold">לוח השגחות</h3>
              {sessions.length ? <div className="space-y-2">{sessions.map((s) => <SessionRow key={s.id} session={s} onClick={() => setEditing({ s })} />)}</div>
                : <Card><EmptyState icon="teacher" title="אין השגחות משובצות" /></Card>}
            </div>
          </div>
        )}
      />
      {form && (
        <Modal open title={data.teachers.some((x) => x.id === form.id) ? "עריכת מורה" : "מורה חדש/ה"} onClose={() => setForm(null)}
          footer={<>
            {data.teachers.some((x) => x.id === form.id) && <Button variant="danger" className="me-auto" onClick={() => { if (confirmDelete(form.name)) { remove("teachers", form.id); setForm(null); setId(""); } }}>מחיקה</Button>}
            <Button variant="secondary" onClick={() => setForm(null)}>ביטול</Button>
            <Button disabled={!form.name} onClick={() => { upsert("teachers", form); setId(form.id); setForm(null); }}>שמירה</Button>
          </>}>
          <div className="grid gap-4">
            <Field label="שם מלא"><Input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="מקצוע"><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></Field>
            <Field label="דוא״ל (רשות)"><Input type="email" dir="ltr" value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          </div>
        </Modal>
      )}
      {editing && <SessionForm session={editing.s} isNew={editing.isNew} onClose={() => setEditing(null)} />}
    </>
  );
}
