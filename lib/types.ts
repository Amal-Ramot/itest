export type ID = string;

export interface Teacher {
  id: ID;
  name: string;
  subject: string;
  email?: string;
}

export interface ClassGroup {
  id: ID;
  name: string; // לדוגמה: י'1
  grade: string; // ט, י, יא, יב
  homeroomTeacherId?: ID;
}

export interface Student {
  id: ID;
  firstName: string;
  lastName: string;
  idNumber: string;
  classId: ID;
  extraTime: number; // אחוז הארכת זמן: 0 / 25 / 50
  notes?: string;
}

export interface Exam {
  id: ID;
  title: string;
  subject: string;
  durationMin: number;
  code?: string; // קוד שאלון iTest
  color: string;
}

export interface Room {
  id: ID;
  name: string;
  computers: number;
}

export interface ExamSession {
  id: ID;
  examId: ID;
  date: string; // YYYY-MM-DD
  start: string; // HH:MM
  roomId: ID;
  proctorIds: ID[];
  classIds: ID[];
  extraStudentIds: ID[];
  excludedStudentIds: ID[];
  notes?: string;
}

export interface AppData {
  teachers: Teacher[];
  classes: ClassGroup[];
  students: Student[];
  exams: Exam[];
  rooms: Room[];
  sessions: ExamSession[];
}

export type Collection = keyof AppData;

export type ConflictKind = "student" | "proctor" | "room" | "capacity" | "noProctor";

export interface Conflict {
  kind: ConflictKind;
  sessionId: ID;
  otherSessionId?: ID;
  entityId?: ID;
  message: string;
}
