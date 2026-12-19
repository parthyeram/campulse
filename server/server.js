import express from 'express';
import http from 'http';
import fs from 'fs';
import crypto from 'crypto';
import { Server } from 'socket.io';
import { CAMPUS } from './data/campus.js';
import { isImage, fail } from './utils/validation.js';
import { buildImpactChain } from './services/impact.js';
import { findGhostClusters } from './services/ghosts.js';
import { analyzeComplaint, analyzeWithProvider, simulateDelay } from './services/ai.js';
import pg from 'pg';

const LEVEL = ['Low', 'Medium', 'High', 'Critical'];
const RULES = [
  ['Electrical', /wire|spark|shock|socket|light|fan|switch|power/i, 'Electrical'],
  ['IT equipment', /computer|projector|wifi|network|printer|monitor/i, 'IT'],
  ['Plumbing', /water|leak|tap|pipe|drain|flush/i, 'Plumbing'],
  ['Sanitation', /garbage|dirty|toilet|washroom|smell|clean/i, 'Housekeeping'],
  ['Furniture', /desk|bench|chair|table|door|window|shelf/i, 'Facilities'],
  ['Security', /theft|unsafe|security|intruder|bully|harass|access control/i, 'Security'],
  ['Infrastructure', /road|path|stair|lift|roof|wall|ceiling|building/i, 'Facilities'],
  ['Facility damage', /.*/, 'Maintenance']
];
const hash = (value, salt = crypto.randomBytes(8).toString('hex')) => `${salt}:${crypto.scryptSync(value, salt, 32).toString('hex')}`;
const db = fs.existsSync('data.json') ? JSON.parse(fs.readFileSync('data.json')) : { n: 0, list: [], users: [] };
try { process.loadEnvFile(); } catch {}
const { Pool } = pg;
let pool;
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && !db.users.some(user => user.role === 'admin')) {
  db.users.push({ id: process.env.ADMIN_EMAIL, name: 'Campus Admin', email: process.env.ADMIN_EMAIL, role: 'admin', pass: hash(process.env.ADMIN_PASSWORD) });
  fs.writeFileSync('data.json', JSON.stringify(db));
}
const demoUsers = [
  { email: 'demo.student@campus.local', name: 'Demo Student', role: 'student', password: 'student123' },
  { email: 'demo.teaching@campus.local', name: 'Demo Teaching Staff', role: 'staff', password: 'teaching123' },
  { email: 'demo.maintenance@campus.local', name: 'Demo Maintenance Officer', role: 'maintenance', department: 'Facilities', password: 'maintenance123' },
  { email: 'aarav.electrician@campus.local', name: 'Aarav Patil', role: 'maintenance', department: 'Electrical', categories: ['Electrical'], subcategories: ['Lighting', 'Fan or switch', 'Socket', 'Wiring'], password: 'staff12345' },
  { email: 'meera.electrician@campus.local', name: 'Meera Kulkarni', role: 'maintenance', department: 'Electrical', categories: ['Electrical'], subcategories: ['Lighting', 'Power safety', 'Generator'], password: 'staff12345' },
  { email: 'rohan.plumber@campus.local', name: 'Rohan Deshmukh', role: 'maintenance', department: 'Plumbing', categories: ['Plumbing'], subcategories: ['Water leakage', 'Tap', 'Pipeline', 'Drainage'], password: 'staff12345' },
  { email: 'pooja.plumber@campus.local', name: 'Pooja Jadhav', role: 'maintenance', department: 'Plumbing', categories: ['Plumbing'], subcategories: ['Flush', 'Water supply', 'Water cooler'], password: 'staff12345' },
  { email: 'aditya.it@campus.local', name: 'Aditya Kulkarni', role: 'maintenance', department: 'IT', categories: ['IT equipment'], subcategories: ['Computer', 'Projector', 'Network port'], password: 'staff12345' },
  { email: 'neha.it@campus.local', name: 'Neha Joshi', role: 'maintenance', department: 'IT', categories: ['IT equipment'], subcategories: ['Wi-Fi', 'Printer', 'CCTV'], password: 'staff12345' },
  { email: 'sneha.housekeeping@campus.local', name: 'Sneha Jadhav', role: 'maintenance', department: 'Housekeeping', categories: ['Sanitation'], subcategories: ['Garbage', 'Cleanliness', 'Waste disposal'], password: 'staff12345' },
  { email: 'kiran.housekeeping@campus.local', name: 'Kiran Shinde', role: 'maintenance', department: 'Housekeeping', categories: ['Sanitation'], subcategories: ['Toilet', 'Odour', 'Pest control'], password: 'staff12345' },
  { email: 'vikram.facilities@campus.local', name: 'Vikram More', role: 'maintenance', department: 'Facilities', categories: ['Furniture', 'Infrastructure'], subcategories: ['Desk or bench', 'Door or window', 'Floor damage'], password: 'staff12345' },
  { email: 'ananya.facilities@campus.local', name: 'Ananya Pawar', role: 'maintenance', department: 'Facilities', categories: ['Furniture', 'Infrastructure'], subcategories: ['Chair', 'Library shelf', 'Accessibility'], password: 'staff12345' },
  { email: 'nikhil.security@campus.local', name: 'Nikhil Pawar', role: 'maintenance', department: 'Security', categories: ['Security'], subcategories: ['Access control', 'Theft', 'Emergency exit'], password: 'staff12345' },
  { email: 'kavya.security@campus.local', name: 'Kavya Chavan', role: 'maintenance', department: 'Security', categories: ['Security'], subcategories: ['Fire safety', 'Unsafe area', 'Unauthorized access'], password: 'staff12345' },
  { email: 'rahul.civil@campus.local', name: 'Rahul Gaikwad', role: 'maintenance', department: 'Civil Maintenance', categories: ['Infrastructure'], subcategories: ['Building damage', 'Ceiling damage', 'Roof or wall'], password: 'staff12345' },
  { email: 'isha.civil@campus.local', name: 'Isha Deshmukh', role: 'maintenance', department: 'Civil Maintenance', categories: ['Infrastructure'], subcategories: ['Road or pathway', 'Stairs or lift', 'Parking area'], password: 'staff12345' }
];
let demoChanged = false;
for (const demo of demoUsers) {
  if (!db.users.some(user => user.email === demo.email)) {
    db.users.push({ id: demo.email, name: demo.name, email: demo.email, role: demo.role, department: demo.department || '', categories: demo.categories || [], subcategories: demo.subcategories || [], pass: hash(demo.password) });
    demoChanged = true;
  }
}
if (demoChanged) fs.writeFileSync('data.json', JSON.stringify(db));

