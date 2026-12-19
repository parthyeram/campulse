(() => {
  // Route navigation owns rendering. Legacy inline scripts must not keep
  // rebuilding a screen after the route has been selected.
  const routes = {
    overview: '/dashboard', report: '/report', 'community problems': '/community', 'my complaints': '/my-complaints', 'track complaint': '/track-complaint',
    'command centre': '/admin/command-centre', complaints: '/admin/complaints',
    'recurring issues': '/admin/recurring-issues', trustfix: '/admin/trustfix', 'ai matching': '/admin/ai-matching',
    dashboard: '/maintenance', department: '/maintenance/department'
  };
  const go = (path, action) => {
    window.history.pushState({}, '', path);
    if (typeof action === 'function') {
      Promise.resolve(action()).catch(error => {
        console.error('CamPulse route render failed:', error);
        const main = document.querySelector('main');
        if (main) main.innerHTML = '<section class="card"><h1>Unable to load this page</h1><p class="muted">Refresh once and try again.</p></section>';
      });
    } else restore();
  };
  function ensureStudentNav() {
    const user = JSON.parse(sessionStorage.user || '{}');
    const nav = document.querySelector('nav');
    if (user.role !== 'student' || !nav) return;
    if (nav.querySelector('button') && ![...nav.querySelectorAll('button')].some(button => button.textContent.trim() === 'Track complaint')) return;
    nav.innerHTML = '<b>CamPulse</b><button>Overview</button><button>Report</button><button>Community problems</button><button>My complaints</button><button>Sign out</button>';
    nav.lastElementChild.onclick = () => { sessionStorage.clear(); location.href = '/'; };
  }
  function wire() {
    document.querySelectorAll('nav button, nav a').forEach(button => {
      const label = button.textContent.trim().toLowerCase();
      const path = label === 'track complaint' ? (JSON.parse(sessionStorage.user || '{}').role === 'admin' ? '/admin/track' : '/track-complaint') : routes[label];
      if (!path || button.dataset.routeWired) return;
      button.dataset.routeWired = '1';
      button.addEventListener('click', event => {
        event.preventDefault();
        const action = label === 'report' ? window.showReportInsideApp || window.showReport :
          label === 'community problems' ? (window.renderCommunity || window.showCommunity) : label === 'my complaints' ? (window.renderStudentTracking || window.showMine) :
          label === 'track complaint' ? (JSON.parse(sessionStorage.user || '{}').role === 'admin' ? window.showAdminTrack : (window.renderStudentTracking || window.showMine)) : label === 'recurring issues' ? () => window.showRecurringIssues('all') :
          label === 'trustfix' ? () => window.adminFeatureScreen?.('trust') : label === 'ai matching' ? () => (window.renderAiMatching || window.showMatching)?.() :
          label === 'complaints' ? (window.complaints || window.showCommunity) : label === 'command centre' ? (window.renderAdminDashboard || window.showDashboard) : label === 'overview' ? (window.renderStudentDashboard || window.showDashboard) : label === 'dashboard' ? (window.renderMaintenanceStaffDashboard || window.showMaintenanceDashboard || window.showDashboard) : label === 'department' ? window.renderMaintenanceDepartment : null;
        go(path, action);
      }, true);
    });
  }
  function restore() {
    const path = location.pathname;
    if (!sessionStorage.token) return;
    const action = path === '/report' ? (window.showReportInsideApp || window.showReport) : path === '/community' ? (window.renderCommunity || window.showCommunity) :
      path === '/my-complaints' || path === '/track-complaint' ? (window.renderStudentTracking || window.showMine) : path === '/admin/complaints' ? (window.complaints || window.showCommunity) : path === '/admin/track' ? window.showAdminTrack :
      path === '/admin/recurring-issues' ? () => window.showRecurringIssues?.('all') : path === '/admin/trustfix' ? () => window.adminFeatureScreen?.('trust') :
      path === '/admin/ai-matching' ? () => (window.renderAiMatching || window.showMatching)?.() : path === '/maintenance/department' ? window.renderMaintenanceDepartment : path === '/maintenance' ? (window.renderMaintenanceStaffDashboard || window.showMaintenanceDashboard) : path === '/admin/command-centre' ? (window.renderAdminDashboard || window.showDashboard) : (window.renderStudentDashboard || window.showDashboard);
    if (action) action();
  }
  window.addEventListener('load', () => { ensureStudentNav(); wire(); restore(); });
  window.addEventListener('popstate', restore);
})();
