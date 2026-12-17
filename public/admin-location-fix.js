(function(){
  const text = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const location = x => [
    x.building || 'Campus',
    x.floor && `Floor ${x.floor}`,
    x.room && x.room !== 'General area' && (
      x.building === 'Laboratory' ? `Lab ${x.room}` :
      x.building === 'Library' ? `Room/Section ${x.room}` : `Room ${x.room}`
    )
  ].filter(Boolean).join(' · ');
  async function fix(){
    try {
      const response = await fetch('/api/data', {headers:{Authorization:sessionStorage.token||''}});
      const data = await response.json();
      document.querySelectorAll('.admin-review-card').forEach(card => {
        const id = card.querySelector('h3')?.textContent.split(' · ')[0]?.trim();
        const item = (data.list || []).find(x => x.id === id);
        const p = [...card.querySelectorAll('p')].find(node => node.textContent.includes('Location:'));
        if (item && p) p.innerHTML = `<b>Location:</b> ${text(location(item))}`;
      });
    } catch (_) {}
  }
  document.addEventListener('click', event => {
    const target = event.target.closest('nav button, nav a');
    if (target && target.textContent.trim().toLowerCase() === 'complaints') setTimeout(fix, 250);
  }, true);
  window.addEventListener('load', () => setTimeout(fix, 400));
})();
