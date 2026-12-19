"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronsUpDown } from "lucide-react";
import type { SelectOption } from "./types";

type Props = {
  label?: string;
  options: SelectOption[];
  selected: number[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
  icon?: React.ReactNode;
  chevron?: "down" | "updown";
  className?: string;
};

export default function FilterMultiSelect({
  label,
  options,
  selected,
  onChange,
  placeholder = "All",
  icon,
  chevron = "down",
  className = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  // bahar click karne par band
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? options.filter((o) => (o.name ?? "").toLowerCase().includes(q))
      : options;
  }, [options, search]);

  const toggle = (id: number) =>
    onChange(
      selected.includes(id)
        ? selected.filter((s) => s !== id)
        : [...selected, id],
    );

  const active = selected.length > 0;
  const summary = !active
    ? placeholder
    : selected.length === 1
      ? (options.find((o) => o.id === selected[0])?.name ?? "1 selected")
      : `${selected.length} selected`;

  const Chevron = chevron === "updown" ? ChevronsUpDown : ChevronDown;

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-11 w-full items-center gap-2 rounded-xl border bg-white px-3 text-sm text-purple-700 transition-colors hover:bg-purple-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 ${
          active || open
            ? "border-purple-400 bg-purple-50 font-medium"
            : "border-purple-200"
        }`}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="flex-1 truncate text-left">{summary}</span>
        <Chevron className="h-4 w-4 shrink-0 opacity-70" />
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-full min-w-[230px] overflow-hidden rounded-xl border border-purple-200 bg-white shadow-lg">
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${(label ?? "").toLowerCase()}`}
            className="w-full border-b border-purple-100 bg-transparent px-3 py-2.5 text-sm text-purple-800 outline-none placeholder:text-purple-400"
          />
          <div className="max-h-52 overflow-y-auto py-1">
            {visible.length === 0 ? (
              <p className="px-3 py-2 text-xs text-muted-foreground">
                No options
              </p>
            ) : (
              visible.map((opt) => {
                const checked = selected.includes(opt.id);
                return (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => toggle(opt.id)}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-purple-800 hover:bg-purple-50"
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? "border-purple-600 bg-purple-600 text-white"
                          : "border-purple-300"
                      }`}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span className="truncate">{opt.name}</span>
                  </button>
                );
              })
            )}
          </div>
          {active && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="w-full border-t border-purple-100 px-3 py-2 text-left text-xs font-medium text-purple-700 hover:bg-purple-50"
            >
              Clear {(label ?? "").toLowerCase()}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
