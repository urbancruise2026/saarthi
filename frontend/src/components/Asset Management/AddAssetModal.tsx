"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Package, ShoppingCart, Upload } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import BranchFilter from "@/components/FilterComponent/BranchFilter";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { AssetStatus, AssetFormData, AddAssetModalProps } from "./types";
import { WAREHOUSES } from "./types";

// ============================
// Constants
// ============================
const CATEGORIES = [
  "Computer",
  "Laptop",
  "Mobile",
  "Monitor",
  "Charger",
  "Accessory",
  "Furniture",
  "Appliance",
  "Other",
];

const defaultForm: AssetFormData = {
  name: "",
  category: "",
  serial: "",
  status: "available",
  branchId: "",
  warehouse: "",
  purchaseDate: "",
  value: "",
  seller: "",
  invoiceNo: "",
  warrantyTill: "",
  remarks: "",
};

const REQUIRED_FIELDS: (keyof AssetFormData)[] = [
  "name",
  "category",
  "branchId",
  "purchaseDate",
  "value",
];

const FIELD_LABELS: Record<string, string> = {
  name: "Asset Name",
  category: "Category",
  branchId: "Branch",
  purchaseDate: "Purchase Date",
  value: "Price",
};

// ============================
// F — Field Wrapper
// ============================
const F = ({
  label,
  required,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  error?: boolean;
  children: React.ReactNode;
}) => (
  <div className="space-y-1.5">
    <Label className="text-sm font-medium">
      {label} {required && <span className="text-red-500">*</span>}
    </Label>
    <div className={error ? "border border-red-500 rounded-md" : ""}>
      {children}
    </div>
    {error && <p className="text-xs text-red-500">This field is required</p>}
  </div>
);

// ============================
// SectionHeading
// ============================
const SectionHeading = ({
  icon: Icon,
  title,
}: {
  icon: React.ElementType;
  title: string;
}) => (
  <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-200">
    <Icon className="w-5 h-5 text-red-600" />
    <h3 className="text-lg font-semibold text-red-600">{title}</h3>
  </div>
);

