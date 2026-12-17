import { getRoom } from '../data/campus.js';

export function buildImpactChain(complaint) {
  const room = getRoom(complaint.building, complaint.room);
  const chain = [`${complaint.category} issue in ${complaint.room}`];

  if (complaint.category === 'Plumbing') {
    chain.push('Water may reach electrical equipment', 'Check power supply first');
  }

  if (complaint.category === 'Electrical') {
    chain.push('Safety risk and possible power interruption');
  }

  if (room) {
    chain.push(`About ${room.people} people may lose access`);
    chain.push(...room.uses.map(activity => `May affect: ${activity}`));
  }

  return { chain, people: room?.people || 0 };
}

export function recommendedResponse(complaint, people = 0) {
  if (complaint.category === 'Plumbing') {
    return 'Inspect electrical supply before starting plumbing maintenance.';
  }
  if (people >= 40) {
    return 'Assign the responsible department today and notify affected classes.';
  }
  return 'Schedule a standard inspection and monitor repeat reports.';
}
