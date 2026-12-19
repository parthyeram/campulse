(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  window.renderAdminDashboard = async function () {
    if (JSON.parse(sessionStorage.user || '{}').role !== 'admin') return;
    const data = await fetch('/api/data', { headers: { Authorization: sessionStorage.token || '' } }).then(r => r.json());
    const items = data.list || [], active = items.filter(x => !['Resolved','Rejected'].includes(x.status)), resolved = items.filter(x => x.status === 'Resolved');
    const cats = {}; const deps = {};
    items.forEach(x => { cats[x.category || 'Other'] = (cats[x.category || 'Other'] || 0) + 1; const d = x.department || 'Unassigned'; deps[d] ||= { solved: 0, open: 0 }; x.status === 'Resolved' ? deps[d].solved++ : deps[d].open++; });
    const max = Math.max(...Object.values(cats), 1);
    document.querySelector('main').innerHTML = `<section class="admin-command"><div class="eyebrow">Admin intelligence</div><h1>Welcome back, Campus Admin</h1><p class="muted">Follow the campus complaint workflow from report to verified repair.</p><div class="admin-kpis"><div><span>Total reported</span><strong>${items.length}</strong></div><div><span>Unresolved</span><strong>${active.length}</strong></div><div><span>Resolved</span><strong>${resolved.length}</strong></div><div><span>High priority</span><strong>${items.filter(x => ['High','Critical'].includes(x.priority)).length}</strong></div></div></section><section class="card admin-command-overview"><div class="eyebrow">Admin intelligence</div><h2>Command centre overview</h2><p class="muted">Live complaint records</p><div class="admin-kpis compact"><div><span>Total complaints</span><strong>${items.length}</strong></div><div><span>Active complaints</span><strong>${active.length}</strong></div><div><span>Emerging issues</span><strong>${Object.keys(cats).length > 1 ? Object.values(cats).filter(v => v > 1).length : 0}</strong></div><div><span>Verified resolutions</span><strong>${resolved.length}</strong></div><div><span>Resolution rate</span><strong>${items.length ? Math.round(resolved.length * 100 / items.length) : 0}%</strong></div><div><span>Average resolution</span><strong>0.0 days</strong></div></div><div class="admin-signal-row"><span>Ghost trend signals <b>0</b></span><span>Repeat Offender signals <b>0</b></span><span>TrustFix cases <b>${items.filter(x => x.proof).length}</b></span></div></section><section class="card analytics-dashboard"><div class="eyebrow">Live complaint analytics</div><h2>Campus issue signals</h2><p class="muted">Based on current records</p><div class="dashboard-graphs"><div><h3>Issue categories</h3>${Object.entries(cats).map(([k,v]) => `<div class="bar-row"><span>${esc(k)}</span><i><b style="width:${v * 100 / max}%"></b></i><strong>${v}</strong></div>`).join('') || '<p class="muted">No reports yet.</p>'}</div><div><h3>Incident status</h3>${['Open','Assigned','In Progress','Verify','Resolved'].map(s => `<div class="status-row"><span>${s}</span><strong>${items.filter(x => x.status === s).length}</strong></div>`).join('')}</div></div></section><section class="card analytics-dashboard"><div class="eyebrow">Department overview</div><h2>Solved vs unresolved by department</h2>${Object.entries(deps).map(([d,v]) => `<div class="department-row"><b>${esc(d)}</b><span>Solved ${v.solved}</span><span>Unresolved ${v.open}</span></div>`).join('') || '<p class="muted">No department data yet.</p>'}</section><section class="notice"><b>AI insight</b><p>${active.length ? `Review ${active.length} unresolved complaint${active.length === 1 ? '' : 's'} and prioritise high-severity department work.` : 'No active complaint signals are currently recorded.'}</p></section>`;
  };
})();

// Keep PDF export on the active admin dashboard only.
(() => {
  const addPrintButton = () => {
    const dashboard = document.querySelector('.admin-command');
    if (!dashboard || dashboard.querySelector('.print-dashboard')) return;
    const button = document.createElement('button');
    button.className = 'print-dashboard';
    button.type = 'button';
    button.textContent = 'Print dashboard / Save PDF';
    button.onclick = () => window.print();
    dashboard.appendChild(button);
  };
  new MutationObserver(addPrintButton).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('load', addPrintButton);
})();
