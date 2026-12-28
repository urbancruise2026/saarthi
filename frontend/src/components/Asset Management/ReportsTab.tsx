"use client";

import { Button } from "@/components/ui/button";
import { red, Grid } from "./shared";
import type { Asset } from "./types";

const summarise = (assets: Asset[], key: (a: Asset) => string) => {
  const groups = new Map<string, Asset[]>();
  assets.forEach((a) => groups.set(key(a), [...(groups.get(key(a)) ?? []), a]));

  return Array.from(groups, ([name, list]) => [
    name,
    list.length,
    list.filter((a) => a.status === "assigned").length,
    list.filter((a) => a.status === "available").length,
    list.filter((a) => a.status === "maintenance").length,
    `₹${list.reduce((sum, a) => sum + a.value, 0).toLocaleString("en-IN")}`,
  ]);
};

// Excel me formula na chale, isliye =,+,-,@ se pehle ' lagate hain
const cell = (v: unknown) => {
  const text = String(v ?? "");
  return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};

export default function ReportsTab({ assets }: { assets: Asset[] }) {
  const columns = ["Total", "Assigned", "Available", "Repair", "Value"];

  const download = () => {
    const lines = [
      [
        "Code",
        "Name",
        "Category",
        "Serial",
        "Status",
        "Assigned To",
        "Branch",
        "Warehouse",
        "Purchase Date",
        "Value",
      ],
      ...assets.map((a) => [
        a.code,
        a.name,
        a.category,
        a.serial,
        a.status,
        a.assignedToName,
        a.branch,
        a.warehouse,
        a.purchaseDate,
        a.value,
      ]),
    ];
    const csv = lines.map((l) => l.map(cell).join(",")).join("\n");
    const url = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "asset-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      <Button className={red} onClick={download} disabled={!assets.length}>
        Download CSV
      </Button>
      <Grid
        head={["Category", ...columns]}
        empty="Data nahi hai."
        rows={summarise(assets, (a) => a.category)}
      />
      <Grid
        head={["Branch", ...columns]}
        empty="Data nahi hai."
        rows={summarise(assets, (a) => a.branch || "No branch")}
      />
    </div>
  );
}
