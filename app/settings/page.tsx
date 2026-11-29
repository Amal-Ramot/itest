"use client";
import { useRef, useState } from "react";
import { useStore } from "@/lib/store";
import type { AppData } from "@/lib/types";
import { download } from "@/lib/logic";
import { createSeed } from "@/lib/seed";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig, hasEnvConfig, normalizeUrl, saveSupabaseConfig } from "@/lib/supabase";
import { Badge, Button, Card, Field, Icon, Input, PageHeader } from "@/components/ui";

const LOCAL_KEY = "itest-scheduler-v1";

export default function SettingsPage() {
  const { data, replaceAll, reset, mode, reloadRemote } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const cfg = typeof window !== "undefined" ? getSupabaseConfig() : null;
  const [url, setUrl] = useState(cfg?.url ?? "");
  const [key, setKey] = useState(cfg?.anonKey ?? "");
  const [testing, setTesting] = useState(false);

  const flash = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 6000); };

  const importJSON = async (f: File) => {
    try {
      const d = JSON.parse(await f.text()) as AppData;
      if (!Array.isArray(d.students) || !Array.isArray(d.sessions)) throw new Error();
      if (confirm("הייבוא יחליף את כל הנתונים הקיימים. להמשיך?")) { replaceAll(d); flash(true, "הנתונים יובאו בהצלחה"); }
    } catch { flash(false, "קובץ לא תקין"); }
  };

  const connect = async () => {
    setTesting(true);
    try {
      const base = normalizeUrl(url);
      if (!/^https:\/\/[^/]+$/.test(base) || /^https:\/\/(www\.)?supabase\.com$/.test(base))
        throw new Error("כתובת לא תקינה — יש להעתיק את ה-Project URL בצורה https://xxxx.supabase.co");
      // בדיקת שירות ההתחברות והמפתח
      const health = await fetch(`${base}/auth/v1/settings`, { headers: { apikey: key.trim() } });
      if (!health.ok) throw new Error(health.status === 401 ? "המפתח (anon key) שגוי" : `השרת החזיר ${health.status}`);
      const sb = createClient(base, key.trim(), { auth: { persistSession: false } });
      const { error } = await sb.from("sessions").select("id", { head: true, count: "exact" });
      // שגיאת הרשאה (RLS) לפני התחברות היא תקינה — הטבלה קיימת
      if (error && !/permission|JWT|rls|row-level/i.test(error.message)) throw new Error(error.message || "הטבלאות לא נמצאו");
      saveSupabaseConfig({ url: base, anonKey: key.trim() });
      window.location.reload();
    } catch (e) {
      flash(false, `החיבור נכשל: ${(e as Error).message ?? e}. ודאו שהרצתם את קובץ supabase/schema.sql`);
    } finally { setTesting(false); }
  };

  const disconnect = () => {
    if (!confirm("לנתק את Supabase ולחזור לשמירה מקומית בדפדפן?")) return;
    saveSupabaseConfig(null);
    window.location.reload();
  };

  const uploadLocal = () => {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (!raw) return flash(false, "לא נמצאו נתונים מקומיים בדפדפן זה");
      if (!confirm("להעלות את הנתונים המקומיים לענן? הם יחליפו את הנתונים שבמסד.")) return;
      replaceAll(JSON.parse(raw));
      flash(true, "הנתונים המקומיים נשלחים ל-Supabase…");
    } catch { flash(false, "שגיאה בקריאת הנתונים המקומיים"); }
  };

  return (
    <>
      <PageHeader title="ייבוא, ייצוא והגדרות" subtitle="חיבור למסד נתונים, גיבוי ושחזור" />
      {msg && <div className={`mb-4 rounded-xl p-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}>{msg.text}</div>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
              <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M13.3 21.6c-.5.7-1.6.3-1.6-.5V14H4.6c-.9 0-1.4-1-.8-1.7L10.7 2.4c.5-.7 1.6-.3 1.6.5V10h7.1c.9 0 1.4 1 .8 1.7z" /></svg>
            </div>
            <div className="flex-1">
              <h2 className="font-semibold">מסד נתונים Supabase</h2>
              <p className="text-sm text-slate-500">שמירה משותפת בענן לכל צוות בית הספר, עם התחברות וסנכרון בזמן אמת</p>
            </div>
            {mode === "remote" ? <Badge tone="green">מחובר</Badge> : <Badge>שמירה מקומית</Badge>}
          </div>

          {mode === "remote" ? (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">מחובר לפרויקט: <code dir="ltr" className="rounded bg-slate-100 px-1.5 py-0.5">{cfg?.url}</code>{hasEnvConfig() && " (מוגדר בזמן ה-build)"}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => reloadRemote()}><Icon name="download" className="size-4" /> טעינה מחדש מהשרת</Button>
                <Button variant="secondary" onClick={uploadLocal}><Icon name="upload" className="size-4" /> העלאת נתונים מקומיים לענן</Button>
                {data.students.length === 0 && <Button variant="secondary" onClick={() => replaceAll(createSeed())}>טעינת נתוני דוגמה לענן</Button>}
                {!hasEnvConfig() && <Button variant="danger" onClick={disconnect}>ניתוק</Button>}
              </div>
            </div>
          ) : (
            <div className="grid gap-4">
              <ol className="list-decimal space-y-1 ps-5 text-sm text-slate-600">
                <li>צרו פרויקט ב-<a className="text-brand-600 underline" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">supabase.com</a></li>
                <li>ב-SQL Editor הריצו את הקובץ <code className="rounded bg-slate-100 px-1">supabase/schema.sql</code> מהמאגר</li>
                <li>ב-Project Settings → API העתיקו את ה-Project URL ואת ה-anon public key</li>
                <li>ב-Authentication צרו משתמשים לצוות (או אפשרו הרשמה)</li>
              </ol>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Project URL"><Input dir="ltr" placeholder="https://xxxx.supabase.co" value={url} onBlur={() => url && setUrl(normalizeUrl(url))} onChange={(e) => setUrl(e.target.value)} /></Field>
                <Field label="Anon public key" hint="מפתח ציבורי בלבד – לעולם לא service_role"><Input dir="ltr" type="password" value={key} onChange={(e) => setKey(e.target.value)} /></Field>
              </div>
              <div><Button disabled={!url || !key || testing} onClick={connect}>{testing ? "בודק חיבור…" : "חיבור ל-Supabase"}</Button></div>
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="mb-1 font-semibold">גיבוי וייצוא</h2>
          <p className="mb-4 text-sm text-slate-500">שמירת כל הנתונים (תלמידים, כיתות, מורים, מבחנים ושיבוצים) לקובץ JSON</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => download(`itest-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), "application/json")}>
              <Icon name="download" className="size-4" /> ייצוא גיבוי
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) importJSON(f); e.target.value = ""; }} />
            <Button variant="secondary" onClick={() => fileRef.current?.click()}><Icon name="upload" className="size-4" /> שחזור מגיבוי</Button>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="mb-1 font-semibold">איפוס נתונים</h2>
          <p className="mb-4 text-sm text-slate-500">{mode === "remote" ? "שימו לב: הפעולה תחול על מסד הנתונים המשותף!" : "חזרה לנתוני הדוגמה או התחלה ממערכת ריקה"}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => confirm("לטעון נתוני דוגמה במקום הנתונים הקיימים?") && reset()}>טעינת נתוני דוגמה</Button>
            <Button variant="danger" onClick={() => confirm("למחוק את כל הנתונים? לא ניתן לבטל.") && reset(true)}><Icon name="trash" className="size-4" /> מחיקת הכל</Button>
          </div>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-2 font-semibold">פורמט ייבוא תלמידים (CSV)</h2>
          <pre dir="rtl" className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-sm text-slate-100">{`שם פרטי,שם משפחה,ת״ז,כיתה,הארכת זמן
נועה,כהן,123456789,י'1,25
איתי,לוי,987654321,י'2,0`}</pre>
          <p className="mt-2 text-sm text-slate-500">כיתות שאינן קיימות ייווצרו אוטומטית. הייבוא מתבצע במסך התלמידים.</p>
        </Card>
      </div>
    </>
  );
}
