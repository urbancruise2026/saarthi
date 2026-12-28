"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAppDispatch } from "@/hooks/useRedux";
import { changeAssetStatus } from "@/redux/features/Asset Management/AssetManagementSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  type Props,
  message,
  card,
  field,
  red,
  Grid,
  AssetSelect,
} from "./shared";

export default function MaintenanceTab({ assets, saving, refresh }: Props) {
  const dispatch = useAppDispatch();
  const [id, setId] = useState("");
  const [remarks, setRemarks] = useState("");

  const change = async (
    assetId: string,
    status: "available" | "maintenance",
    note?: string,
  ) => {
    try {
      await dispatch(
        changeAssetStatus({ id: assetId, status, remarks: note || null }),
      ).unwrap();
      toast.success("Status update ho gaya");
      setId("");
      setRemarks("");
      refresh();
    } catch (e) {
      toast.error(message(e));
    }
  };

  return (
    <div className="space-y-3">
      <div className={`${card} grid gap-3 sm:grid-cols-[1fr_1fr_auto]`}>
        <AssetSelect
          list={assets.filter((a) => a.status === "available")}
          value={id}
          onChange={setId}
        />
        <Input
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Kya kharab hai?"
          className={field}
        />
        <Button
          className={red}
          disabled={!id || saving}
          onClick={() => change(id, "maintenance", remarks.trim())}
        >
          Send to Repair
        </Button>
      </div>
      <Grid
        head={["Asset", "Branch", "Remarks", "Action"]}
        empty="Koi asset repair mein nahi hai."
        rows={assets
          .filter((a) => a.status === "maintenance")
          .map((a) => [
            `${a.name} (${a.code})`,
            a.branch || "-",
            a.remarks || "-",
            <Button
              key={a.id}
              size="sm"
              variant="outline"
              disabled={saving}
              onClick={() => change(a.id, "available")}
            >
              Mark Available
            </Button>,
          ])}
      />
    </div>
  );
}
