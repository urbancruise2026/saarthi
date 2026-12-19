import {
  ROLE,
  isManagerLocationEligible,
  normalizeName,
} from "./roleLocationRules";
import {
  fetchCitiesForZones,
  fetchZonesForRegions,
  type AppDispatchType,
} from "./locationApi";

export type ManagerLocationResult = {
  zones?: any[];
  cities?: any[];
  resetFields?: ("zone_ids" | "city_ids")[];
};

type Args = {
  dispatch: AppDispatchType;
  accessControlList: any[];
  managerId: number;
  roleName: string;
  subDeptName: string;
};

const zonePlaceholders = (ids: number[]) =>
  ids.map((id) => ({ id, zone_name: `Zone ${id}` }));

const idsOf = (list: any[]) => list.map((x) => x.id).filter(Boolean);

/**
 * Manager ke access (region/zone/city) ke hisaab se employee ke liye
 * kaunse zones / cities dikhane hain, ye nikalta hai.
 * State set nahi karta — sirf result return karta hai.
 */
export async function resolveManagerLocationAccess({
  dispatch,
  accessControlList,
  managerId,
  roleName,
  subDeptName,
}: Args): Promise<ManagerLocationResult | null> {
  if (!isManagerLocationEligible(subDeptName)) return null;

  const managerAccess = accessControlList.find(
    (item: any) => Number(item.employee_id) === Number(managerId),
  );
  if (!managerAccess) {
    console.warn("Manager access not found in accessControlList");
    return null;
  }

  const regionIds: number[] = managerAccess.region_ids || [];
  const zoneIds: number[] = managerAccess.zone_ids || [];
  const cityIds: number[] = managerAccess.city_ids || [];
  const role = normalizeName(roleName);

  // ---------- Travel Advisor ----------
  if (role === ROLE.TRAVEL_ADVISOR) {
    // Manager ke paas city_ids hain to sirf wahi cities (na mile to saari)
    const limitToManagerCities = (cities: any[]) => {
      if (cityIds.length === 0) return cities;
      const filtered = cities.filter((c) => cityIds.includes(c.id));
      return filtered.length > 0 ? filtered : cities;
    };

    if (zoneIds.length > 0) {
      const all = await fetchCitiesForZones(dispatch, zoneIds);
      return {
        zones: zonePlaceholders(zoneIds),
        cities: limitToManagerCities(all),
        resetFields: ["city_ids"],
      };
    }
    if (regionIds.length > 0) {
      const zones = await fetchZonesForRegions(dispatch, regionIds);
      const all = await fetchCitiesForZones(dispatch, idsOf(zones));
      return {
        zones,
        cities: limitToManagerCities(all),
        resetFields: ["city_ids"],
      };
    }
    return null;
  }

  // ---------- City Manager ----------
  if (role === ROLE.CITY_MANAGER) {
    if (regionIds.length > 0) {
      const zones = await fetchZonesForRegions(dispatch, regionIds);
      return { zones, cities: [], resetFields: ["zone_ids", "city_ids"] };
    }
    return { zones: [], cities: [] };
  }

  // ---------- Team Leader / Pre-Sales Team Leader ----------
  if (role === ROLE.TEAM_LEADER_SALES || role === ROLE.PRE_SALES_TEAM_LEADER) {
    if (zoneIds.length > 0) {
      const cities = await fetchCitiesForZones(dispatch, zoneIds);
      return {
        zones: zonePlaceholders(zoneIds),
        cities,
        resetFields: ["zone_ids", "city_ids"],
      };
    }
    if (regionIds.length > 0) {
      const zones = await fetchZonesForRegions(dispatch, regionIds);
      if (zones.length === 0) return { zones, cities: [] };
      const cities = await fetchCitiesForZones(dispatch, idsOf(zones));
      return { zones, cities, resetFields: ["zone_ids", "city_ids"] };
    }
    return null;
  }

  // ---------- Pre-Sales Executive ----------
  if (role === ROLE.PRE_SALES_EXECUTIVE) {
    if (zoneIds.length > 0) {
      const cities = await fetchCitiesForZones(dispatch, zoneIds);
      return {
        zones: zonePlaceholders(zoneIds),
        cities,
        resetFields: ["city_ids"],
      };
    }
    if (regionIds.length > 0) {
      const zones = await fetchZonesForRegions(dispatch, regionIds);
      if (zones.length === 0) return { zones, cities: [] };
      const cities = await fetchCitiesForZones(dispatch, idsOf(zones));
      return { zones, cities, resetFields: ["city_ids"] };
    }
    return { cities: [] };
  }

  return null;
}