// ============================
// Main Modal Component
// ============================
export default function AddAssetModal({
  open,
  onClose,
  onSubmit,
  saving = false,
}: AddAssetModalProps) {
  const [form, setForm] = useState<AssetFormData>(defaultForm);
  const [showErrors, setShowErrors] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const errors: Record<string, boolean> = {};
  REQUIRED_FIELDS.forEach((field) => {
    const value = form[field];
    if (!value || (typeof value === "string" && value.trim() === "")) {
      errors[field] = true;
    }
  });

  const warehouses = WAREHOUSES[form.branchId] ?? [];

  const hasErrors = Object.keys(errors).length > 0;
  const missing = Object.keys(errors).map((f) => FIELD_LABELS[f] ?? f);

  const set = <K extends keyof AssetFormData>(
    key: K,
    value: AssetFormData[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleClose = () => {
    setForm(defaultForm);
    setShowErrors(false);
    setSubmitError("");
    onClose();
  };

  const handleSubmit = async () => {
    setShowErrors(true);
    if (hasErrors) {
      toast.error(`Ye fields bharo: ${missing.join(", ")}`);
      return;
    }
    setSubmitError("");
    const loadingId = toast.loading("Asset save ho raha hai...");

    try {
      await onSubmit(form);
      handleClose(); // sirf success par form band hoga
    } catch (err) {
      const message =
        typeof err === "string"
          ? err
          : err instanceof Error
            ? err.message
            : "Asset save nahi hua.";
      console.error("Add asset failed:", err);
      setSubmitError(message);
      toast.error(message);
    } finally {
      toast.dismiss(loadingId);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && handleClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-2 border-b">
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <Upload size={18} className="text-red-600" />
            Add New Asset
          </DialogTitle>
        </DialogHeader>

        <div className="py-4 space-y-6">
          {/* ── Section 1: Asset Details ── */}
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <SectionHeading icon={Package} title="Asset Details" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <F
                label="Asset Name / Description"
                required
                error={showErrors && errors.name}
              >
                <Input
                  placeholder="e.g. HP- CPU & Monitor | KB + Mouse"
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </F>

              <F
                label="Category / Type"
                required
                error={showErrors && errors.category}
              >
                <Select
                  value={form.category}
                  onValueChange={(v) => set("category", v)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </F>

              <F label="Serial / UC Tag No.">
                <Input
                  placeholder="e.g. 1H, 2H, 16R"
                  value={form.serial}
                  onChange={(e) => set("serial", e.target.value)}
                />
              </F>

              <F
                label="Branch / Office"
                required
                error={showErrors && errors.branchId}
              >
                <div className="w-full [&>*]:!w-full [&_button]:!w-full">
                  <BranchFilter
                    value={form.branchId || "all"}
                    // branch badli to purana warehouse invalid
                    onChange={(v: string) =>
                      setForm((prev) => ({
                        ...prev,
                        branchId: v === "all" ? "" : v,
                        warehouse: "",
                      }))
                    }
                    className="!h-9 !w-full"
                  />
                </div>
              </F>

              <F label="Warehouse / Store">
                <Select
                  key={form.branchId}
                  value={form.warehouse}
                  onValueChange={(v) => set("warehouse", v)}
                  disabled={!warehouses.length}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={
                        !form.branchId
                          ? "Pehle branch select karo"
                          : warehouses.length
                            ? "Select warehouse"
                            : "Is branch ka warehouse nahi hai"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {warehouses.map((w) => (
                      <SelectItem key={w} value={w}>
                        {w}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </F>

              <F label="Status" required>
                <Select
                  value={form.status}
                  onValueChange={(v) => set("status", v as AssetStatus)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </F>

              <F label="Remarks">
                <Input
                  placeholder="e.g. CPU Tag is 7H"
                  value={form.remarks}
                  onChange={(e) => set("remarks", e.target.value)}
                />
              </F>
            </div>
          </div>

          {/* ── Section 2: Purchase Details ── */}
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <SectionHeading icon={ShoppingCart} title="Purchase Details" />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <F
                label="Purchase Date"
                required
                error={showErrors && errors.purchaseDate}
              >
                <Input
                  type="date"
                  value={form.purchaseDate}
                  onChange={(e) => set("purchaseDate", e.target.value)}
                />
              </F>

              <F label="Seller">
                <Input
                  placeholder="Seller name"
                  value={form.seller}
                  onChange={(e) => set("seller", e.target.value)}
                />
              </F>

              <F
                label="Price / Current Value (₹)"
                required
                error={showErrors && errors.value}
              >
                <Input
                  type="number"
                  min="0"
                  placeholder="e.g. 45000"
                  value={form.value}
                  onChange={(e) => set("value", e.target.value)}
                />
              </F>

              <F label="Invoice No.">
                <Input
                  placeholder="Invoice number"
                  value={form.invoiceNo}
                  onChange={(e) => set("invoiceNo", e.target.value)}
                />
              </F>

              <F label="Warranty Till">
                <Input
                  type="date"
                  value={form.warrantyTill}
                  onChange={(e) => set("warrantyTill", e.target.value)}
                />
              </F>
            </div>
          </div>

          {showErrors && hasErrors && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <h4 className="text-sm font-medium text-red-800 mb-2">
                Please fill in all required fields:
              </h4>
              <ul className="list-disc list-inside text-xs text-red-600">
                {missing.map((label) => (
                  <li key={label}>{label} is required</li>
                ))}
              </ul>
            </div>
          )}

          {submitError && (
            <p role="alert" className="text-sm text-red-600">
              {submitError}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <Button variant="outline" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={saving}
            className="bg-red-700 text-white hover:bg-red-800"
          >
            {saving ? "Saving..." : "Save Asset"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
