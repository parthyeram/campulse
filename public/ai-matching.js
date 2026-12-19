(function () {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  window.showMatching = async function () {
    const headers = { Authorization: sessionStorage.token || '' };
    const [data, team] = await Promise.all([fetch('/api/data', { headers }).then(r => r.json()), fetch('/api/admin/team', { headers }).then(r => r.json())]);
    const complaints = (data.list || []).filter(item => item.status !== 'Rejected');
    const staff = (team.maintenance || []).filter(item => item.name !== 'Demo Maintenance Officer');
    document.querySelector('main').innerHTML = `<section class="card matching-page"><div class="eyebrow">Admin operations</div><h1>AI maintenance matching</h1><p class="muted">Review an accepted complaint, find exact department matches, and assign an officer.</p>${complaints.map(item => { const matches = staff.filter(person => !person.department || person.department === item.department); return `<article class="matching-row"><div class="accepted-complaint-detail"><b>Accepted complaint</b><strong>${esc(item.title || item.category || 'Complaint')}</strong><span>${esc(item.aiStatement || item.problemStatement || item.text || 'Problem statement available for review.')}</span><span><b>Location:</b> ${esc(item.building || 'Campus')} · Floor ${esc(item.floor || '')} · ${esc(item.room || '')}</span><span><b>Status:</b> ${esc(item.status || 'Open')} · ${esc(item.department || 'Department pending')}</span></div><button class="exact-match-button" data-find="${esc(item.id)}">Find exact matches</button><div class="matched-officers" id="matches-${esc(item.id)}" hidden><select id="match-${esc(item.id)}"><option value="">Select officer</option>${matches.map(person => `<option value="${esc(person.id)}">${esc(person.name)} · ${esc(person.speciality || person.department || 'Maintenance officer')}</option>`).join('')}</select><button data-assign="${esc(item.id)}">Assign</button></div></article>`; }).join('') || '<p class="muted">No accepted complaints are waiting for maintenance matching.</p>'}</section>`;
    document.querySelectorAll('[data-find]').forEach(button => { button.onclick = () => { document.querySelector(`#matches-${button.dataset.find}`).hidden = false; }; });
    document.querySelectorAll('[data-assign]').forEach(button => { button.onclick = async () => { const officerId = document.querySelector(`#match-${button.dataset.assign}`).value; if (!officerId) return alert('Select an officer'); const result = await fetch(`/api/complaints/${button.dataset.assign}/assign`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ officerId }) }).then(response => response.json()); if (result.error) return alert(result.error); window.showMatching(); }; });
  };
  window.renderAiMatching = window.showMatching;
  window.addEventListener('load', () => setTimeout(() => {
    const button = [...document.querySelectorAll('nav button')].find(item => item.textContent.trim() === 'AI matching');
    if (button) button.onclick = () => { history.pushState({}, '', '/admin/ai-matching'); window.showMatching(); };
  }, 100));
})();
