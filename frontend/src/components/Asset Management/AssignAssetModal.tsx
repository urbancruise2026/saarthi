"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import Modal, { Field, SelectField, fieldCls, today } from "./FormModal";
import type { Asset } from "@/types";

export default function AssignAssetModal({
  assets,
  assetId,
  employees,
  onClose,
  onSave,
}: {
  assets: Asset[];
  assetId: string; // row se khola ho to pehle se selected
  employees: { id: string; name: string }[];
  onClose: () => void;
  onSave: (asset: Asset) => void;
}) {
  const [error, setError] = useState("");
  const available = assets.filter((a) => a.status === "available");

  return (
    <Modal
      title="Assign Asset"
      submitText="Assign Asset"
      error={error}
      onClose={onClose}
      onSubmit={(d) => {
        const asset = available.find((a) => a.id === d.assetId);
        if (!asset) return setError("Asset select karo.");
        if (!d.employee) return setError("Employee select karo.");
        onSave({
          ...asset,
          status: "assigned",
          assignedTo: d.employee,
          assignedDate: d.assignedDate,
          remarks: d.remarks || asset.remarks,
        });
      }}
    >
      <SelectField
        label="Asset"
        name="assetId"
        placeholder="Select asset"
        defaultValue={
          available.some((a) => a.id === assetId) ? assetId : undefined
        }
        options={available.map((a) => ({
          value: a.id,
          label: `${a.name} (${a.id})`,
        }))}
      />
      <SelectField
        label="Employee"
        name="employee"
        placeholder="Select employee"
        options={employees.map((e) => ({ value: e.id, label: e.name }))}
      />
      <Field label="Assign date" htmlFor="assignedDate">
        <Input
          id="assignedDate"
          type="date"
          name="assignedDate"
          required
          defaultValue={today()}
          className={fieldCls}
        />
      </Field>
      <Field label="Remarks (optional)" htmlFor="remarks">
        <Input id="remarks" name="remarks" className={fieldCls} />
      </Field>
    </Modal>
  );
}
