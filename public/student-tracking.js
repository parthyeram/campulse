(function () {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const stages = ['Submitted', 'AI analyzed', 'Admin review', 'Accepted', 'Matched', 'Assigned', 'In progress', 'Repair completed', 'TrustFix', 'Resolved'];
  function stageIndex(item) {
    if (item.status === 'Rejected') return 2;
    if (item.status === 'Resolved') return 9;
    if (item.status === 'Verify') return 8;
    if (item.status === 'Repair Completed') return 7;
    if (item.status === 'In Progress') return 6;
    if (item.status === 'Assigned') return 5;
    if (item.reviewedBy) return item.status === 'Open' ? 3 : 2;
    return 1;
  }
  function timeFor(item, label, index) {
    const history = item.history || [];
    const found = history.find(event => String(event.text || '').toLowerCase().includes(label.toLowerCase()));
    return found?.at ? new Date(found.at).toLocaleString() : index <= stageIndex(item) && index === 0 ? new Date(item.created || Date.now()).toLocaleString() : 'Pending';
  }
  window.renderStudentTracking = async function () {
    const user = JSON.parse(sessionStorage.user || '{}');
    if (user.role !== 'student') return;
    const data = await fetch('/api/data', { headers: { Authorization: sessionStorage.token || '' } }).then(r => r.json());
    const items = (data.list || []).filter(item => item.mine);
    const notifications = (data.notifications || []).map(note => `<p><b>Admin update</b><br>${esc(note.message)}</p>`).join('');
    const notice = notifications ? `<div class="notice notification-panel"><b>Notifications</b>${notifications}</div>` : '';
    document.querySelector('main').innerHTML = `<section class="card"><div class="eyebrow">Track complaint</div><h1>My complaints</h1><p class="muted">Every stage updates from the live complaint history.</p>${notice}<div class="vertical-complaints">${items.map(item => { const current = stageIndex(item); const resolved = item.status === 'Resolved'; return `<article class="horizontal-complaint-card"><div><span class="ps-number">${esc(item.id)}</span><h3>${esc(item.title || item.category || 'Campus complaint')}</h3><p class="complaint-meta">${esc(item.status || 'Open')} · ${esc(item.category || '')} · ${esc(item.subcategory || '')}</p><div class="complaint-location"><b>Location</b><br>${esc([item.building || 'Campus', item.floor && `Floor ${item.floor}`, item.room && item.room !== 'General area' && item.room].filter(Boolean).join(' · '))}</div></div><div class="student-timeline">${stages.map((stage, index) => { const done = index < current || (resolved && index === current); const active = index === current && !resolved; return `<div class="timeline-stage ${done ? 'done' : ''} ${active ? 'current' : ''}"><b>${done ? '✓ ' : active ? '● ' : '○ '}${stage}</b><small>${index <= current ? timeFor(item, stage, index) : 'Pending'}</small></div>`; }).join('')}</div>${item.status === 'Rejected' ? `<p class="track-warning">Rejected: ${esc(item.rejectionReason || 'See the Admin notification.')}</p>` : ''}</article>`; }).join('') || '<p class="muted">You have not submitted a complaint yet.</p>'}</div></section>`;
  };
})();
