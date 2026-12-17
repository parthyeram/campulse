export const CAMPUS = {
  Classroom: { at: [19.1334, 72.9133], rooms: {} },
  Laboratory: { at: [19.1340, 72.9145], rooms: {} },
  Library: { at: [19.1326, 72.9140], rooms: {} },
  Hostel: { at: [19.1345, 72.9125], rooms: {} },
  Toilet: { at: [19.1330, 72.9140], rooms: {}, floorOnly: true }
};

export function getRoom(building, room) {
  return CAMPUS[building]?.rooms?.[room] || null;
}
