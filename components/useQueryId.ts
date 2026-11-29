"use client";
import { useEffect, useState } from "react";

/** קריאת ?id= מה-URL (תואם לייצוא סטטי ל-GitHub Pages) */
export function useQueryId(): [string, (id: string) => void] {
  const [id, setId] = useState("");
  useEffect(() => {
    setId(new URLSearchParams(window.location.search).get("id") ?? "");
  }, []);
  const update = (v: string) => {
    setId(v);
    const url = new URL(window.location.href);
    if (v) url.searchParams.set("id", v); else url.searchParams.delete("id");
    window.history.replaceState(null, "", url);
  };
  return [id, update];
}
