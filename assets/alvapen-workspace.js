(() => {
  const dashboard = document.getElementById("workspaceDashboard");
  const toolView = document.getElementById("workspaceToolView");
  const currentLabel = document.getElementById("workspaceCurrentLabel");
  const toolTitle = document.getElementById("workspaceToolTitle");
  const toolDescription = document.getElementById("workspaceToolDescription");
  const openLink = document.getElementById("workspaceToolOpenLink");
  const indexFrame = document.getElementById("workspaceIndexFrame");
  const plameFrame = document.getElementById("workspacePlameFrame");
  const indexShell = document.getElementById("workspaceIndexShell");
  const plameShell = document.getElementById("workspacePlameShell");
  if (!dashboard || !toolView || !indexFrame || !plameFrame) return;

  const modules = {
    portal: {
      label: "Todo el portal",
      description: "Abre el catálogo completo de ALVAPEN con herramientas contables, tributarias, laborales y accesos oficiales.",
      frame: "index",
      route: "showPortal"
    },
    rentas: {
      label: "Rentas de trabajo",
      description: "Calcula y proyecta rentas de cuarta y quinta categoría con la herramienta actual de ALVAPEN.",
      frame: "index",
      route: "showCalculator"
    },
    laboral: {
      label: "Gestión laboral",
      description: "Trabaja con beneficios, planilla, boleta, contrato y liquidaciones laborales.",
      frame: "index",
      route: "showLaboral"
    },
    plan: {
      label: "Plan contable",
      description: "Consulta y practica con los planes contables empresarial, gubernamental y financiero, además de NIC y NIIF.",
      frame: "index",
      route: "showPlanContable"
    },
    detracciones: {
      label: "Detracciones",
      description: "Registra operaciones y prepara el archivo TXT de detracciones masivas para SUNAT.",
      frame: "index",
      route: "showDetracciones"
    },
    plame: {
      label: "PDT PLAME",
      description: "Importa y valida la plantilla de planillas desde el navegador.",
      frame: "plame",
      href: "./plame.html"
    },
    sunat: {
      label: "SUNAT y previsional",
      description: "Consulta accesos oficiales de SUNAT y recursos de consulta previsional.",
      frame: "index",
      route: "showSunat"
    }
  };

  let pendingIndexRoute = null;
  let indexIsLoaded = false;
  let plameIsLoaded = false;

  function setActiveButton(button) {
    document.querySelectorAll("#appPanel .workspace-nav-button").forEach(item => {
      item.removeAttribute("aria-current");
    });
    if (button && !button.classList.contains("workspace-nav-button")) {
      if (button.dataset.workspaceTool) {
        button = document.querySelector(`#appPanel .workspace-nav-button[data-workspace-tool="${button.dataset.workspaceTool}"]`);
      } else if (button.dataset.workspacePage) {
        button = document.querySelector(`#appPanel .workspace-nav-button[data-workspace-page="${button.dataset.workspacePage}"]`);
      }
    }
    if (button) button.setAttribute("aria-current", "page");
  }

  function showDashboard(label, targetId, button) {
    dashboard.classList.remove("hidden");
    toolView.classList.add("hidden");
    currentLabel.textContent = label;
    setActiveButton(button);
    if (targetId) {
      document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      dashboard.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function callIndexRoute(route) {
    if (!indexIsLoaded || !indexFrame.contentWindow) return false;
    try {
      const action = indexFrame.contentWindow[route];
      if (typeof action !== "function") return false;
      action.call(indexFrame.contentWindow);
      return true;
    } catch (error) {
      return false;
    }
  }

  function showTool(key, button) {
    const item = modules[key];
    if (!item) return;
    dashboard.classList.add("hidden");
    toolView.classList.remove("hidden");
    currentLabel.textContent = item.label;
    toolTitle.textContent = item.label;
    toolDescription.textContent = item.description;
    openLink.href = item.href || "./";
    setActiveButton(button);

    if (item.frame === "plame") {
      indexShell.classList.add("hidden");
      plameShell.classList.remove("hidden");
      if (!plameIsLoaded) {
        plameIsLoaded = true;
        plameFrame.src = item.href;
      }
      return;
    }

    plameShell.classList.add("hidden");
    indexShell.classList.remove("hidden");
    if (callIndexRoute(item.route)) return;
    pendingIndexRoute = item.route;
    if (!indexIsLoaded) {
      indexFrame.src = "./";
    }
  }

  indexFrame.addEventListener("load", () => {
    indexIsLoaded = true;
    if (!pendingIndexRoute) return;
    const route = pendingIndexRoute;
    pendingIndexRoute = null;
    if (!callIndexRoute(route)) {
      window.setTimeout(() => callIndexRoute(route), 80);
    }
  });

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

  document.getElementById("workspaceHomeAction")?.addEventListener("click", () => {
    const homeButton = document.querySelector('#appPanel [data-workspace-page="home"]');
    showDashboard("Resumen", null, homeButton);
  });
})();