const maintenanceSpecialities = {
  'Aarav Patil': 'Electrician · lighting, fans, switches, wiring',
  'Meera Kulkarni': 'Electrician · power safety, generators, sockets',
  'Rohan Deshmukh': 'Plumber · water leakage, taps, pipelines, drainage',
  'Pooja Jadhav': 'Plumber · flush systems, water supply, water coolers',
  'Aditya Kulkarni': 'IT Technician · computers, projectors, network ports',
  'Neha Joshi': 'IT Technician · Wi-Fi, printers, CCTV',
  'Sneha Jadhav': 'Housekeeping · garbage, cleanliness, waste disposal',
  'Kiran Shinde': 'Housekeeping · toilets, odour, pest control',
  'Vikram More': 'Carpentry / Facilities Staff · desks, doors, floor damage',
  'Ananya Pawar': 'Carpentry / Facilities Staff · chairs, shelves, accessibility',
  'Nikhil Pawar': 'Security Officer · access control, theft, emergency exits',
  'Kavya Chavan': 'Security Officer · fire safety, unsafe areas, unauthorized access',
  'Rahul Gaikwad': 'Civil Maintenance Staff · building, ceiling, roof and wall repairs',
  'Isha Deshmukh': 'Civil Maintenance Staff · roads, stairs, lifts and parking'
};
let specialityChanged = false;
for (const user of db.users) {
  if (['Rahul Gaikwad', 'Isha Deshmukh'].includes(user.name) && user.department !== 'Civil Maintenance') { user.department = 'Civil Maintenance'; specialityChanged = true; }
  if (maintenanceSpecialities[user.name] && user.speciality !== maintenanceSpecialities[user.name]) {
    user.speciality = maintenanceSpecialities[user.name];
    specialityChanged = true;
  }
}
if (specialityChanged) fs.writeFileSync('data.json', JSON.stringify(db));
let infrastructureChanged = false;
for (const complaint of db.list) {
  if (complaint.category === 'Infrastructure' && complaint.department !== 'Civil Maintenance') { complaint.department = 'Civil Maintenance'; infrastructureChanged = true; }
}
if (infrastructureChanged) fs.writeFileSync('data.json', JSON.stringify(db));

