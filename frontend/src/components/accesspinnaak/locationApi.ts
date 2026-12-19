import { fetchZoneCities } from "@/redux/features/ZoneCity/zoneCitySlice";
import { fetchZonesByRegionId } from "@/redux/features/Zone/zoneSlice";
import type { useAppDispatch } from "@/hooks/useRedux";

export type AppDispatchType = ReturnType<typeof useAppDispatch>;

// API kabhi [] deti hai, kabhi { data: [] }
export const unwrapList = (res: any): any[] =>
  Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];

export async function fetchZonesForRegions(
  dispatch: AppDispatchType,
  regionIds: number[],
): Promise<any[]> {
  const results = await Promise.all(
    regionIds.map((id) => dispatch(fetchZonesByRegionId(id)).unwrap()),
  );
  return results.flatMap(unwrapList);
}

export async function fetchCitiesForZones(
  dispatch: AppDispatchType,
  zoneIds: number[],
): Promise<any[]> {
  const results = await Promise.all(
    zoneIds.map(async (id) => {
      try {
        return unwrapList(await dispatch(fetchZoneCities(id)).unwrap());
      } catch (err) {
        console.error("Error fetching cities for zone", id, err);
        return [];
      }
    }),
  );
  return results.flat();
}
