"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Asset Management ka red theme
export const fieldCls =
  "h-10 w-full rounded-xl border-2 border-red-200 bg-white text-sm shadow-sm focus:ring-2 focus:ring-red-300 focus-visible:ring-2 focus-visible:ring-red-300";
export const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD (local)

export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

export function SelectField({
  label,
  name,
  options,
  defaultValue,
  placeholder,
}: {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <Field label={label} htmlFor={name}>
      {/* name prop se value FormData mein aa jati hai */}
      <Select name={name} defaultValue={defaultValue}>
        <SelectTrigger id={name} className={fieldCls}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export default function Modal({
  title,
  submitText,
  error,
  submitting = false,
  onClose,
  onSubmit,
  children,
}: {
  title: string;
  submitText: string;
  error?: string;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (data: Record<string, string>) => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && !submitting && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90vh] max-w-xl overflow-y-auto rounded-xl bg-white"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const entries = Array.from(
              new FormData(e.currentTarget),
              ([k, v]) => [k, String(v).trim()],
            );
            onSubmit(Object.fromEntries(entries));
          }}
          className="space-y-5"
        >
          <div className="grid gap-4 sm:grid-cols-2">{children}</div>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border-2 border-red-200 text-red-700 hover:bg-red-50 hover:text-red-700"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-red-600 text-white hover:bg-red-700"
            >
              {submitting ? "Saving..." : submitText}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
