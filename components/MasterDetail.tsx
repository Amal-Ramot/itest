"use client";
import type { ReactNode } from "react";
import { Card, EmptyState, Icon, Input, cx } from "./ui";

export function MasterDetail<T extends { id: string }>({
  items, selectedId, onSelect, renderItem, search, onSearch, detail, emptyText,
}: {
  items: T[]; selectedId: string; onSelect: (id: string) => void; renderItem: (t: T) => ReactNode;
  search: string; onSearch: (v: string) => void; detail: ReactNode; emptyText: string;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <Card className={cx("no-print flex max-h-[75vh] flex-col overflow-hidden", selectedId && "hidden lg:flex")}>
        <div className="border-b border-slate-100 p-3">
          <div className="relative">
            <Icon name="search" className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-slate-400" />
            <Input className="ps-9" placeholder="חיפוש…" value={search} onChange={(e) => onSearch(e.target.value)} />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 scrollbar-thin">
          {items.length === 0 && <p className="p-6 text-center text-sm text-slate-500">{emptyText}</p>}
          {items.map((t) => (
            <button key={t.id} onClick={() => onSelect(t.id)}
              className={cx("mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition",
                selectedId === t.id ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-slate-50")}>
              {renderItem(t)}
            </button>
          ))}
        </div>
      </Card>
      <div className={cx("min-w-0", !selectedId && "hidden lg:block")}>
        {selectedId ? (
          <>
            <button className="no-print mb-3 flex items-center gap-1 text-sm text-brand-600 lg:hidden" onClick={() => onSelect("")}>
              <Icon name="chevronR" className="size-4" /> חזרה לרשימה
            </button>
            {detail}
          </>
        ) : (
          <Card><EmptyState icon="list" title="בחרו פריט מהרשימה" text="כאן יוצגו הפרטים ולוח המבחנים" /></Card>
        )}
      </div>
    </div>
  );
}

export function Avatar({ text, color = "#6366f1" }: { text: string; color?: string }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl text-sm font-bold text-white" style={{ background: color }}>
      {text.slice(0, 2)}
    </span>
  );
}
