import React from "react";

type Props = {
  label: string;
  required?: boolean;
  error?: boolean;
  children: React.ReactNode;
};

export default function FormField({ label, required, error, children }: Props) {
  return (
    <div className="space-y-2">
      <label className="text-sm font-medium">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-500">This field is required</p>}
    </div>
  );
}
