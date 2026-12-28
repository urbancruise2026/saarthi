"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAppDispatch } from "@/hooks/useRedux";
import {
  assignAssetToEmployee,
  editAsset,
  returnAssetFromEmployee,
} from "@/redux/features/Asset Management/AssetManagementSlice";
import BranchFilter from "@/components/FilterComponent/BranchFilter";
import EmployeeFilter from "@/components/FilterComponent/EmployeeFilter";
import { Button } from "@/components/ui/button";
import {
  type Props,
  message,
  card,
  field,
  red,
  full,
  AssetSelect,
} from "./shared";
import { WAREHOUSES } from "./types";

export default function TransferTab({ assets, saving, refresh }: Props) {
  const dispatch = useAppDispatch();
  const [empAsset, setEmpAsset] = useState("");
  const [employee, setEmployee] = useState("all");
  const [branchAsset, setBranchAsset] = useState("");
  const [branch, setBranch] = useState("all");
  const [warehouse, setWarehouse] = useState("");

  const toEmployee = async () => {
    const asset = assets.find((a) => a.id === empAsset);
    if (!asset || employee === "all")
      return toast.error("Asset aur employee select karo");
    if (asset.assignedTo === employee)
      return toast.error("Asset pehle se isi ke paas hai");

    try {
      await dispatch(returnAssetFromEmployee({ id: asset.id })).unwrap();
      await dispatch(
        assignAssetToEmployee({ id: asset.id, employeeId: employee }),
      ).unwrap();
      toast.success("Asset transfer ho gaya");
      setEmpAsset("");
      setEmployee("all");
    } catch (e) {
      toast.error(`${message(e)}. Asset ka status check karo.`);
    }
    refresh();
  };

  const toBranch = async () => {
    const a = assets.find((x) => x.id === branchAsset);
    if (!a || branch === "all")
      return toast.error("Asset aur branch select karo");

    try {
      await dispatch(
        editAsset({
          id: a.id,
          data: {
            name: a.name,
            category: a.category,
            serial: a.serial,
            status: a.status,
            branchId: branch,
            warehouse,
            purchaseDate: a.purchaseDate,
            value: String(a.value),
            seller: a.seller,
            invoiceNo: a.invoiceNo,
            warrantyTill: a.warrantyTill,
            remarks: a.remarks,
          },
        }),
      ).unwrap();
      toast.success("Branch transfer ho gaya");
      setBranchAsset("");
      setBranch("all");
      setWarehouse("");
      refresh();
    } catch (e) {
      toast.error(message(e));
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className={`${card} space-y-3`}>
        <h3 className="font-semibold">Employee se employee</h3>
        <AssetSelect
          list={assets.filter((a) => a.status === "assigned")}
          value={empAsset}
          onChange={setEmpAsset}
        />
        <div className={full}>
          <EmployeeFilter
            value={employee}
            onChange={(v: string) => setEmployee(v)}
            branchId="all"
            className={field}
          />
        </div>
        <Button className={red} disabled={saving} onClick={toEmployee}>
          Transfer to Employee
        </Button>
      </div>
      <div className={`${card} space-y-3`}>
        <h3 className="font-semibold">Branch se branch</h3>
        <AssetSelect
          list={assets.filter((a) => a.status !== "assigned")}
          value={branchAsset}
          onChange={setBranchAsset}
        />
        <div className={full}>
          <BranchFilter
            value={branch}
            onChange={(v: string) => {
              setBranch(v);
              setWarehouse("");
            }}
            className={field}
          />
        </div>
        <select
          aria-label="Warehouse"
          value={warehouse}
          onChange={(e) => setWarehouse(e.target.value)}
          disabled={!WAREHOUSES[branch]}
          className={field}
        >
          <option value="">Select warehouse (optional)</option>
          {(WAREHOUSES[branch] ?? []).map((w) => (
            <option key={w} value={w}>
              {w}
            </option>
          ))}
        </select>
        <Button className={red} disabled={saving} onClick={toBranch}>
          Transfer to Branch
        </Button>
      </div>
    </div>
  );
}
