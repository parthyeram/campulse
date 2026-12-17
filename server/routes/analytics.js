import { findGhostClusters } from '../services/ghosts.js';

export function registerAnalyticsRoutes(app, { db }) {
  app.get('/api/structured/analytics', (req, res) => {
    const complaints = db.list;
    const byDepartment = {};

    for (const complaint of complaints) {
      byDepartment[complaint.department] =
        (byDepartment[complaint.department] || 0) + 1;
    }

    res.json({
      total: complaints.length,
      active: complaints.filter(c => c.status !== 'Resolved').length,
      verified: complaints.filter(c => c.status === 'Resolved').length,
      emerging: findGhostClusters(complaints),
      byDepartment
    });
  });

  return app;
}
