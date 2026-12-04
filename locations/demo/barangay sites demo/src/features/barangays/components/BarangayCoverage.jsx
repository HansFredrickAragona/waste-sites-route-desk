import { useMemo } from "react";
import { Polygon, Tooltip } from "react-leaflet";
import { hasMapCoordinates } from "../../../shared/utils/reviewFormatting.js";
import { barangayGroupColor, barangayGroupName, inBarangayGroup } from "../data/barangayGroups.js";
import { siteCoverage } from "../data/siteCoverage.js";

export default function BarangayCoverage({ barangays, selectedId, activeGroupId, onSelect }) {
  const areas = useMemo(() => barangays.map(barangay => ({
    barangay,
    points: siteCoverage(barangay.pins.filter(hasMapCoordinates).map(pin => [Number(pin.latitude), Number(pin.longitude)])),
  })).filter(area => area.points.length), [barangays]);
  return areas.map(({ barangay, points }) => {
    const dimmed = Boolean(activeGroupId) && !inBarangayGroup(barangay, activeGroupId);
    const selected = selectedId === barangay.id;
    return <Polygon
      key={barangay.id}
      positions={points}
      bubblingMouseEvents={false}
      pathOptions={{ color: barangayGroupColor(barangay), weight: selected ? 3 : 1.5, opacity: dimmed ? 0.25 : 1, fillOpacity: dimmed ? 0.03 : selected ? 0.24 : 0.10 }}
      eventHandlers={{ click: () => onSelect(barangay.id, null) }}
    ><Tooltip sticky>{barangay.name} · {barangayGroupName(barangay)} · Approximate site coverage</Tooltip></Polygon>;
  });
}