const sessions = new Map();
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.json({ limit: '6mb' }));
app.use(express.static('public'));
const save = () => { fs.writeFileSync('data.json', JSON.stringify(db)); if (pool) pool.query('UPDATE campulse_state SET state = $1, updated_at = NOW() WHERE id = 1', [db]).catch(error => console.error('PostgreSQL save failed:', error.message)); io.emit('changed'); };
async function initializePostgres() {
  if (!process.env.DATABASE_URL) return;
  pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 5 });
  await pool.query('CREATE TABLE IF NOT EXISTS campulse_state (id INTEGER PRIMARY KEY, state JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
  const result = await pool.query('SELECT state FROM campulse_state WHERE id = 1');
  if (result.rows[0]?.state) {
    const saved = result.rows[0].state;
    db.n = saved.n || 0;
    db.list = Array.isArray(saved.list) ? saved.list : [];
    db.users = Array.isArray(saved.users) ? saved.users : [];
  } else {
    await pool.query('INSERT INTO campulse_state (id, state) VALUES (1, $1)', [db]);
  }
  db.users.filter(user => ['Rahul Gaikwad', 'Isha Deshmukh'].includes(user.name)).forEach(user => { user.department = 'Civil Maintenance'; });
  db.list.filter(item => item.category === 'Infrastructure').forEach(item => { item.department = 'Civil Maintenance'; });
  await pool.query('UPDATE campulse_state SET state = $1, updated_at = NOW() WHERE id = 1', [db]);
  fs.writeFileSync('data.json', JSON.stringify(db));
  console.log('PostgreSQL persistence enabled');
}

async function classify(text = '', photo = '') {
  const result = await analyzeComplaint({ text, photo });
  const department = result.category === 'Electrical' ? 'Electrical' : result.category === 'IT equipment' ? 'IT' : result.category === 'Plumbing' ? 'Plumbing' : result.category === 'Sanitation' ? 'Housekeeping' : result.category === 'Security' ? 'Security' : result.category === 'Infrastructure' ? 'Civil Maintenance' : 'Facilities';
  return { category: result.category, subcategory: result.subcategory, department, sev: LEVEL.indexOf(result.severity), priority: result.priority, by: result.provider };
}
const words = text => new Set(text.toLowerCase().match(/[a-z]{3,}/g) || []);
const similar = (a, b) => { const x = words(a), y = words(b), n = [...x].filter(word => y.has(word)).length; return n / (x.size + y.size - n || 1); };
const same = (a, b) => a.category === b.category && a.subcategory === b.subcategory && a.building === b.building && String(a.floor || '') === String(b.floor || '') && a.room.toLowerCase() === b.room.toLowerCase();
function shaped(complaint, user) { const impact = buildImpactChain(complaint); const { supporters, owner, ...rest } = complaint; const score = Math.min(3, complaint.sev + (supporters.length >= 3 ? 1 : 0) + (impact.people >= 50 && complaint.sev >= 2 ? 1 : 0)); return { ...rest, ...impact, reporter: complaint.anonymous && user.id !== owner ? 'Anonymous' : complaint.reporter, count: supporters.length, mine: supporters.includes(user.id), priority: complaint.priorityOverride || LEVEL[score] }; }
const log = (complaint, user, text) => complaint.history.push({ at: Date.now(), by: user.role, text });
const loginSession = user => { const token = crypto.randomUUID(); sessions.set(token, user.id); return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role, department: user.department || '' } }; };

