(function () {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const api = path => fetch(path, { headers: { Authorization: sessionStorage.token || '' } }).then(r => r.json());
  const locationText = item => [item.building || 'Campus', item.floor && `Floor ${item.floor}`, item.room && item.room !== 'General area' && (item.building === 'Laboratory' ? `Lab ${item.room}` : `Room ${item.room}`)].filter(Boolean).join(' · ');
  window.reviewComplaint = async function (id, decision) {
    const reason = decision === 'reject' ? document.querySelector(`#reject-${CSS.escape(id)}`)?.value.trim() : '';
    if (decision === 'reject' && !reason) return alert('Add a rejection reason first');
    const response = await fetch(`/api/admin/complaints/${encodeURIComponent(id)}/review`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: sessionStorage.token || '' }, body: JSON.stringify({ decision, reason }) });
    const result = await response.json();
    if (result.error) return alert(result.error);
    await window.complaints();
  };
  window.complaints = async function () {
    if (JSON.parse(sessionStorage.user || '{}').role !== 'admin') return;
    const data = await api('/api/data');
    document.querySelector('main').innerHTML = `<section class="card admin-complaints-page"><div class="eyebrow">Complaint review</div><h1>Complaints</h1><p class="muted">Accept reports for AI matching or reject them with a reason.</p>${(data.list || []).map(item => `<article class="admin-review-card"><h3>${esc(item.id)} · ${esc(item.title || item.category || 'Campus complaint')}</h3><p><b>Problem statement:</b> ${esc(item.problemStatement || item.aiStatement || item.text || 'Not provided')}</p><p><b>Location:</b> ${esc(locationText(item))}</p><p><b>Status:</b> ${esc(item.status || 'Open')} · <b>Category:</b> ${esc(item.category || '')} · <b>Subcategory:</b> ${esc(item.subcategory || '')}</p><details class="admin-evidence"><summary>Evidence</summary>${item.photo ? `<img src="${esc(item.photo)}" alt="Complaint evidence">` : '<p class="muted">No photo evidence uploaded.</p>'}</details>${item.status === 'Rejected' ? `<p class="track-warning"><b>Rejection reason:</b> ${esc(item.rejectionReason || 'Not provided')}</p>` : !item.reviewedBy ? `<div class="admin-review-actions"><button class="primary" onclick="reviewComplaint('${esc(item.id)}','accept')">Accept and send to AI matching</button><label>Rejection reason<textarea id="reject-${esc(item.id)}" placeholder="Explain why this report cannot be accepted"></textarea></label><button class="secondary" onclick="reviewComplaint('${esc(item.id)}','reject')">Reject complaint</button></div>` : '<p class="muted">Accepted and available for AI matching.</p>'}</article>`).join('') || '<p class="muted">No complaints submitted yet.</p>'}</section>`;
  };
})();
