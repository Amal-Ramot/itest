import type { AppData, Conflict, ExamSession, Student } from "./types";

export const uid = () =>
  Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};
export const fromMin = (min: number) => {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

export const fullName = (s: Pick<Student, "firstName" | "lastName">) =>
  `${s.firstName} ${s.lastName}`;

/** כל התלמידים המשובצים למועד: תלמידי הכיתות + תוספות − החרגות */
export function sessionStudents(data: AppData, session: ExamSession): Student[] {
  const excluded = new Set(session.excludedStudentIds);
  const ids = new Set<string>();
  for (const s of data.students) {
    if (session.classIds.includes(s.classId) && !excluded.has(s.id)) ids.add(s.id);
  }
  for (const id of session.extraStudentIds) if (!excluded.has(id)) ids.add(id);
  return data.students.filter((s) => ids.has(s.id));
}

/** משך מקסימלי כולל הארכת זמן של התלמידים במועד */
export function sessionRange(data: AppData, session: ExamSession) {
  const exam = data.exams.find((e) => e.id === session.examId);
  const base = exam?.durationMin ?? 60;
  const students = sessionStudents(data, session);
  const maxExtra = students.reduce((m, s) => Math.max(m, s.extraTime || 0), 0);
  const start = toMin(session.start);
  const end = start + base;
  const extendedEnd = start + Math.round(base * (1 + maxExtra / 100));
  return { start, end, extendedEnd };
}

const overlaps = (a: { start: number; extendedEnd: number }, b: { start: number; extendedEnd: number }) =>
  a.start < b.extendedEnd && b.start < a.extendedEnd;

export function findConflicts(data: AppData): Conflict[] {
  const out: Conflict[] = [];
  const ranges = new Map(data.sessions.map((s) => [s.id, sessionRange(data, s)]));
  const studentsBy = new Map(
    data.sessions.map((s) => [s.id, new Set(sessionStudents(data, s).map((x) => x.id))]),
  );
  const exam = (id: string) => data.exams.find((e) => e.id === id)?.title ?? "מבחן";

  for (const s of data.sessions) {
    const room = data.rooms.find((r) => r.id === s.roomId);
    const count = studentsBy.get(s.id)!.size;
    if (room && count > room.computers) {
      out.push({
        kind: "capacity",
        sessionId: s.id,
        entityId: room.id,
        message: `ב"${room.name}" יש ${room.computers} עמדות, אך משובצים ${count} תלמידים (${exam(s.examId)})`,
      });
    }
    if (s.proctorIds.length === 0) {
      out.push({ kind: "noProctor", sessionId: s.id, message: `לא שובץ משגיח ל"${exam(s.examId)}"` });
    }
  }

  for (let i = 0; i < data.sessions.length; i++) {
    for (let j = i + 1; j < data.sessions.length; j++) {
      const a = data.sessions[i];
      const b = data.sessions[j];
      if (a.date !== b.date) continue;
      if (!overlaps(ranges.get(a.id)!, ranges.get(b.id)!)) continue;

      if (a.roomId === b.roomId) {
        const room = data.rooms.find((r) => r.id === a.roomId);
        const msg = `החדר "${room?.name}" תפוס בו־זמנית: ${exam(a.examId)} / ${exam(b.examId)}`;
        out.push({ kind: "room", sessionId: a.id, otherSessionId: b.id, entityId: a.roomId, message: msg });
        out.push({ kind: "room", sessionId: b.id, otherSessionId: a.id, entityId: a.roomId, message: msg });
      }
      for (const p of a.proctorIds) {
        if (!b.proctorIds.includes(p)) continue;
        const t = data.teachers.find((x) => x.id === p);
        const msg = `${t?.name} משגיח/ה בשני מבחנים חופפים`;
        out.push({ kind: "proctor", sessionId: a.id, otherSessionId: b.id, entityId: p, message: msg });
        out.push({ kind: "proctor", sessionId: b.id, otherSessionId: a.id, entityId: p, message: msg });
      }
      const sa = studentsBy.get(a.id)!;
      for (const sid of studentsBy.get(b.id)!) {
        if (!sa.has(sid)) continue;
        const st = data.students.find((x) => x.id === sid);
        const msg = `${st ? fullName(st) : "תלמיד"} משובץ/ת לשני מבחנים חופפים`;
        out.push({ kind: "student", sessionId: a.id, otherSessionId: b.id, entityId: sid, message: msg });
        out.push({ kind: "student", sessionId: b.id, otherSessionId: a.id, entityId: sid, message: msg });
      }
    }
  }
  return out;
}

/* ---------- תאריכים ---------- */
export const HEB_DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

export const isoDate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
export const parseDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (iso: string, n: number) => {
  const d = parseDate(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};
export const weekStart = (iso: string) => {
  const d = parseDate(iso);
  d.setDate(d.getDate() - d.getDay());
  return isoDate(d);
};
export const formatDate = (iso: string, withDay = true) => {
  const d = parseDate(iso);
  const base = `${d.getDate()}.${d.getMonth() + 1}.${String(d.getFullYear()).slice(2)}`;
  return withDay ? `יום ${HEB_DAYS[d.getDay()]}, ${base}` : base;
};

export const sortSessions = (a: ExamSession, b: ExamSession) =>
  a.date.localeCompare(b.date) || a.start.localeCompare(b.start);

/* ---------- CSV ---------- */
export function toCSV(rows: (string | number)[][]) {
  return (
    "﻿" +
    rows
      .map((r) =>
        r
          .map((c) => {
            const v = String(c ?? "");
            return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
          })
          .join(","),
      )
      .join("\n")
  );
}

export function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cur); cur = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); rows.push(row); row = []; cur = "";
    } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

export function download(filename: string, content: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
