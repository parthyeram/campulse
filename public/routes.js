(() => {
  if (sessionStorage.token) document.body.style.visibility = 'hidden';
  const routes = {
    overview: '/dashboard', report: '/report', 'community problems': '/community', 'my complaints': '/my-complaints',
    'command centre': '/admin/command-centre', complaints: '/admin/complaints', 'track complaint': '/admin/track',
    'recurring issues': '/admin/recurring-issues', trustfix: '/admin/trustfix', 'ai matching': '/admin/ai-matching',
    dashboard: '/maintenance'
  };
  const go = path => { window.location.assign(path); };
  function wire() {
    document.querySelectorAll('nav button, nav a').forEach(button => {
      const label = button.textContent.trim().toLowerCase();
      const path = routes[label];
      if (!path || button.dataset.routeWired) return;
      button.dataset.routeWired = '1';
      button.addEventListener('click', event => {
        event.preventDefault();
        const action = label === 'report' ? window.showReport || window.showReportInsideApp :
          label === 'community problems' ? window.showCommunity : label === 'my complaints' ? window.showMine :
          label === 'track complaint' ? window.showAdminTrack : label === 'recurring issues' ? () => window.showRecurringIssues('all') :
          label === 'trustfix' ? () => window.adminFeatureScreen?.('trust') : label === 'ai matching' ? window.showMatching :
          label === 'complaints' ? window.showCommunity : label === 'command centre' || label === 'overview' || label === 'dashboard' ? window.showDashboard : null;
        go(path, action);
      }, true);
    });
  }
  function restore() {
    const path = location.pathname;
    if (!sessionStorage.token) return;
    const action = path === '/report' ? window.showReport || window.showReportInsideApp : path === '/community' ? window.showCommunity :
      path === '/my-complaints' ? window.showMine : path === '/admin/track' ? window.showAdminTrack :
      path === '/admin/recurring-issues' ? () => window.showRecurringIssues?.('all') : path === '/admin/trustfix' ? () => window.adminFeatureScreen?.('trust') :
      path === '/admin/ai-matching' ? window.showMatching : window.showDashboard;
    if (action) action();
  }
  window.addEventListener('load', () => { setTimeout(wire, 1200); setTimeout(restore, 1400); setTimeout(() => { wire(); restore(); document.body.style.visibility = 'visible'; }, 4500); });
  window.addEventListener('popstate', restore);
})();
