const LEVEL = ['Low', 'Medium', 'High', 'Critical'];
const CATEGORIES = ['Electrical', 'IT equipment', 'Plumbing', 'Sanitation', 'Furniture', 'Security', 'Infrastructure', 'Facility damage', 'Other'];
const SUBCATEGORIES = { Electrical: ['Lighting', 'Fan or switch', 'Socket', 'Power safety', 'Power outage', 'Generator', 'Wiring', 'Air conditioning'], 'IT equipment': ['Computer', 'Laptop', 'Desktop', 'Projector', 'Wi-Fi', 'Printer', 'Lab equipment', 'Smart board', 'CCTV', 'Network port'], Plumbing: ['Water leakage', 'Tap', 'Drainage', 'Washroom', 'Water supply', 'Flush', 'Pipeline', 'Water cooler'], Sanitation: ['Garbage', 'Cleanliness', 'Toilet', 'Waste disposal', 'Odour', 'Pest control', 'Sanitary supplies', 'Overflowing bin'], Furniture: ['Desk or bench', 'Chair', 'Door or window', 'Storage', 'Broken fixture', 'Laboratory table', 'Hostel furniture', 'Library shelf'], Security: ['Unsafe area', 'Access control', 'Theft', 'Harassment', 'Emergency exit', 'Fire safety', 'Lighting safety', 'Unauthorized access'], Infrastructure: ['Road or pathway', 'Stairs or lift', 'Roof or wall', 'Building damage', 'Accessibility', 'Floor damage', 'Ceiling damage', 'Parking area'], 'Facility damage': ['Furniture', 'Building damage', 'Accessibility', 'Ceiling or floor', 'Window or door', 'Signage', 'Boundary or gate'], Other: ['Other campus issue', 'Suggestion', 'Service request'] };

const parseJson = value => JSON.parse(String(value || '').replace(/^```json\s*/i, '').replace(/```$/i, '').trim());
const prompt = `Classify a campus complaint using both the description and image when available. Return only JSON with category, subcategory, severity, and priority. category must be one of ${CATEGORIES.join(', ')}. subcategory must be specific to the selected category. severity and priority must be one of ${LEVEL.join(', ')}.`;

async function request(url, body, headers, timeout = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: controller.signal });
    if (!response.ok) {
      if ([429, 503].includes(response.status)) throw new Error(`TEMPORARY_PROVIDER_ERROR_${response.status}`);
      throw new Error(`Provider returned ${response.status}`);
    }
    return response.json();
  } finally { clearTimeout(timer); }
}

async function gemini({ text, photo }) {
  const { GEMINI_API_KEY: key, GEMINI_MODEL: model } = process.env;
  if (!key || !model) throw new Error('Gemini is not configured');
  const parts = [{ text: `${prompt}\nDescription: ${text || 'No text provided.'}` }];
  if (photo) parts.push({ inline_data: { mime_type: photo.slice(5, photo.indexOf(';')), data: photo.split(',')[1] } });
  const result = await request(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { contents: [{ parts }], generationConfig: { responseMimeType: 'application/json' } }, { 'Content-Type': 'application/json', 'x-goog-api-key': key });
  return parseJson(result.candidates?.[0]?.content?.parts?.[0]?.text);
}

