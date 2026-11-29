"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import type { AppData, Collection, Conflict } from "./types";
import { createSeed } from "./seed";
import { findConflicts } from "./logic";
import { TABLES, getClient, loadAll, syncDiff } from "./supabase";

const KEY = "itest-scheduler-v1";

type Item<C extends Collection> = AppData[C][number];
export type SyncStatus = "idle" | "loading" | "saving" | "saved" | "error";

interface Store {
  data: AppData;
  ready: boolean;
  conflicts: Conflict[];
  mode: "local" | "remote";
  authSession: Session | null;
  syncStatus: SyncStatus;
  syncError: string;
  signIn(email: string, password: string): Promise<string | null>;
  signUp(email: string, password: string): Promise<string | null>;
  signOut(): Promise<void>;
  reloadRemote(): Promise<void>;
  upsert<C extends Collection>(c: C, item: Item<C>): void;
  remove<C extends Collection>(c: C, id: string): void;
  bulkAdd<C extends Collection>(c: C, items: Item<C>[]): void;
  replaceAll(d: AppData): void;
  reset(empty?: boolean): void;
}

const Ctx = createContext<Store | null>(null);
export const EMPTY: AppData = { teachers: [], classes: [], students: [], exams: [], rooms: [], sessions: [] };

const errMsg = (e: unknown) => (e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e));

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"local" | "remote">("local");
  const [authSession, setAuthSession] = useState<Session | null>(null);
  const [loaded, setLoaded] = useState(false); // נתונים נטענו מהשרת
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncError, setSyncError] = useState("");

  const synced = useRef<AppData>(EMPTY); // המצב האחרון הידוע בשרת
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);

  /* ---------- טעינה ראשונית ---------- */
  useEffect(() => {
    const sb = getClient();
    if (!sb) {
      let local: AppData | null = null;
      try { const raw = localStorage.getItem(KEY); if (raw) local = { ...EMPTY, ...JSON.parse(raw) }; } catch {}
      setData(local ?? createSeed());
      setReady(true);
      return;
    }
    setMode("remote");
    sb.auth.getSession().then(({ data: { session } }) => { setAuthSession(session); setReady(true); });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => setAuthSession(session));
    return () => sub.subscription.unsubscribe();
  }, []);

  const reloadRemote = useCallback(async () => {
    const sb = getClient();
    if (!sb) return;
    setSyncStatus("loading");
    try {
      const d = await loadAll(sb);
      synced.current = d;
      setData(d);
      setLoaded(true);
      setSyncStatus("saved");
      setSyncError("");
    } catch (e) {
      setSyncStatus("error");
      setSyncError(errMsg(e));
    }
  }, []);

  /* ---------- אחרי התחברות: טעינה + האזנה לשינויים בזמן אמת ---------- */
  const userId = authSession?.user.id;
  useEffect(() => {
    if (mode !== "remote" || !userId) { setLoaded(false); return; }
    reloadRemote();
    const sb = getClient()!;
    let timer: ReturnType<typeof setTimeout>;
    const channel = sb.channel("itest-changes");
    for (const t of TABLES) {
      channel.on("postgres_changes", { event: "*", schema: "public", table: t }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => { if (pending.current === 0) reloadRemote(); }, 1200);
      });
    }
    channel.subscribe();
    return () => { clearTimeout(timer); sb.removeChannel(channel); };
  }, [mode, userId, reloadRemote]);

  /* ---------- שמירה ---------- */
  useEffect(() => {
    if (!ready) return;
    if (mode === "local") {
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
      return;
    }
    if (!loaded || data === synced.current) return;
    const sb = getClient()!;
    const next = data;
    pending.current++;
    setSyncStatus("saving");
    queue.current = queue.current.then(async () => {
      try {
        await syncDiff(sb, synced.current, next);
        synced.current = next;
        setSyncError("");
        if (pending.current === 1) setSyncStatus("saved");
      } catch (e) {
        setSyncStatus("error");
        setSyncError(errMsg(e));
      } finally {
        pending.current--;
      }
    });
  }, [data, ready, mode, loaded]);

  /* ---------- התחברות ---------- */
  const signIn = useCallback(async (email: string, password: string) => {
    const sb = getClient();
    if (!sb) return "Supabase לא מוגדר";
    const { error } = await sb.auth.signInWithPassword({ email, password });
    return error ? error.message : null;
  }, []);
  const signUp = useCallback(async (email: string, password: string) => {
    const sb = getClient();
    if (!sb) return "Supabase לא מוגדר";
    const { error } = await sb.auth.signUp({ email, password });
    return error ? error.message : null;
  }, []);
  const signOut = useCallback(async () => {
    await getClient()?.auth.signOut();
    setData(EMPTY);
    synced.current = EMPTY;
  }, []);

  /* ---------- פעולות על הנתונים ---------- */
  const upsert = useCallback(<C extends Collection>(c: C, item: Item<C>) => {
    setData((d) => {
      const list = d[c] as Item<C>[];
      const exists = list.some((x) => x.id === item.id);
      return { ...d, [c]: exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item] };
    });
  }, []);

  const remove = useCallback(<C extends Collection>(c: C, id: string) => {
    setData((d) => {
      const next: AppData = { ...d, [c]: (d[c] as Item<C>[]).filter((x) => x.id !== id) };
      if (c === "classes") {
        const gone = new Set(next.students.filter((s) => s.classId === id).map((s) => s.id));
        next.students = next.students.filter((s) => s.classId !== id);
        next.sessions = next.sessions.map((s) => ({
          ...s,
          classIds: s.classIds.filter((x) => x !== id),
          extraStudentIds: s.extraStudentIds.filter((x) => !gone.has(x)),
          excludedStudentIds: s.excludedStudentIds.filter((x) => !gone.has(x)),
        }));
      }
      if (c === "teachers") {
        next.sessions = next.sessions.map((s) => ({ ...s, proctorIds: s.proctorIds.filter((x) => x !== id) }));
        next.classes = next.classes.map((k) => (k.homeroomTeacherId === id ? { ...k, homeroomTeacherId: undefined } : k));
      }
      if (c === "students") {
        next.sessions = next.sessions.map((s) => ({
          ...s,
          extraStudentIds: s.extraStudentIds.filter((x) => x !== id),
          excludedStudentIds: s.excludedStudentIds.filter((x) => x !== id),
        }));
      }
      if (c === "exams") next.sessions = next.sessions.filter((s) => s.examId !== id);
      if (c === "rooms") next.sessions = next.sessions.map((s) => (s.roomId === id ? { ...s, roomId: "" } : s));
      return next;
    });
  }, []);

  const bulkAdd = useCallback(<C extends Collection>(c: C, items: Item<C>[]) => {
    setData((d) => ({ ...d, [c]: [...(d[c] as Item<C>[]), ...items] }));
  }, []);

  const replaceAll = useCallback((d: AppData) => setData({ ...EMPTY, ...d }), []);
  const reset = useCallback((empty?: boolean) => setData(empty ? EMPTY : createSeed()), []);

  const conflicts = useMemo(() => findConflicts(data), [data]);

  const value = useMemo(
    () => ({ data, ready, conflicts, mode, authSession, syncStatus, syncError, signIn, signUp, signOut, reloadRemote, upsert, remove, bulkAdd, replaceAll, reset }),
    [data, ready, conflicts, mode, authSession, syncStatus, syncError, signIn, signUp, signOut, reloadRemote, upsert, remove, bulkAdd, replaceAll, reset],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used within StoreProvider");
  return s;
}
