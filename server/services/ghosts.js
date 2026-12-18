export function findGhostClusters(complaints, days = 7) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  const groups = {};

  for (const complaint of complaints) {
    if (complaint.created < cutoff) continue;
    const key = `${complaint.building}, ${complaint.room}: ${complaint.category}`;
    (groups[key] ||= []).push(complaint);
  }

  return Object.entries(groups)
    .filter(([, reports]) => reports.length >= 2 || new Set(reports.flatMap(report => report.supporters || [])).size >= 2)
    .map(([where, reports]) => ({
      where,
      count: reports.length,
      category: reports[0].category,
      subcategory: reports[0].subcategory,
      building: reports[0].building,
      floor: reports[0].floor,
      room: reports[0].room,
      firstReported: Math.min(...reports.map(report => report.created)),
      latest: Math.max(...reports.map(report => report.created)),
      affectedStudents: new Set(reports.flatMap(report => report.supporters || [])).size,
      reports: reports.map(report => report.id)
    }));
}