app.post('/api/login', (req, res) => { const { email, password, role } = req.body; const user = db.users.find(item => item.email === email); if (!user || user.role !== role || hash(String(password), user.pass.split(':')[0]) !== user.pass) return fail(res, 'Wrong email or password', 401); res.json(loginSession(user)); });
app.post('/api/maintenance/department-login', (req, res) => { const { email, password, department } = req.body; const user = db.users.find(item => item.email === email && item.role === 'maintenance'); const key = `DEPARTMENT_PASSWORD_${String(department || '').toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`; if (!user || !process.env[key] || String(password) !== process.env[key]) return fail(res, 'Invalid department password', 401); res.json(loginSession({ ...user, department })); });
app.post('/api/register', (req, res) => { const { name, email, password, college, institutionId, department } = req.body; if (!name || !email || String(password).length < 6) return fail(res, 'Enter name, college email and a password of 6+ characters'); if (db.users.some(item => item.email === email)) return fail(res, 'That email is already registered'); const user = { id: email, name, email, college: String(college || ''), institutionId: String(institutionId || ''), department: String(department || ''), role: 'student', pass: hash(String(password)) }; db.users.push(user); save(); res.json(loginSession(user)); });
app.use('/api', (req, res, next) => { req.user = db.users.find(user => user.id === sessions.get(req.headers.authorization)); req.user ? next() : fail(res, 'Please sign in again', 401); });

