export const isImage = value =>
  typeof value === 'string' &&
  /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value);

export function validateComplaint({ text, building, room, photo }, campus) {
  if (!text?.trim()) return 'Add a description';
  if (!campus[building]) return 'Choose a valid campus building';
  if (!room?.trim()) return 'Add a room or exact location';
  if (photo && !isImage(photo)) return 'Photo must be a JPEG, PNG, or WebP image';
  return null;
}

export const fail = (res, message, status = 400) =>
  res.status(status).json({ error: message });
