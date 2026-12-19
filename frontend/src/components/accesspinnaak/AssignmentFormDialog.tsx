import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import FormField from "./FormField";
import MultiSelect from "./MultiSelect";
import { getEmployeeFullName } from "./mapAssignments";
import type { AssignmentFormController } from "./useAssignmentForm";

type Props = {
  ctrl: AssignmentFormController;
  employees: any[];
  departments: any[];
  isSubmitLoading: boolean;
};

export default function AssignmentFormDialog({
  ctrl,
  employees,
  departments,
  isSubmitLoading,
}: Props) {
  const {
    openFormDialog,
    editId,
    form,
    showErrors,
    errors,
    showCountryDropdown,
    subDepartments,
    roles,
    regions,
    zones,
    cities,
    countryOptions,
    locationVisibility,
    alreadyAssignedIds,
  } = ctrl;

  const isEdit = editId !== null;

  return (
    <Dialog open={openFormDialog} onOpenChange={ctrl.handleDialogOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit Employee Assignment" : "Add Employee Assignment"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={ctrl.handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* Employee */}
            <FormField
              label="Employee Name"
              required
              error={showErrors && !!errors.employee_id}
            >
              <Select
                value={form.employee_id?.toString() || ""}
                onValueChange={ctrl.handleEmployeeChange}
                disabled={isEdit}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees?.map((emp: any) => (
                    <SelectItem key={emp.id} value={emp.id.toString()}>
                      {getEmployeeFullName(emp) || `Employee #${emp.id}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            {/* Department (auto) */}
            <FormField
              label="Department"
              required
              error={showErrors && !!errors.department_id}
            >
              <Select value={form.department_id?.toString() || ""} disabled>
                <SelectTrigger>
                  <SelectValue placeholder="Auto selected" />
                </SelectTrigger>
                <SelectContent>
                  {departments
                    ?.filter(
                      (d: any) =>
                        d?.is_active === 1 ||
                        d?.is_active === true ||
                        d?.is_active === undefined,
                    )
                    .map((dept: any) => (
                      <SelectItem key={dept.id} value={dept.id.toString()}>
                        {dept.department_name || dept.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </FormField>

            {/* Sub Department (auto) */}
            <FormField
              label="Sub Department"
              required
              error={showErrors && !!errors.subDepartment_id}
            >
              <Select value={form.subDepartment_id?.toString() || ""} disabled>
                <SelectTrigger>
                  <SelectValue placeholder="Auto selected" />
                </SelectTrigger>
                <SelectContent>
                  {subDepartments.map((sub: any) => (
                    <SelectItem key={sub.id} value={sub.id.toString()}>
                      {sub.subDepartment_name ||
                        sub.sub_department_name ||
                        sub.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            {/* Role (auto) */}
            <FormField
              label="Role"
              required
              error={showErrors && !!errors.role_id}
            >
              <Select value={form.role_id?.toString() || ""} disabled>
                <SelectTrigger>
                  <SelectValue placeholder="Auto selected" />
                </SelectTrigger>
                <SelectContent>
                  {roles.map((role: any) => (
                    <SelectItem key={role.id} value={role.id.toString()}>
                      {role.role_name || role.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>

            {/* Reporting Manager OR Country */}
            {!showCountryDropdown ? (
              <FormField label="Reporting Manager">
                <Select value={form.manager_id?.toString() || ""} disabled>
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        form.manager_name
                          ? form.manager_name
                          : form.employee_id
                            ? "No manager assigned"
                            : "Auto selected"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {form.manager_id && (
                      <SelectItem value={form.manager_id.toString()}>
                        {form.manager_name || `Manager #${form.manager_id}`}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </FormField>
            ) : (
              <FormField label="Country (No Manager — Select to load Regions)">
                <Select
                  value={form.country_id?.toString() || ""}
                  onValueChange={ctrl.handleCountryChange}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent>
                    {countryOptions.map((c) => (
                      <SelectItem key={c.id} value={c.id.toString()}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            )}

            {/* Region */}
            {locationVisibility.showRegion && (
              <FormField
                label="Region"
                required
                error={showErrors && !!errors.region_ids}
              >
                <MultiSelect
                  options={regions.map((r: any) => ({
                    id: r.id,
                    name: r.region_name || r.name,
                  }))}
                  selected={form.region_ids}
                  onChange={ctrl.handleRegionChange}
                  placeholder={
                    regions.length === 0
                      ? "Select country first"
                      : "Select regions"
                  }
                  disabled={regions.length === 0}
                  error={showErrors && !!errors.region_ids}
                  disabledIds={alreadyAssignedIds.regionIds}
                />
              </FormField>
            )}

            {/* Zone */}
            {locationVisibility.showZone && (
              <FormField
                label="Zone"
                required
                error={showErrors && !!errors.zone_ids}
              >
                <MultiSelect
                  options={zones.map((z: any) => ({
                    id: z.id,
                    name: z.zone_name || z.name,
                  }))}
                  selected={form.zone_ids}
                  onChange={ctrl.handleZoneChange}
                  placeholder={
                    zones.length === 0 ? "Select region first" : "Select zones"
                  }
                  disabled={zones.length === 0}
                  error={showErrors && !!errors.zone_ids}
                  disabledIds={alreadyAssignedIds.zoneIds}
                />
              </FormField>
            )}

            {/* City */}
            {locationVisibility.showCity && (
              <FormField
                label="City"
                required
                error={showErrors && !!errors.city_ids}
              >
                <MultiSelect
                  options={cities.map((c: any) => ({
                    id: c.id,
                    name: c.city_name || c.name,
                  }))}
                  selected={form.city_ids}
                  onChange={ctrl.handleCityChange}
                  placeholder={
                    cities.length === 0 ? "Select zone first" : "Select cities"
                  }
                  disabled={cities.length === 0}
                  error={showErrors && !!errors.city_ids}
                  disabledIds={alreadyAssignedIds.cityIds}
                />
              </FormField>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={ctrl.closeDialog}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitLoading}>
              {isSubmitLoading
                ? isEdit
                  ? "Updating..."
                  : "Saving..."
                : isEdit
                  ? "Update Assignment"
                  : "Save Assignment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
