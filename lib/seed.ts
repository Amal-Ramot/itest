import type { AppData, Student } from "./types";
import { addDays, isoDate, weekStart } from "./logic";

const FIRST = ["נועה","איתי","מאיה","יונתן","תמר","אורי","שירה","דניאל","יעל","עומר","ליה","אדם","רוני","נדב","הילה","עידו","אביגיל","יואב","מיכל","אריאל","שקד","גיא","טליה","רועי"];
const LAST = ["כהן","לוי","מזרחי","פרץ","ביטון","אברהם","פרידמן","שפירא","דהן","אזולאי","גבאי","חדד","אוחיון","קליין","רוזן","בן דוד"];

export function createSeed(): AppData {
  const teachers = [
    { id: "t1", name: "רחל אבירם", subject: "מתמטיקה" },
    { id: "t2", name: "משה גולן", subject: "אנגלית" },
    { id: "t3", name: "דנה שלו", subject: "היסטוריה" },
    { id: "t4", name: "אבי ברק", subject: "מדעי המחשב" },
    { id: "t5", name: "ענת יוסף", subject: "תנ\"ך" },
    { id: "t6", name: "יוסי נחום", subject: "פיזיקה" },
    { id: "t7", name: "ליאת מור", subject: "ספרות" },
  ];
  const classes = [
    { id: "c1", name: "י'1", grade: "י", homeroomTeacherId: "t1" },
    { id: "c2", name: "י'2", grade: "י", homeroomTeacherId: "t2" },
    { id: "c3", name: "יא'1", grade: "יא", homeroomTeacherId: "t3" },
    { id: "c4", name: "יא'2", grade: "יא", homeroomTeacherId: "t4" },
    { id: "c5", name: "יב'1", grade: "יב", homeroomTeacherId: "t5" },
  ];
  const students: Student[] = [];
  let n = 0;
  classes.forEach((c, ci) => {
    const size = 14 + ((ci * 3) % 6);
    for (let i = 0; i < size; i++) {
      n++;
      students.push({
        id: `s${n}`,
        firstName: FIRST[(n * 7 + ci) % FIRST.length],
        lastName: LAST[(n * 5 + i) % LAST.length],
        idNumber: String(300000000 + n * 7919).slice(0, 9),
        classId: c.id,
        extraTime: n % 9 === 0 ? 50 : n % 5 === 0 ? 25 : 0,
      });
    }
  });
  const exams = [
    { id: "e1", title: "מתמטיקה – 571", subject: "מתמטיקה", durationMin: 105, code: "035571", color: "#6366f1" },
    { id: "e2", title: "אנגלית – מודול E", subject: "אנגלית", durationMin: 90, code: "016582", color: "#0ea5e9" },
    { id: "e3", title: "היסטוריה – בגרות דיגיטלית", subject: "היסטוריה", durationMin: 120, code: "022281", color: "#f59e0b" },
    { id: "e4", title: "מדעי המחשב – יסודות", subject: "מדעי המחשב", durationMin: 90, code: "899371", color: "#10b981" },
    { id: "e5", title: "תנ\"ך – מבחן מתכונת", subject: "תנ\"ך", durationMin: 90, code: "001281", color: "#ec4899" },
  ];
  const rooms = [
    { id: "r1", name: "מעבדת מחשבים 1", computers: 30 },
    { id: "r2", name: "מעבדת מחשבים 2", computers: 24 },
    { id: "r3", name: "ספרייה", computers: 16 },
  ];
  const ws = weekStart(isoDate(new Date()));
  const sessions = [
    { id: "x1", examId: "e1", date: addDays(ws, 1), start: "08:30", roomId: "r1", proctorIds: ["t1", "t6"], classIds: ["c1"], extraStudentIds: [], excludedStudentIds: [] },
    { id: "x2", examId: "e2", date: addDays(ws, 1), start: "10:30", roomId: "r2", proctorIds: ["t2"], classIds: ["c2"], extraStudentIds: [], excludedStudentIds: [] },
    { id: "x3", examId: "e3", date: addDays(ws, 2), start: "08:30", roomId: "r1", proctorIds: ["t3"], classIds: ["c3", "c4"], extraStudentIds: [], excludedStudentIds: [] },
    { id: "x4", examId: "e4", date: addDays(ws, 3), start: "09:00", roomId: "r2", proctorIds: ["t4"], classIds: ["c4"], extraStudentIds: [], excludedStudentIds: [] },
    { id: "x5", examId: "e5", date: addDays(ws, 3), start: "09:30", roomId: "r3", proctorIds: [], classIds: ["c5"], extraStudentIds: [], excludedStudentIds: [] },
  ];
  return { teachers, classes, students, exams, rooms, sessions };
}
