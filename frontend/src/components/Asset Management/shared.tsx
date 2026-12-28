"use client";

import type { ReactNode } from "react";
import { Asset } from "./types";


export type Props = { assets: Asset[]; saving: boolean; refresh: () => void };

export const card = "rounded-2xl border bg-white p-5 shadow-sm";
export const field =
  "h-10 w-full rounded-xl border-2 border-red-200 bg-white px-3 text-sm";
export const red = "h-10 rounded-xl bg-red-600 text-white hover:bg-red-700";
export const full = "w-full [&>*]:!w-full [&_button]:!w-full";

export const day = (d: string | null) =>
  d ? d.split("-").reverse().join("-") : "—";
export const message = (e: unknown) =>
  typeof e === "string" ? e : "Kaam nahi hua";

export function Grid({
  head,
  rows,
  empty,
}: {
  head: string[];
  rows: ReactNode[][];
  empty: string;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl border bg-white shadow-sm">
      <table className="w-full min-w-[700px] text-left text-sm">
        <thead>
          <tr className="border-b">
            {head.map((h) => (
              <th key={h} className="p-3 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b last:border-0">
              {r.map((c, j) => (
                <td key={j} className="p-3">
                  {c}
                </td>
              ))}
            </tr>
          ))}
          {!rows.length && (
            <tr>
              <td
                colSpan={head.length}
                className="p-10 text-center text-slate-500"
              >
                {empty}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function AssetSelect({
  list,
  value,
  onChange,
}: {
  list: Asset[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <select
      aria-label="Asset"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={field}
    >
      <option value="">Select asset</option>
      {list.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name} ({a.code}){a.assignedToName ? ` - ${a.assignedToName}` : ""}
        </option>
      ))}
    </select>
  );
}
