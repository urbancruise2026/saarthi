"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Box, Calendar, ChevronDown, UserPlus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import EmployeeFilter from "@/components/FilterComponent/EmployeeFilter";
import { today } from "./FormModal";
import type { Asset, AssignAssetPayload } from "./types";

const control =
  "h-14 w-full rounded-2xl border-2 border-slate-200 bg-white text-base text-slate-900 shadow-none outline-none transition focus:border-red-600 focus:ring-4 focus:ring-red-600/10";

const leftIcon =
  "pointer-events-none absolute left-5 top-1/2 z-10 size-6 -translate-y-1/2 text-slate-600";

function FormField({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-2.5">
      <label
        htmlFor={htmlFor}
        className="block text-base font-semibold text-slate-900"
      >
        {label}
        {required && <span className="ml-1.5 text-red-600">*</span>}
      </label>
      {children}
    </div>
  );
}

export default function AssignAssetModal({
  assets,
  assetId,
  saving,
  onClose,
  onSave,
}: {
  assets: Asset[];
  assetId: string; // row se khola ho to pehle se selected
  employees: { id: string; name: string }[];
  saving: boolean;
  onClose: () => void;
  onSave: (payload: AssignAssetPayload) => Promise<void>;
}) {
  const available = assets.filter((a) => a.status === "available");
  const [error, setError] = useState("");
  const [employee, setEmployee] = useState("all"); // "all" = select nahi kiya
  const [selectedAsset, setSelectedAsset] = useState(
    available.some((a) => a.id === assetId) ? assetId : "",
  );
  const dateRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const assignedDate = String(data.get("assignedDate") ?? "");
    const remarks = String(data.get("remarks") ?? "").trim();

    if (!selectedAsset) return setError("Asset select karo.");
    if (!employee || employee === "all")
      return setError("Employee select karo.");
    setError("");

    try {
      await onSave({
        id: selectedAsset,
        employeeId: employee,
        assignedDate,
        remarks: remarks || null,
      });
    } catch (err) {
      // unwrap() rejectValue (string) throw karta hai
      setError(typeof err === "string" ? err : "Asset assign nahi hua.");
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-y-auto rounded-3xl border-0 bg-white p-0 sm:max-w-[720px] [&>button]:hidden">
        {/* Header */}
        <div className="flex items-center gap-5 border-b border-slate-200 bg-gradient-to-br from-red-50 to-white px-6 py-6 sm:px-8">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-red-600 to-red-700 text-white shadow-md shadow-red-600/20">
            <Box className="size-7" />
          </div>
          <div className="min-w-0 flex-1 text-left">
            <DialogTitle className="text-2xl font-bold text-slate-900">
              Assign Asset
            </DialogTitle>
            <DialogDescription className="mt-1 text-base text-slate-500">
              Allocate this asset to an employee
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="self-start rounded-lg p-1 text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-red-600 disabled:opacity-50"
          >
            <X className="size-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate={false}>
          {/* Body */}
          <div className="grid gap-x-10 gap-y-6 px-6 py-7 sm:grid-cols-2 sm:px-8">
            <FormField label="Asset" htmlFor="assetId" required>
              <div className="relative">
                <Box className={leftIcon} />
                <select
                  id="assetId"
                  value={selectedAsset}
                  onChange={(e) => setSelectedAsset(e.target.value)}
                  className={`${control} appearance-none truncate pl-14 pr-12 ${
                    selectedAsset ? "" : "text-slate-500"
                  }`}
                >
                  <option value="" disabled>
                    Select asset
                  </option>
                  {available.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.code})
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-slate-700" />
              </div>
            </FormField>

            <FormField label="Employee" required>
              <div className="w-full [&>*]:!w-full [&_button]:!w-full">
                <EmployeeFilter
                  value={employee}
                  onChange={(v: string) => setEmployee(v)}
                  branchId="all"
                  className={`${control} !h-14 !w-full px-5`}
                />
              </div>
            </FormField>

            <FormField label="Assign date" htmlFor="assignedDate" required>
              <div className="relative">
                <Calendar className={leftIcon} />
                <input
                  ref={dateRef}
                  id="assignedDate"
                  type="date"
                  name="assignedDate"
                  required
                  defaultValue={today()}
                  className={`${control} pl-14 pr-16 [&::-webkit-calendar-picker-indicator]:hidden`}
                />
                <button
                  type="button"
                  onClick={() => dateRef.current?.showPicker?.()}
                  aria-label="Open calendar"
                  className="absolute right-2 top-1/2 flex h-9 w-12 -translate-y-1/2 items-center justify-center border-l border-slate-200 text-slate-700 hover:text-red-600"
                >
                  <Calendar className="size-5" />
                </button>
              </div>
            </FormField>

            <FormField label="Remarks (optional)" htmlFor="remarks">
              <textarea
                id="remarks"
                name="remarks"
                rows={3}
                placeholder="Add remarks (optional)..."
                className={`${control} !h-auto min-h-[88px] resize-y px-5 py-3 placeholder:text-slate-400`}
              />
            </FormField>

            {error && (
              <p
                role="alert"
                className="text-sm font-medium text-red-600 sm:col-span-2"
              >
                {error}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-4 border-t border-slate-200 bg-slate-50 px-6 py-4 sm:px-8">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="h-14 rounded-2xl border-2 border-slate-200 bg-white px-8 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex h-14 items-center gap-3 rounded-2xl bg-red-700 px-8 font-semibold text-white shadow-md shadow-red-700/20 hover:bg-red-800 focus-visible:ring-4 focus-visible:ring-red-600/30 disabled:opacity-60"
            >
              <UserPlus className="size-5" />
              {saving ? "Assigning..." : "Assign Asset"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
