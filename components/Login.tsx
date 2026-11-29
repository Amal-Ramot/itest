"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { getSupabaseConfig, hasEnvConfig, saveSupabaseConfig } from "@/lib/supabase";
import { Button, Card, Field, Icon, Input } from "./ui";

export function Login() {
  const { signIn, signUp } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [msg, setMsg] = useState<{ tone: "err" | "ok"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const err = mode === "in" ? await signIn(email, password) : await signUp(email, password);
    setBusy(false);
    if (err) setMsg({ tone: "err", text: err });
    else if (mode === "up") setMsg({ tone: "ok", text: "נשלח מייל אימות. לאחר האישור ניתן להתחבר." });
  };

  return (
    <div className="grid min-h-[70vh] place-items-center">
      <Card className="w-full max-w-sm p-7">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Icon name="user" /></div>
          <h1 className="text-xl font-bold">{mode === "in" ? "התחברות לצוות" : "יצירת חשבון צוות"}</h1>
          <p className="mt-1 text-sm text-slate-500">הנתונים שמורים במסד הנתונים של Supabase</p>
        </div>
        <form onSubmit={submit} className="grid gap-4">
          <Field label="דוא״ל"><Input type="email" dir="ltr" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <Field label="סיסמה"><Input type="password" dir="ltr" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} /></Field>
          {msg && <p className={`rounded-xl p-3 text-sm ${msg.tone === "err" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{msg.text}</p>}
          <Button type="submit" disabled={busy}>{busy ? "רגע…" : mode === "in" ? "התחברות" : "הרשמה"}</Button>
          <button type="button" className="text-sm text-brand-600 hover:underline" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
            {mode === "in" ? "אין לך חשבון? הרשמה" : "יש לך חשבון? התחברות"}
          </button>
        </form>
        <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
          <div dir="ltr" className="truncate">{getSupabaseConfig()?.url}</div>
          {!hasEnvConfig() && (
            <button type="button" className="mt-2 text-slate-600 underline hover:text-brand-600"
              onClick={() => { if (confirm("לנתק את החיבור ל-Supabase ולחזור למסך ההגדרות?")) { saveSupabaseConfig(null); window.location.href = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/settings/`; } }}>
              שינוי פרטי החיבור ל-Supabase
            </button>
          )}
        </div>
      </Card>
    </div>
  );
}