app.post('/api/analyze', async (req, res) => { const { text = '', photo = '' } = req.body; if (!text.trim() && !photo) return fail(res, 'Add a description or photo first'); const result = await classify(text, photo); const detail = `${result.category} issue reported on campus. The reported location and available evidence indicate that the ${result.department} team should inspect the area, confirm the cause, and record a repair update. Estimated severity: ${LEVEL[result.sev]}.`; res.json({ ...result, severity: LEVEL[result.sev], priority: LEVEL[result.sev], summary: detail }); });
app.post('/api/analyze/provider', async (req, res) => { const { provider, text = '', photo = '' } = req.body; if (!text.trim() && !photo) return fail(res, 'Add a description or photo first'); try { const result = await analyzeWithProvider(provider, { text, photo }); res.json(result); } catch (error) { fail(res, `${provider} failed: ${error.message}`, 502); } });
app.post('/api/simulate', async (req, res) => { const { complaint, days = 3 } = req.body; if (!complaint || !Number.isFinite(Number(days))) return fail(res, 'Complaint and delay days are required'); const delay = Math.max(1, Math.min(30, Number(days))); const rules = []; if (complaint.category === 'Plumbing') rules.push('Inspect electrical safety and possible equipment exposure before normal room use.'); if (complaint.category === 'Electrical') rules.push('Keep the affected area under safety review and assess possible power interruption.'); if (Number(complaint.people) >= 40) rules.push(`Review possible access disruption for approximately ${complaint.people} people.`); if (Number(complaint.count) >= 3) rules.push('Review related complaints together instead of treating them as isolated reports.'); if (delay >= 3) rules.push('Check whether temporary relocation, signage, or a backup room is required.'); const ai = await simulateDelay({ complaint, days: delay, ruleConsequences: rules }); res.json({ days: delay, ruleConsequences: rules, ...ai }); });
app.get('/api/data', (req, res) => res.json({ list: db.list.map(item => shaped(item, req.user)).reverse(), notifications: db.list.filter(item => item.owner === req.user.id && item.notification).map(item => item.notification).reverse(), ghosts: findGhostClusters(db.list), campus: CAMPUS }));
app.get('/api/admin/team', (req, res) => { if (req.user.role !== 'admin') return fail(res, 'Admin access required', 403); res.json({ maintenance: db.users.filter(user => user.role === 'maintenance').map(({ id, name, email, department, categories = [], subcategories = [], speciality = '' }) => ({ id, name, email, department, categories, subcategories, speciality })) }); });
app.get('/api/admin/ghost-detector', (req, res) => { if (req.user.role !== 'admin') return fail(res, 'Admin access required', 403); res.json({ clusters: findGhostClusters(db.list), reports: db.list.map(({ id, category, subcategory, building, floor, room, created, status }) => ({ id, category, subcategory, building, floor, room, created, status })) }); });
app.get('/api/admin/repeat-offenders', (req, res) => { if (req.user.role !== 'admin') return fail(res, 'Admin access required', 403); const groups = {}; db.list.forEach(item => { const key = [item.category, item.subcategory, item.building, item.floor, item.room].join('|'); groups[key] ??= []; groups[key].push(item); }); const offenders = Object.entries(groups).filter(([, reports]) => reports.length > 1 && reports.some(item => ['Resolved', 'Reopened'].includes(item.status))).map(([key, reports]) => ({ key, category: reports[0].category, subcategory: reports[0].subcategory, building: reports[0].building, floor: reports[0].floor, room: reports[0].room, reports: reports.length, firstReported: Math.min(...reports.map(item => item.created || 0)), latest: Math.max(...reports.map(item => item.created || 0)), resolved: reports.filter(item => item.status === 'Resolved').length, reopened: reports.filter(item => item.status === 'Reopened').length, affectedStudents: new Set(reports.flatMap(item => item.supporters || [])).size })); res.json({ offenders }); });
app.get('/api/admin/repeat-offenders', (req, res) => { if (req.user.role !== 'admin') return fail(res, 'Admin access required', 403); const groups = {}; db.list.forEach(item => { const key = [item.category, item.subcategory, item.building, item.floor, item.room].join('|'); groups[key] ??= []; groups[key].push(item); }); res.json({ offenders: Object.entries(groups).filter(([, reports]) => reports.length > 1).map(([key, reports]) => ({ key, category: reports[0].category, subcategory: reports[0].subcategory, building: reports[0].building, floor: reports[0].floor, room: reports[0].room, reports: reports.length, firstReported: Math.min(...reports.map(item => item.created || 0)), latest: Math.max(...reports.map(item => item.created || 0)), resolved: reports.filter(item => item.status === 'Resolved').length, reopened: reports.filter(item => item.status === 'Reopened').length, affectedStudents: new Set(reports.flatMap(item => item.supporters || [])).size })) }); });
app.get('/api/admin/trustfix', (req, res) => { if (req.user.role !== 'admin') return fail(res, 'Admin access required', 403); res.json({ cases: db.list.filter(item => item.proof || ['Verify', 'Resolved', 'Reopened'].includes(item.status)).map(item => ({ id: item.id, title: item.title, status: item.status, proof: item.proof || '', technician: item.technician || '', proofAt: item.proofAt || null, resolvedAt: item.resolvedAt || null, verdict: item.verdict || '', recurrenceFlag: !!item.recurrenceFlag, history: item.history || [] })) }); });
app.post('/api/admin/complaints/:id/review', (req, res) => { if (req.user.role !== 'admin') return fail(res, 'Admin access required', 403); const complaint = db.list.find(item => item.id === req.params.id); if (!complaint) return fail(res, 'Complaint not found', 404); const decision = req.body.decision; if (!['accept', 'reject'].includes(decision)) return fail(res, 'Choose accept or reject'); if (decision === 'accept') { complaint.status = 'Open'; complaint.reviewedBy = req.user.name; complaint.reviewedAt = Date.now(); complaint.rejectionReason = ''; log(complaint, req.user, 'Report accepted by admin'); } else { const reason = String(req.body.reason || 'The report needs more information before it can be processed.').trim().slice(0, 300); complaint.status = 'Rejected'; complaint.reviewedBy = req.user.name; complaint.reviewedAt = Date.now(); complaint.rejectionReason = reason; complaint.notification = { at: Date.now(), type: 'rejected', complaintId: complaint.id, message: `Your complaint ${complaint.id} was rejected by Admin: ${reason}` }; log(complaint, req.user, `Report rejected by admin: ${reason}`); } save(); res.json(shaped(complaint, req.user)); });
app.use('/api/complaints', (req, res, next) => { if (req.method === 'POST' && req.path === '/' && req.user.role === 'maintenance') return fail(res, 'Maintenance Staff cannot create complaints', 403); if (req.method === 'POST' && req.path === '/' && req.user.role === 'staff') req.user = { ...req.user, role: 'student' }; next(); });
app.post('/api/complaints/:id/assign', (req, res) => { if (req.user.role !== 'admin') return fail(res, 'Admin access required', 403); const complaint = db.list.find(item => item.id === req.params.id); const officer = db.users.find(item => item.id === req.body.officerId && item.role === 'maintenance'); if (!complaint || !officer) return fail(res, 'Complaint or maintenance officer not found', 404); const categoryMatch = !officer.categories?.length || officer.categories.includes(complaint.category); const subcategoryMatch = !officer.subcategories?.length || officer.subcategories.includes(complaint.subcategory); const departmentMatch = !complaint.department || officer.department === complaint.department; if (!categoryMatch || !subcategoryMatch || !departmentMatch) return fail(res, 'Choose an officer from the complaint department and matching category'); complaint.assignedTo = officer.name; complaint.assignedToId = officer.id; complaint.status = 'Assigned'; complaint.deadline = req.body.deadline || complaint.deadline || ''; complaint.priorityOverride = req.body.priority || complaint.priorityOverride || ''; log(complaint, req.user, `Assigned to ${officer.name} in ${officer.department}`); save(); res.json(shaped(complaint, req.user)); });
app.post('/api/staff', (req, res) => { if (req.user.role !== 'admin') return fail(res, 'Only the admin can add staff', 403); const { name, email, password, role = 'maintenance' } = req.body; if (!['maintenance', 'staff'].includes(role)) return fail(res, 'Choose College Teaching Staff or Maintenance Staff'); if (!name || !email || String(password).length < 8) return fail(res, 'Enter name, email and a password of 8+ characters'); if (db.users.some(item => item.email === email)) return fail(res, 'That email is already registered'); db.users.push({ id: email, name, email, role, pass: hash(String(password)) }); save(); res.json({}); });

