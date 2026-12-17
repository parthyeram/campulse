(function(){
  window.renderStudentDashboard = function(){
    if (JSON.parse(sessionStorage.user || '{}').role !== 'student') return;
    if (typeof window.showDashboard === 'function') window.showDashboard();
  };
})();
