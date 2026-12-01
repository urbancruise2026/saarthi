"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { fetchHierarchyThunk } from "@/redux/features/Accesscontrol/accesscontrolSlice";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function HierarchyDialog({ open, onOpenChange }: Props) {
  const dispatch = useAppDispatch();
  const { hierarchy = [], hierarchyLoading = false } = useAppSelector(
    (state: any) => state.accessControl || {},
  );

  // Kaun sa region / zone expand hai
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (open) {
      dispatch(fetchHierarchyThunk(undefined));
    }
  }, [open, dispatch]);

  const toggle = (key: string) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  const Arrow = ({ isOpen }: { isOpen: boolean }) => (
    <span className="inline-block w-4 text-xs">{isOpen ? "▼" : "▶"}</span>
  );

  // ============================
  // CSV Export
  // ============================
  // Nested data ko flat rows mein convert karo (Region | Zone | City)
  const getFlatRows = () => {
    const rows: { Region: string; Zone: string; City: string }[] = [];

    hierarchy.forEach((region: any) => {
      if (region.zones.length === 0) {
        rows.push({ Region: region.region_name, Zone: "", City: "" });
        return;
      }

      region.zones.forEach((zone: any) => {
        if (zone.cities.length === 0) {
          rows.push({
            Region: region.region_name,
            Zone: zone.zone_name,
            City: "",
          });
          return;
        }

        zone.cities.forEach((city: any) => {
          rows.push({
            Region: region.region_name,
            Zone: zone.zone_name,
            City: city.city_name,
          });
        });
      });
    });

    return rows;
  };

  const handleExportCSV = () => {
    const rows = getFlatRows();
    if (rows.length === 0) return;

    const escape = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const header = "Region,Zone,City";
    const body = rows
      .map((r) => [r.Region, r.Zone, r.City].map(escape).join(","))
      .join("\n");

    // \uFEFF => Excel mein special characters sahi dikhane ke liye
    const blob = new Blob(["\uFEFF" + header + "\n" + body], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hierarchy.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle>Region → Zone → City</DialogTitle>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleExportCSV}
              disabled={hierarchyLoading || hierarchy.length === 0}
            >
              Export CSV
            </Button>
          </div>
        </DialogHeader>

        {hierarchyLoading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Loading hierarchy...
          </p>
        ) : hierarchy.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No data found
          </p>
        ) : (
          <div className="space-y-2 text-sm">
            {hierarchy.map((region: any) => {
              const rKey = `r-${region.id}`;
              return (
                <div key={rKey} className="rounded-md border">
                  {/* REGION */}
                  <button
                    type="button"
                    onClick={() => toggle(rKey)}
                    className="flex w-full items-center gap-1 bg-muted/50 px-3 py-2 text-left font-semibold"
                  >
                    <Arrow isOpen={!!expanded[rKey]} />
                    {region.region_name}
                    <span className="ml-auto text-xs font-normal text-muted-foreground">
                      {region.zones.length} zones
                    </span>
                  </button>

                  {expanded[rKey] && (
                    <div className="space-y-1 p-2 pl-6">
                      {region.zones.length === 0 && (
                        <p className="text-xs text-muted-foreground">
                          No zones
                        </p>
                      )}

                      {region.zones.map((zone: any) => {
                        const zKey = `z-${zone.id}`;
                        return (
                          <div key={zKey}>
                            {/* ZONE */}
                            <button
                              type="button"
                              onClick={() => toggle(zKey)}
                              className="flex w-full items-center gap-1 rounded px-2 py-1.5 text-left hover:bg-muted"
                            >
                              <Arrow isOpen={!!expanded[zKey]} />
                              {zone.zone_name}
                              <span className="ml-auto text-xs text-muted-foreground">
                                {zone.cities.length} cities
                              </span>
                            </button>

                            {/* CITIES */}
                            {expanded[zKey] && (
                              <div className="flex flex-wrap gap-2 py-2 pl-8">
                                {zone.cities.length === 0 ? (
                                  <p className="text-xs text-muted-foreground">
                                    No cities
                                  </p>
                                ) : (
                                  zone.cities.map((city: any) => (
                                    <span
                                      key={city.id}
                                      className="rounded-full border bg-blue-50 px-3 py-1 text-xs text-blue-700"
                                    >
                                      {city.city_name}
                                    </span>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
