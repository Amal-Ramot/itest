"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import type { Exam, Room } from "@/lib/types";
import { uid } from "@/lib/logic";
import { Badge, Button, Card, EmptyState, Field, Icon, Input, Modal, PageHeader, confirmDelete } from "@/components/ui";

const COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#ef4444", "#14b8a6"];

export default function ExamsPage() {
  const { data, upsert, remove } = useStore();
  const [exam, setExam] = useState<Exam | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const isNewExam = exam && !data.exams.some((e) => e.id === exam.id);
  const isNewRoom = room && !data.rooms.some((r) => r.id === room.id);

  return (
    <>
      <PageHeader title="מבחנים וחדרים" subtitle="שאלוני iTest ומעבדות המחשבים הזמינות לבחינה" />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">שאלוני מבחן</h2>
            <Button size="sm" onClick={() => setExam({ id: uid(), title: "", subject: "", durationMin: 90, code: "", color: COLORS[data.exams.length % COLORS.length] })}>
              <Icon name="plus" className="size-4" /> מבחן חדש</Button>
          </div>
          {data.exams.length === 0 ? <Card><EmptyState icon="file" title="אין מבחנים" /></Card> : (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.exams.map((e) => {
                const n = data.sessions.filter((s) => s.examId === e.id).length;
                return (
                  <button key={e.id} onClick={() => setExam(e)} className="group relative overflow-hidden rounded-2xl bg-white p-5 text-start ring-1 ring-slate-200/70 transition hover:shadow-md">
                    <span className="absolute inset-y-0 start-0 w-1.5" style={{ background: e.color }} />
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold">{e.title}</div>
                      <Icon name="edit" className="size-4 text-slate-300 group-hover:text-brand-500" />
                    </div>
                    <div className="mt-1 text-sm text-slate-500">{e.subject}</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Badge><Icon name="hourglass" className="size-3" />{e.durationMin} דק׳</Badge>
                      {e.code && <Badge tone="sky">שאלון {e.code}</Badge>}
                      <Badge tone={n ? "brand" : "amber"}>{n ? `${n} מועדים` : "טרם שובץ"}</Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">חדרים ומעבדות</h2>
            <Button size="sm" variant="secondary" onClick={() => setRoom({ id: uid(), name: "", computers: 30 })}><Icon name="plus" className="size-4" /> חדר</Button>
          </div>
          <Card className="divide-y divide-slate-100">
            {data.rooms.length === 0 && <EmptyState icon="monitor" title="אין חדרים" />}
            {data.rooms.map((r) => (
              <button key={r.id} onClick={() => setRoom(r)} className="flex w-full items-center gap-3 px-5 py-4 text-start hover:bg-slate-50">
                <div className="grid size-10 place-items-center rounded-xl bg-sky-50 text-sky-600"><Icon name="monitor" /></div>
                <div className="flex-1"><div className="font-medium">{r.name}</div><div className="text-xs text-slate-500">{data.sessions.filter((s) => s.roomId === r.id).length} שיבוצים</div></div>
                <Badge tone="sky">{r.computers} עמדות</Badge>
              </button>
            ))}
          </Card>
        </section>
      </div>

      {exam && (
        <Modal open title={isNewExam ? "מבחן חדש" : "עריכת מבחן"} onClose={() => setExam(null)}
          footer={<>
            {!isNewExam && <Button variant="danger" className="me-auto" onClick={() => { if (confirmDelete(`"${exam.title}" וכל השיבוצים שלו`)) { remove("exams", exam.id); setExam(null); } }}>מחיקה</Button>}
            <Button variant="secondary" onClick={() => setExam(null)}>ביטול</Button>
            <Button disabled={!exam.title || exam.durationMin <= 0} onClick={() => { upsert("exams", exam); setExam(null); }}>שמירה</Button>
          </>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="שם המבחן"><Input autoFocus value={exam.title} onChange={(e) => setExam({ ...exam, title: e.target.value })} /></Field></div>
            <Field label="מקצוע"><Input value={exam.subject} onChange={(e) => setExam({ ...exam, subject: e.target.value })} /></Field>
            <Field label="קוד שאלון iTest"><Input dir="ltr" value={exam.code ?? ""} onChange={(e) => setExam({ ...exam, code: e.target.value })} /></Field>
            <Field label="משך (דקות)"><Input type="number" min={10} step={5} value={exam.durationMin} onChange={(e) => setExam({ ...exam, durationMin: Number(e.target.value) })} /></Field>
            <Field label="צבע בלוח">
              <div className="flex flex-wrap gap-2 pt-1">
                {COLORS.map((c) => (
                  <button key={c} type="button" onClick={() => setExam({ ...exam, color: c })} aria-label={c}
                    className={`size-8 rounded-full ring-offset-2 transition ${exam.color === c ? "ring-2 ring-slate-900" : ""}`} style={{ background: c }} />
                ))}
              </div>
            </Field>
          </div>
        </Modal>
      )}
      {room && (
        <Modal open title={isNewRoom ? "חדר חדש" : "עריכת חדר"} onClose={() => setRoom(null)}
          footer={<>
            {!isNewRoom && <Button variant="danger" className="me-auto" onClick={() => { if (confirmDelete(room.name)) { remove("rooms", room.id); setRoom(null); } }}>מחיקה</Button>}
            <Button variant="secondary" onClick={() => setRoom(null)}>ביטול</Button>
            <Button disabled={!room.name} onClick={() => { upsert("rooms", room); setRoom(null); }}>שמירה</Button>
          </>}>
          <div className="grid gap-4">
            <Field label="שם החדר"><Input autoFocus value={room.name} onChange={(e) => setRoom({ ...room, name: e.target.value })} /></Field>
            <Field label="מספר עמדות מחשב"><Input type="number" min={1} value={room.computers} onChange={(e) => setRoom({ ...room, computers: Number(e.target.value) })} /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
