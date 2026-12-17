(function () {
  function update() {
    document.querySelectorAll('.community-stage-strip').forEach((strip) => {
      const card = strip.closest('.horizontal-complaint-card');
      const status = (card?.dataset.communityStatus || '').toLowerCase();
      const rejected = status === 'rejected';
      const resolved = status === 'solved' || status === 'resolved';
      const assigned = status === 'assigned';
      const stages = rejected
        ? ['Submitted', 'AI analyzed', 'Admin review', 'Rejected']
        : ['Submitted', 'AI analyzed', 'Admin review', 'Accepted', 'Matched', 'Assigned', 'In progress', 'Repair completed', 'TrustFix', 'Resolved'];
      let current = rejected ? 3 : resolved ? 9 : assigned ? 5 : status === 'in progress' ? 6 : 2;
      strip.innerHTML = stages.map((label, index) => {
        const done = index < current;
        return `<span class="${done ? 'done' : ''} ${index === current ? 'current' : ''}">${done ? '✓' : '○'} ${label}</span>`;
      }).join('');
    });
  }
  document.addEventListener('click', (event) => {
    if (event.target.closest('.complaint-view summary')) setTimeout(update, 20);
  });
})();
