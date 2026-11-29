"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon, cx, type IconName } from "./ui";
import { useStore } from "@/lib/store";
import { Login } from "./Login";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "לוח בקרה", icon: "home" },
  { href: "/schedule/", label: "לוח שיבוצים", icon: "calendar" },
  { href: "/classes/", label: "כיתות", icon: "school" },
  { href: "/students/", label: "תלמידים", icon: "users" },
  { href: "/teachers/", label: "מורים ומשגיחים", icon: "teacher" },
  { href: "/exams/", label: "מבחנים וחדרים", icon: "file" },
  { href: "/reports/", label: "דוחות והדפסה", icon: "printer" },
  { href: "/settings/", label: "ייבוא, ייצוא והגדרות", icon: "settings" },
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { conflicts, ready, mode, authSession, syncStatus, syncError, signOut } = useStore();
  const needsLogin = mode === "remote" && !authSession;
  const conflictSessions = new Set(conflicts.map((c) => c.sessionId)).size;
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, "")));

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((n) => (
        <Link
          key={n.href} href={n.href} onClick={() => setOpen(false)}
          className={cx(
            "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
            isActive(n.href) ? "bg-white/15 text-white shadow-inner" : "text-indigo-100/80 hover:bg-white/10 hover:text-white",
          )}
        >
          <Icon name={n.icon} />
          <span className="flex-1">{n.label}</span>
          {n.href === "/schedule/" && ready && conflictSessions > 0 && (
            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">{conflictSessions}</span>
          )}
        </Link>
      ))}
    </nav>
  );

  const brand = (
    <Link href="/" className="flex items-center gap-3 px-2">
      <div className="grid size-10 place-items-center rounded-xl bg-white text-brand-700 shadow-lg shadow-black/10">
        <Icon name="monitor" />
      </div>
      <div className="leading-tight">
        <div className="text-lg font-bold text-white">iTest שיבוץ</div>
        <div className="text-xs text-indigo-200">מערכת שיבוץ בחינות דיגיטליות</div>
      </div>
    </Link>
  );

  return (
    <div className="min-h-dvh lg:flex">
      {/* סרגל צד - מחשב */}
      <aside className="no-print sticky top-0 hidden h-dvh w-72 shrink-0 flex-col gap-8 bg-gradient-to-b from-brand-700 via-brand-700 to-indigo-900 p-5 lg:flex">
        {brand}
        {nav}
        <div className="mt-auto rounded-2xl bg-white/10 p-4 text-xs leading-relaxed text-indigo-100">
          <SyncInfo mode={mode} status={syncStatus} error={syncError} email={authSession?.user.email} onSignOut={signOut} />
        </div>
      </aside>

      {/* פס עליון - נייד */}
      <header className="no-print sticky top-0 z-40 flex items-center justify-between bg-brand-700 px-4 py-3 lg:hidden">
        {brand}
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-white hover:bg-white/10" aria-label="תפריט">
          <Icon name="menu" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 animate-fade lg:hidden" onClick={() => setOpen(false)}>
          <div className="h-full w-72 bg-brand-700 p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-8">{brand}</div>
            {nav}
            <div className="mt-8 rounded-2xl bg-white/10 p-4 text-xs leading-relaxed text-indigo-100">
              <SyncInfo mode={mode} status={syncStatus} error={syncError} email={authSession?.user.email} onSignOut={signOut} />
            </div>
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-7xl">
          {!ready ? <div className="grid h-64 place-items-center text-slate-400">טוען…</div> : needsLogin ? <Login /> : children}
        </div>
      </main>
    </div>
  );
}

function SyncInfo({ mode, status, error, email, onSignOut }: { mode: "local" | "remote"; status: string; error: string; email?: string; onSignOut: () => void }) {
  if (mode === "local") return <>הנתונים נשמרים בדפדפן בלבד. לחיבור למסד נתונים משותף (Supabase) עברו למסך ההגדרות.</>;
  const label = { idle: "מחובר", loading: "טוען נתונים…", saving: "שומר…", saved: "כל השינויים נשמרו", error: "שגיאת סנכרון" }[status] ?? status;
  const dot = status === "error" ? "bg-rose-400" : status === "saving" || status === "loading" ? "bg-amber-300 animate-pulse" : "bg-emerald-400";
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 font-medium text-white"><span className={cx("size-2 rounded-full", dot)} /> Supabase · {label}</div>
      {error && <div className="text-rose-200" title={error}>{error.slice(0, 120)}</div>}
      {email && (
        <div className="flex items-center justify-between gap-2">
          <span className="truncate" dir="ltr">{email}</span>
          <button onClick={onSignOut} className="shrink-0 rounded-lg bg-white/10 px-2 py-1 hover:bg-white/20">התנתקות</button>
        </div>
      )}
    </div>
  );
}