app.post('/api/complaints', async (req, res) => { const user = req.user; const { title, text, aiStatement, building, floor, room, issueDate, category, anonymous, photo, force } = req.body; if (!['student', 'maintenance'].includes(user.role)) return fail(res, 'Only students and maintenance staff can report', 403); if (!text?.trim() && !photo || !CAMPUS[building] || !room?.trim() || (photo && !isImage(photo))) return fail(res, 'Add a title, description, building, and room'); const ai = await classify(text, photo); const complaint = { title: String(title || (text || 'Photo complaint').slice(0, 80)).trim().slice(0, 120), text: (text || '').trim().slice(0, 500), problemStatement: String(aiStatement || '').trim().slice(0, 1000), issueDate: issueDate || new Date().toISOString().slice(0, 10), building, floor: String(floor || ''), room: room.trim().slice(0, 40), ...(category ? { ...ai, category, by: `${ai.by} + user correction` } : ai) }; const duplicate = db.list.find(item => item.status !== 'Resolved' && same(item, complaint) && (similar(item.text, complaint.text) > .15 || item.floor === complaint.floor)); if (duplicate && !force) return res.status(409).json({ error: 'Similar complaint found', duplicate: shaped(duplicate, user) }); Object.assign(complaint, { id: `CP-${++db.n}`, photo, anonymous: !!anonymous, owner: user.id, reporter: user.name, supporters: [user.id], status: 'Open', created: Date.now(), history: [] }); log(complaint, user, `Reported and assigned to ${complaint.department}`); db.list.push(complaint); save(); res.json(shaped(complaint, user)); });

app.post('/api/complaints/:id/complete', (req, res) => { const user = req.user; const complaint = db.list.find(item => item.id === req.params.id); if (!complaint) return fail(res, 'Complaint not found', 404); if (user.role !== 'maintenance') return fail(res, 'Only maintenance staff can complete repairs', 403); if (!['Assigned', 'In Progress', 'Reopened'].includes(complaint.status)) return fail(res, 'This complaint cannot be marked resolved at this stage', 400); complaint.status = 'Repair Completed'; complaint.assignedTo = user.name; complaint.assignedToId = user.id; complaint.resolvedAt = Date.now(); log(complaint, user, 'Repair marked completed; evidence is required for TrustFix'); save(); res.json(shaped(complaint, user)); });
app.post('/api/complaints/:id/proof', (req, res) => { const user = req.user; const complaint = db.list.find(item => item.id === req.params.id); if (!complaint) return fail(res, 'Complaint not found', 404); if (user.role !== 'maintenance') return fail(res, 'Only maintenance staff can upload repair evidence', 403); if (!['Assigned', 'In Progress', 'Repair Completed', 'Resolved', 'Reopened'].includes(complaint.status)) return fail(res, 'Repair evidence is not available at this stage', 400); if (!isImage(req.body.photo)) return fail(res, 'Upload a repair photo'); complaint.proof = req.body.photo; complaint.technician = user.name; complaint.proofAt = Date.now(); complaint.assignedTo = user.name; complaint.assignedToId = user.id; complaint.status = 'Verify'; complaint.verdict = 'Manual confirmation needed'; log(complaint, user, 'Repair evidence uploaded and sent to TrustFix'); save(); res.json(shaped(complaint, user)); });

