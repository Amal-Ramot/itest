"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AppData, Collection } from "./types";

const CFG_KEY = "itest-supabase-config";

export interface SupabaseConfig { url: string; anonKey: string }

/** משאיר רק את כתובת הבסיס: https://xxxx.supabase.co (מסיר /rest/v1/, לוכסנים, רווחים) */
export function normalizeUrl(raw: string): string {
  const v = raw.trim();
  // כתובת מלוח הבקרה: https://supabase.com/dashboard/project/<ref>/...
  const dash = v.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dash) return `https://${dash[1].toLowerCase()}.supabase.co`;
  try {
    return new URL(/^https?:\/\//.test(v) ? v : `https://${v}`).origin;
  } catch {
    return v.replace(/\/+$/, "");
  }
}

/** הגדרות מתוך משתני סביבה בזמן build, או מתוך מסך ההגדרות (נשמר בדפדפן) */
export function getSupabaseConfig(): SupabaseConfig | null {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (raw) {
      const c = JSON.parse(raw) as SupabaseConfig;
      if (c.url && c.anonKey) return { url: normalizeUrl(c.url), anonKey: c.anonKey.trim() };
    }
  } catch {}
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && anonKey ? { url: normalizeUrl(url), anonKey: anonKey.trim() } : null;
}

export const hasEnvConfig = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export function saveSupabaseConfig(cfg: SupabaseConfig | null) {
  try {
    if (cfg) localStorage.setItem(CFG_KEY, JSON.stringify({ url: normalizeUrl(cfg.url), anonKey: cfg.anonKey.trim() }));
    else localStorage.removeItem(CFG_KEY);
  } catch {}
}

let client: SupabaseClient | null = null;
let clientKey = "";
export function getClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const key = cfg.url + cfg.anonKey;
  if (!client || key !== clientKey) {
    client = createClient(cfg.url, cfg.anonKey, { auth: { persistSession: true, autoRefreshToken: true } });
    clientKey = key;
  }
  return client;
}

/* ---------- מיפוי camelCase <-> snake_case ---------- */
const toSnake = (k: string) => k.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
const toCamel = (k: string) => k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const mapKeys = (o: Record<string, unknown>, f: (k: string) => string) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), v === undefined ? null : v]));

const fromRow = (o: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null).map(([k, v]) => [toCamel(k), v]));

/** סדר טבלאות: הורים לפני ילדים */
export const TABLES: Collection[] = ["teachers", "rooms", "exams", "classes", "students", "sessions"];

export async function loadAll(sb: SupabaseClient): Promise<AppData> {
  const results = await Promise.all(TABLES.map((t) => sb.from(t).select("*")));
  const out = {} as AppData;
  results.forEach((r, i) => {
    if (r.error) throw r.error;
    (out as unknown as Record<string, unknown[]>)[TABLES[i]] = (r.data ?? []).map(fromRow);
  });
  return out;
}

/** מחשב את ההבדלים בין מצב השרת האחרון למצב הנוכחי ושולח רק אותם */
export async function syncDiff(sb: SupabaseClient, prev: AppData, next: AppData) {
  const deletes: [Collection, string[]][] = [];
  for (const t of TABLES) {
    const prevMap = new Map((prev[t] as { id: string }[]).map((x) => [x.id, JSON.stringify(x)]));
    const nextList = next[t] as { id: string }[];
    const changed = nextList.filter((x) => prevMap.get(x.id) !== JSON.stringify(x));
    if (changed.length) {
      const { error } = await sb.from(t).upsert(changed.map((x) => mapKeys(x as unknown as Record<string, unknown>, toSnake)));
      if (error) throw error;
    }
    const nextIds = new Set(nextList.map((x) => x.id));
    const removed = [...prevMap.keys()].filter((id) => !nextIds.has(id));
    if (removed.length) deletes.push([t, removed]);
  }
  for (const [t, ids] of deletes.reverse()) {
    const { error } = await sb.from(t).delete().in("id", ids);
    if (error) throw error;
  }
}