async function groq({ text, photo }) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('Groq is not configured');
  const content = [{ type: 'text', text: `${prompt}\nDescription: ${text || 'No text provided.'}` }];
  if (photo) content.push({ type: 'image_url', image_url: { url: photo } });
  const result = await request('https://api.groq.com/openai/v1/chat/completions', { model: process.env.GROQ_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct', messages: [{ role: 'user', content: photo ? content : content[0].text }], response_format: { type: 'json_object' } }, { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` });
  return parseJson(result.choices?.[0]?.message?.content);
}

async function huggingFace({ text = '', photo }) {
  const key = process.env.HUGGING_FACE_API_KEY;
  const model = process.env.HUGGING_FACE_MODEL;
  if (!key || !model || !photo) throw new Error('Hugging Face image analysis requires a configured key and image');
  const content = [{ type: 'text', text: `${prompt}\nDescription: ${text || 'Analyze the uploaded campus image.'}` }, { type: 'image_url', image_url: { url: photo } }];
  const response = await fetch('https://router.huggingface.co/v1/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, messages: [{ role: 'user', content }], max_tokens: 300 }) });
  if (!response.ok) throw new Error(`Hugging Face returned ${response.status}`);
  const result = await response.json();
  return parseJson(result.choices?.[0]?.message?.content);
}

function manual({ text = '' }) {
  const rules = [
    ['Electrical', /wire|spark|shock|socket|light|fan|switch|power/i, 2],
    ['IT equipment', /computer|projector|wifi|network|printer|monitor/i, 1],
    ['Plumbing', /water|leak|tap|pipe|drain|flush/i, 2],
    ['Sanitation', /garbage|dirty|toilet|washroom|smell|clean/i, 1],
    ['Furniture', /desk|bench|chair|table|door|window|shelf/i, 1],
    ['Security', /theft|unsafe|security|intruder|bully|harass|access control/i, 3],
    ['Infrastructure', /road|path|stair|lift|roof|wall|ceiling|building/i, 1]
  ];
  const match = rules.find(rule => rule[1].test(text));
  const sev = /fire|spark|shock|flood|collapse|gas|danger|unsafe/i.test(text) ? 3 : match?.[2] ?? 1;
  const category = match?.[0] || 'Other';
  const subcategory = category === 'Electrical' && /fan/i.test(text) ? 'Fan or switch' : category === 'Plumbing' && /leak|water/i.test(text) ? 'Water leakage' : category === 'IT equipment' && /projector/i.test(text) ? 'Projector' : category === 'Sanitation' && /garbage|waste/i.test(text) ? 'Garbage' : SUBCATEGORIES[category][0];
  return { category, subcategory, severity: LEVEL[sev], priority: LEVEL[sev], provider: 'Manual rules' };
}

export async function analyzeComplaint(input) {
  const providers = [
    ['Gemini', gemini],
    ['Groq', groq],
    ['Hugging Face', huggingFace]
  ];
  for (const [name, provider] of providers) {
    try {
      const result = await provider(input);
      if (CATEGORIES.includes(result.category) && LEVEL.includes(result.severity)) return { ...result, subcategory: SUBCATEGORIES[result.category]?.includes(result.subcategory) ? result.subcategory : SUBCATEGORIES[result.category][0], priority: LEVEL.includes(result.priority) ? result.priority : result.severity, provider: name };
    } catch {}
  }
  return manual(input);
}

export async function analyzeWithProvider(name, input) {
  const providers = { Gemini: gemini, Groq: groq, 'Hugging Face': huggingFace };
  const provider = providers[name];
  if (!provider) throw new Error('Unknown AI provider');
  const result = await provider(input);
  return { ...result, provider: name };
}

export async function simulateDelay({ complaint, days, ruleConsequences }) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!key || !model) return { provider: 'Rules', recommendations: [] };
  try {
    const result = await request(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      contents: [{ parts: [{ text: `You are a campus operations assistant. Return JSON with recommendations, suggestedAction, and caution. Do not make unsupported predictions. Treat these as investigation prompts, not facts. Complaint: ${JSON.stringify({ category: complaint.category, building: complaint.building, room: complaint.room, people: complaint.people, count: complaint.count, chain: complaint.chain })}. Delay: ${days} days. Rule-based consequences already identified: ${JSON.stringify(ruleConsequences)}.` }] }],
      generationConfig: { responseMimeType: 'application/json' }
    }, { 'Content-Type': 'application/json', 'x-goog-api-key': key });
    const parsed = parseJson(result.candidates?.[0]?.content?.parts?.[0]?.text);
    return { provider: 'Gemini + Rules', recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations.slice(0, 5) : [], suggestedAction: parsed.suggestedAction || '', caution: parsed.caution || '' };
  } catch {
    return { provider: 'Rules', recommendations: [] };
  }
}

