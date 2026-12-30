(() => {
  const dashboard = document.getElementById("workspaceDashboard");
  const toolView = document.getElementById("workspaceToolView");
  const currentLabel = document.getElementById("workspaceCurrentLabel");
  const toolTitle = document.getElementById("workspaceToolTitle");
  const toolDescription = document.getElementById("workspaceToolDescription");
  const toolTitle = document.getElementById('workspaceToolTitle');
  const toolDescription = document.getElementById('workspaceToolDescription');

  if (!dashboard || !toolView) return;

  const modules = {
    portal: { label: "Catálogo ALVAPEN", description: "Herramientas, servicios y novedades del estudio dentro de este espacio.", route: "showPortal" },
    rentas: { label: "Rentas de trabajo", description: "Calcula y proyecta rentas de cuarta y quinta categoría.", route: "showCalculator" },
    laboral: { label: "Gestión laboral", description: "Beneficios, planilla, boleta, contratos, liquidaciones y herramientas laborales.", route: "showTrabajoHub" },
    plan: { label: "Plan contable", description: "Consulta PCGE, planes contables, NIIF y material de práctica.", route: "showPlanContable" },
    detracciones: { label: "Detracciones", description: "Registra operaciones y prepara el archivo TXT masivo.", route: "showDetracciones" },
    plame: { label: "PDT PLAME", description: "Importa y valida planillas dentro del espacio ALVAPEN.", route: "showPlame" },
    sunat: { label: "SUNAT y previsional", description: "Consulta servicios oficiales y recursos previsionales.", route: "showSunat" }
  };
  function setActiveButton(button) {
    document.querySelectorAll("#appPanel .workspace-nav-button").forEach(item => item.removeAttribute("aria-current"));
    if (button && !button.classList.contains("workspace-nav-button")) {
      if (button.dataset.workspaceTool) button = document.querySelector(`#appPanel .workspace-nav-button[data-workspace-tool="${button.dataset.workspaceTool}"]`);
      else if (button.dataset.workspacePage) button = document.querySelector(`#appPanel .workspace-nav-button[data-workspace-page="${button.dataset.workspacePage}"]`);
    }
    if (button) button.setAttribute("aria-current", "page");
  }

  function showDashboard(label, targetId, button) {
    dashboard.classList.remove("hidden");
    toolView.classList.add("hidden");
    currentLabel.textContent = label;
    setActiveButton(button);
    const target = targetId ? document.getElementById(targetId) : dashboard;
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function showTool(key, button) {
    const item = modules[key];
    if (!item) return;
    dashboard.classList.add("hidden");
    toolView.classList.remove("hidden");
    currentLabel.textContent = item.label;
    toolTitle.textContent = item.label;
    toolDescription.textContent = item.description;
    setActiveButton(button);
    const route = window[item.route];
    if (typeof route === "function") route();
  }

  window.showWorkspaceHome = function() {
    const homeButton = document.querySelector('#appPanel [data-workspace-page="home"]');
    showDashboard("Resumen", null, homeButton);
  };

  document.querySelectorAll("#appPanel [data-workspace-page]").forEach(button => {
    button.addEventListener("click", () => {
      const page = button.dataset.workspacePage;
      if (page === "clients") showDashboard("Clientes", "clientsPanel", button);
      else if (page === "tasks") showDashboard("Tareas", "tasksPanel", button);
      else showDashboard("Resumen", null, button);
    });
  });

  document.querySelectorAll("#appPanel [data-workspace-tool]").forEach(button => {
    button.addEventListener("click", () => showTool(button.dataset.workspaceTool, button));
  });

  document.getElementById('workspaceHomeAction')?.addEventListener("click", () => {
    const homeButton = document.querySelector('#appPanel [data-workspace-page="home"]');
    showDashboard("Resumen", null, homeButton);
  });
})();