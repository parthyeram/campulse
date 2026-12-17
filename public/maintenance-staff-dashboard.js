(function () {
  window.renderMaintenanceStaffDashboard = function () {
    if (JSON.parse(sessionStorage.user || '{}').role !== 'maintenance') return;
    if (typeof window.renderMaintenanceDashboard === 'function') return window.renderMaintenanceDashboard();
  };
})();