app.post('/api/complaints/:id/:action', async (req, res) => { const user = req.user; const complaint = db.list.find(item => item.id === req.params.id); const action = req.params.action; if (!complaint) return fail(res, 'Complaint not found', 404); if (action === 'approve' && user.role === 'admin') { complaint.status = 'Open'; complaint.reviewedBy = user.name; log(complaint, user, 'Report approved by admin'); } else if (action === 'reject' && user.role === 'admin') { complaint.status = 'Rejected'; complaint.reviewedBy = user.name; log(complaint, user, 'Report rejected by admin'); } else if (action === 'assign' && user.role === 'admin') { complaint.department = req.body.department || complaint.department; complaint.deadline = req.body.deadline || ''; complaint.priorityOverride = req.body.priority || ''; if (req.body.officerId) { const officer = db.users.find(item => item.id === req.body.officerId && item.role === 'maintenance'); if (!officer) return fail(res, 'Maintenance officer not found'); complaint.assignedTo = officer.name; complaint.assignedToId = officer.id; } complaint.status = complaint.assignedToId ? 'Assigned' : complaint.status; log(complaint, user, `Assigned to ${complaint.department}${complaint.assignedTo ? ` and ${complaint.assignedTo}` : ''}`); } else if (action === 'escalate' && user.role === 'admin') { complaint.escalated = true; complaint.priorityOverride = 'Critical'; log(complaint, user, 'Complaint escalated by admin'); } else if (action === 'metoo' && user.role === 'student' && complaint.status !== 'Resolved') { if (!complaint.supporters.includes(user.id)) { complaint.supporters.push(user.id); log(complaint, user, 'Another student is affected'); } } else if (action === 'accept' && user.role === 'maintenance' && ['Open', 'Reopened', 'Assigned'].includes(complaint.status)) { complaint.status = 'Assigned'; complaint.assignedTo = user.name; complaint.assignedToId = user.id; log(complaint, user, 'Maintenance staff accepted the assignment'); } else if (action === 'start' && user.role === 'maintenance' && ['Open', 'Assigned', 'Reopened'].includes(complaint.status)) { complaint.status = 'In Progress'; complaint.assignedTo = user.name; complaint.assignedToId = user.id; log(complaint, user, 'Work started'); } else if (action === 'remark' && user.role === 'maintenance' && ['Assigned', 'In Progress', 'Reopened'].includes(complaint.status)) { if (!req.body.text?.trim()) return fail(res, 'Add a work remark'); complaint.remarks = [...(complaint.remarks || []), { at: Date.now(), by: user.name, text: req.body.text.trim().slice(0, 500) }]; log(complaint, user, `Work remark added: ${req.body.text.trim().slice(0, 120)}`); } else if ((action === 'materials' || action === 'assist') && user.role === 'maintenance' && complaint.status !== 'Resolved') { const text = req.body.text?.trim(); if (!text) return fail(res, 'Add request details'); complaint.requests = [...(complaint.requests || []), { type: action, at: Date.now(), by: user.name, text: text.slice(0, 300) }]; log(complaint, user, `${action === 'materials' ? 'Materials' : 'Assistance'} request added`); } else if (action === 'proof' && user.role === 'maintenance' && complaint.status === 'In Progress') { if (!isImage(req.body.photo)) return fail(res, 'Upload a repair photo'); complaint.proof = req.body.photo; complaint.technician = user.name; complaint.proofAt = Date.now(); complaint.status = 'Repair Completed'; complaint.verdict = 'Manual confirmation needed'; log(complaint, user, 'Repair evidence uploaded'); } else if (action === 'submit' && user.role === 'maintenance' && complaint.status === 'Repair Completed') { complaint.status = 'Verify'; log(complaint, user, 'Repair submitted for TrustFix verification'); } else if ((action === 'confirm' || action === 'reopen') && user.role === 'student' && complaint.status === 'Verify' && complaint.supporters.includes(user.id)) { complaint.status = action === 'confirm' ? 'Resolved' : 'Reopened'; if (action === 'confirm') complaint.resolvedAt = Date.now(); log(complaint, user, action === 'confirm' ? 'Student verified the repair' : 'Student says the problem remains'); } else return fail(res, 'That action is not available right now', 403); save(); res.json(shaped(complaint, user)); });

app.get('*', (req, res, next) => req.path.startsWith('/api/') ? next() : res.sendFile('index.html', { root: 'public' }));

initializePostgres().then(() => server.listen(process.env.PORT || 3000, () => console.log(`CamPulse on http://localhost:${process.env.PORT || 3000}`))).catch(error => { console.error('PostgreSQL initialization failed:', error.message); process.exit(1); });


