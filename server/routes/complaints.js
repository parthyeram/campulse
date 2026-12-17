import { buildImpactChain } from '../services/impact.js';
import { findGhostClusters } from '../services/ghosts.js';
import { validateComplaint, fail } from '../utils/validation.js';

export function registerComplaintRoutes(app, { db, campus, classify, save, view }) {
  app.get('/api/structured/complaints', (req, res) => {
    res.json({
      complaints: db.list.map(complaint => ({
        ...view(complaint, req.user),
        ...buildImpactChain(complaint)
      })),
      ghosts: findGhostClusters(db.list)
    });
  });

  app.post('/api/structured/complaints/preview', async (req, res) => {
    const error = validateComplaint(req.body, campus);
    if (error) return fail(res, error);
    const result = await classify(req.body.text, req.body.photo);
    res.json({
      ...result,
      severity: ['Low', 'Medium', 'High', 'Critical'][result.sev],
      impact: buildImpactChain({ ...req.body, ...result })
    });
  });

  return app;
}
