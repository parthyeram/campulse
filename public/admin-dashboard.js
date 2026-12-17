(function(){
  window.renderAdminDashboard = function(){
    if (JSON.parse(sessionStorage.user || '{}').role !== 'admin') return;
    if (typeof window.showDashboard === 'function') window.showDashboard();
  };
})();
