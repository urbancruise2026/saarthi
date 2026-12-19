"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, ChevronsUpDown } from "lucide-react";
import type { SelectOption } from "./types";

type Props = {
  options: SelectOption[];
  selected: number[];
  onChange: (ids: number[]) => void;
  label?: string; // optional: diya ho to button ke upar chhota label dikhta hai
  placeholder?: string;
  icon?: React.ReactNode;
  chevron?: "down" | "updown";
  className?: string; // sirf width / layout ke liye (wrapper par lagta hai)
};

const PANEL_MAX_HEIGHT = 300; // search + list + clear button

// option ka naam: `name`, nahi to `label` (alag-alag jagah alag shape ho sakta hai)
const nameOf = (o: any): string => o?.name ?? o?.label ?? "";

export default function FilterMultiSelect({
  options,
  selected,
  onChange,
  label,
  placeholder = "All",
  icon,
  chevron = "down",
  className = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pos, setPos] = useState<React.CSSProperties>({});

  const wrapRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // ---- Panel ki position (page ke layout se bahar, fixed) ----
  const updatePosition = () => {
    const btn = wrapRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    const openUp = spaceBelow < PANEL_MAX_HEIGHT && r.top > spaceBelow;

    setPos({
      position: "fixed",
      left: r.left,
      width: Math.max(r.width, 220),
      ...(openUp
        ? { bottom: window.innerHeight - r.top + 4 }
        : { top: r.bottom + 4 }),
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();

    // search box par focus, lekin page scroll kiye bina
    inputRef.current?.focus({ preventScroll: true });

    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (wrapRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    };
    // page scroll / resize par band (panel fixed hai, button se alag ho jayega)
    const onScroll = (e: Event) => {
      if (panelRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    const onResize = () => setOpen(false);

    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  // dropdown band hone par search reset
  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  // List ke end par pahunchne ke baad wheel scroll page ko na chale
  useEffect(() => {
    const el = listRef.current;
    if (!open || !el) return;
    const onWheel = (e: WheelEvent) => {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
        e.preventDefault();
      }
      e.stopPropagation();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [open]);

  const visible = useMemo(() => {
    const q = (search ?? "").trim().toLowerCase();
    const list = Array.isArray(options) ? options : [];
    return q
      ? list.filter((o) => String(nameOf(o)).toLowerCase().includes(q))
      : list;
  }, [options, search]);

  const toggle = (id: number) =>
    onChange(
      selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id],
    );

  const summary =
    selected.length === 0
      ? placeholder
      : selected.length === 1
        ? nameOf(options.find((o) => o.id === selected[0])) || "1 selected"
        : `${selected.length} selected`;

  const Chevron = chevron === "updown" ? ChevronsUpDown : ChevronDown;

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      {label && (
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          {label}
        </label>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border-2 border-purple-200 bg-white px-3 text-sm text-purple-700 shadow-sm transition-all hover:border-purple-300 hover:bg-purple-50 focus:outline-none focus:ring-2 focus:ring-purple-300"
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon}
          <span className="truncate">{summary}</span>
        </span>
        <Chevron className="h-4 w-4 shrink-0 opacity-60" />
      </button>

      {open &&
        createPortal(
          <div
            ref={panelRef}
            style={{ ...pos, maxHeight: PANEL_MAX_HEIGHT }}
            className="z-[100] flex flex-col rounded-xl border border-purple-100 bg-white shadow-lg"
          >
            <input
              ref={inputRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="w-full shrink-0 rounded-t-xl border-b border-purple-100 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-purple-700/60"
            />

            <div
              ref={listRef}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1"
            >
              {visible.length === 0 ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  No options
                </p>
              ) : (
                visible.map((opt) => {
                  const checked = selected.includes(opt.id);
                  return (
                    <label
                      key={opt.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-purple-50"
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={checked}
                        onChange={() => toggle(opt.id)}
                      />
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? "border-purple-600 bg-purple-600 text-white"
                            : "border-purple-300 bg-white"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <span className="truncate">{nameOf(opt)}</span>
                    </label>
                  );
                })
              )}
            </div>

            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="w-full shrink-0 rounded-b-xl border-t border-purple-100 px-3 py-2 text-left text-xs text-purple-600 hover:bg-purple-50"
              >
                Clear selection
              </button>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
