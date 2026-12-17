(function () {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  window.renderStudentDashboard = async function () {
    const user = JSON.parse(sessionStorage.user || '{}');
    if (user.role !== 'student') return;
    const response = await fetch('/api/data', { headers: { Authorization: sessionStorage.token || '' } });
    const data = await response.json();
    const complaints = data.list || [];
    const mine = complaints.filter(item => item.mine || item.createdBy === user.email || item.userId === user.id);
    const active = complaints.filter(item => !['Resolved', 'Rejected'].includes(item.status));
    const resolved = complaints.filter(item => item.status === 'Resolved');
    const categories = {};
    complaints.forEach(item => { const key = item.category || 'Other'; categories[key] = (categories[key] || 0) + 1; });
    const bars = Object.entries(categories).map(([name, count]) => `<div class="bar-row"><span>${esc(name)}</span><i><b style="width:${Math.min(100, count * 100 / Math.max(1, complaints.length))}%"></b></i><strong>${count}</strong></div>`).join('') || '<p class="muted">No reports yet.</p>';
    document.querySelector('main').innerHTML = `<section class="card student-hero"><div class="eyebrow">Campus dashboard</div><h1>Welcome back, ${esc(user.name || 'Student')}</h1><p class="muted">Follow campus complaints from report to verified repair.</p></section><section class="student-kpis"><div class="card"><span>Community complaints</span><strong>${complaints.length}</strong></div><div class="card"><span>My complaints</span><strong>${mine.length}</strong></div><div class="card"><span>Active complaints</span><strong>${active.length}</strong></div><div class="card"><span>Completed complaints</span><strong>${resolved.length}</strong></div></section><section class="student-chart-grid"><article class="card"><h2>Issue categories</h2>${bars}</article><article class="card"><h2>Complaint status</h2>${['Open','Assigned','In Progress','Verify','Resolved'].map(status => `<div class="status-row"><span>${status}</span><strong>${complaints.filter(item => item.status === status).length}</strong></div>`).join('')}</article></section><section class="notice"><b>AI insight</b><p>${active.length ? `${active.length} campus complaint${active.length === 1 ? '' : 's'} still need attention.` : 'No active complaint signals are currently recorded.'}</p></section>`;
  };
})();
