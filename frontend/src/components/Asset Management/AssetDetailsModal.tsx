"use client";

import { Download, Info, Package, ShoppingCart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Asset } from "./types";

const showDate = (d?: string) => (d ? d.split("-").reverse().join("-") : "");

const esc = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const BADGE = {
  assigned: { label: "Assigned", cls: "bg-emerald-50 text-emerald-700" },
  available: { label: "Available", cls: "bg-violet-50 text-violet-700" },
  maintenance: { label: "Under Repair", cls: "bg-orange-50 text-orange-600" },
};

export default function AssetDetailsModal({
  asset,
  assignedName,
  saving,
  onClose,
  onAssign,
  onReturn,
  onStatus,
}: {
  asset: Asset;
  assignedName: string;
  saving: boolean;
  onClose: () => void;
  onAssign: () => void;
  onReturn: () => void;
  onStatus: (status: "available" | "maintenance") => void;
}) {
  const sections = [
    {
      title: "Asset Information",
      icon: Package,
      fields: [
        ["Asset Name", asset.name],
        ["Asset Code", asset.code],
        ["Category", asset.category],
        ["Serial No.", asset.serial],
        ["Condition", asset.condition],
        ["Branch", asset.branch],
        ["Department", asset.department],
      ],
    },
    {
      title: "Assignment Details",
      icon: Info,
      fields: [
        ["Assigned To", assignedName === "-" ? "" : assignedName],
        ["Assigned Date", showDate(asset.assignedDate)],
        ["Remarks", asset.remarks],
      ],
    },
    {
      title: "Purchase Details",
      icon: ShoppingCart,
      fields: [
        ["Purchase Date", showDate(asset.purchaseDate)],
        ["Value", asset.value ? `₹${asset.value.toLocaleString("en-IN")}` : ""],
        ["Seller", asset.seller],
        ["Invoice No.", asset.invoiceNo],
        ["Warranty Till", showDate(asset.warrantyTill)],
      ],
    },
  ];

  // Print dialog se "Save as PDF" bhi ho jata hai
  const handlePrint = () => {
    const win = window.open("", "_blank");
    if (!win) return;
    const body = sections
      .map(
        (s) =>
          `<h3>${s.title}</h3><table>${s.fields
            .map(([k, v]) => `<tr><th>${k}</th><td>${esc(v || "—")}</td></tr>`)
            .join("")}</table>`,
      )
      .join("");
    win.document.write(
      `<title>${esc(asset.code)}</title><style>body{font-family:sans-serif}th{text-align:left;width:180px;padding:4px}</style><h2>${esc(asset.name)}</h2>${body}`,
    );
    win.document.close();
    win.print();
  };

  const badge = BADGE[asset.status];

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[90vh] max-w-5xl flex-col gap-0 overflow-hidden bg-slate-50 p-0 [&>button]:hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500 font-bold text-white">
            {asset.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <DialogTitle className="text-lg font-bold">
              {asset.name}
            </DialogTitle>
            <p className="text-sm text-slate-500">
              {asset.code}, {asset.category}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${badge.cls}`}
          >
            {badge.label}
          </span>
          <div className="ml-auto flex gap-2">
            <Button
              onClick={handlePrint}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Download className="mr-2 h-4 w-4" /> PDF / Print
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Close"
              onClick={onClose}
              className="border-red-400 text-red-500"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Sections */}
        <div className="flex-1 space-y-4 overflow-y-auto p-3">
          {sections.map(({ title, icon: Icon, fields }) => (
            <section key={title} className="rounded-xl border bg-white p-4">
              <h3 className="mb-4 flex items-center gap-2 border-b pb-3 font-semibold text-red-600">
                <Icon className="h-5 w-5" /> {title}
              </h3>
              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {fields.map(([label, value]) => (
                  <div key={label}>
                    <dt className="font-semibold">{label}</dt>
                    <dd className="mt-1 break-words text-slate-500">
                      {value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        {/* Footer */}
        <div className="flex gap-2 border-t p-4">
          {asset.status === "available" && (
            <>
              <Button
                disabled={saving}
                onClick={onAssign}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Assign
              </Button>
              <Button
                disabled={saving}
                onClick={() => onStatus("maintenance")}
                className="bg-orange-500 text-white hover:bg-orange-600"
              >
                Send to repair
              </Button>
            </>
          )}
          {asset.status === "assigned" && (
            <Button
              disabled={saving}
              onClick={onReturn}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Return
            </Button>
          )}
          {asset.status === "maintenance" && (
            <Button
              disabled={saving}
              onClick={() => onStatus("available")}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Mark available
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
