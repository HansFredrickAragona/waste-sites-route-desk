export function reviewedScheduleText(site, type, day = null) {
  return (site.schedule ?? []).flatMap((group) => {
    const value = group[type];
    return Array.isArray(value) ? value : value && typeof value === "object" ? [value] : [];
  }).filter((row) => !day || row.day === day || row.day === "Everyday")
    .map((row) => [row.day, row.time].filter(Boolean).join(" ")).filter(Boolean).join("; ");
}
