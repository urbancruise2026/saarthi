"use client";

import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { fetchAssignmentHistory } from "@/redux/features/Asset Management/AssetManagementSlice";
import { Input } from "@/components/ui/input";
import { day, field, Grid } from "./shared";

export default function HistoryTab() {
  const dispatch = useAppDispatch();
  const { history, historyLoading } = useAppSelector((s) => s.asset);
  const [q, setQ] = useState("");

  useEffect(() => {
    dispatch(fetchAssignmentHistory({}));
  }, [dispatch]);

  const rows = history.filter((h) =>
    `${h.asset_name} ${h.asset_code} ${h.employee_name}`
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  );

  return (
    <div className="space-y-3">
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Asset ya employee search karo..."
        className={field}
      />
      <Grid
        head={["Asset", "Employee", "Assigned", "Returned", "Remarks"]}
        empty={historyLoading ? "Loading..." : "Koi history nahi mili."}
        rows={rows.map((h) => [
          `${h.asset_name} (${h.asset_code})`,
          h.employee_name || `#${h.employee_id}`,
          day(h.assigned_date),
          h.returned_date ? (
            day(h.returned_date)
          ) : (
            <span className="font-medium text-emerald-600">Abhi iske paas</span>
          ),
          h.remarks || "-",
        ])}
      />
    </div>
  );
}
