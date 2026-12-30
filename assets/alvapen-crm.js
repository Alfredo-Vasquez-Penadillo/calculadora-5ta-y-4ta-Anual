(() => {
  const config = window.ALVA_CRM_CONFIG || {};
  const setupNotice = document.getElementById("setupNotice");
  const loginPanel = document.getElementById("loginPanel");
  const appPanel = document.getElementById("appPanel");
  const passwordResetPanel = document.getElementById("passwordResetPanel");
  const loginError = document.getElementById("loginError");
  const toast = document.getElementById("toast");
  const state = { db: null, user: null, members: [], clients: [], tasks: [] };
  let toastTimer;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 3000);
  }

  function setBusy(button, busy, busyText) {
    if (busy) {
      button.dataset.originalText = button.textContent;
      button.disabled = true;
      button.textContent = busyText;
    } else {
      button.disabled = false;
      button.textContent = button.dataset.originalText || button.textContent;
    }
  }

  function memberName(id) {
    const member = state.members.find(item => item.user_id === id);
    return member ? member.display_name : "Sin asignar";
  }

  function clientName(id) {
    const client = state.clients.find(item => item.id === id);
    return client ? client.legal_name : "Tarea interna";
  }

  function formatDate(value) {
    if (!value) return "Sin fecha";
    const date = new Date(`${value}T12:00:00`);
    return new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short" }).format(date).replace(".", "");
  }

  function addOption(select, value, label) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  }

  function setEmptyState(elementId, show) {
    document.getElementById(elementId).classList.toggle("hidden", !show);
  }

  function renderMembers() {
    for (const id of ["clientAssignee", "taskAssignee"]) {
      const select = document.getElementById(id);
      select.replaceChildren();
      addOption(select, "", "Sin asignar");
      state.members.forEach(member => addOption(select, member.user_id, member.display_name));
    }
  }

  function renderClients() {
    const query = document.getElementById("clientSearch").value.trim().toLocaleLowerCase("es-PE");
    const tbody = document.getElementById("clientRows");
    tbody.replaceChildren();
    const rows = state.clients.filter(client => `${client.legal_name} ${client.ruc}`.toLocaleLowerCase("es-PE").includes(query));
    setEmptyState("noClients", state.clients.length === 0);
    if (state.clients.length > 0 && rows.length === 0) {
      const empty = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 5;
      cell.className = "empty";
      cell.textContent = "No encontré clientes con esa búsqueda.";
      empty.append(cell);
      tbody.append(empty);
      return;
    }
    rows.forEach(client => {
      const row = document.createElement("tr");
      const nameCell = document.createElement("td");
      const name = document.createElement("div");
      name.className = "client-name";
      name.textContent = client.legal_name;
      nameCell.append(name);
      const ruc = document.createElement("td");
      ruc.textContent = client.ruc;
      const regime = document.createElement("td");
      regime.textContent = client.tax_regime || "Sin especificar";
      const assigned = document.createElement("td");
      assigned.textContent = memberName(client.assigned_to);
      const statusCell = document.createElement("td");
      const status = document.createElement("span");
      status.className = `pill ${client.status}`;
      status.textContent = client.status === "active" ? "Activo" : client.status === "paused" ? "Pausado" : "Cerrado";
      statusCell.append(status);
      row.append(nameCell, ruc, regime, assigned, statusCell);
      tbody.append(row);
    });
  }

  function renderTaskRows() {
    const container = document.getElementById("taskRows");
    container.replaceChildren();
    const tasks = state.tasks.filter(task => !["done", "cancelled"].includes(task.status));
    setEmptyState("noTasks", tasks.length === 0);
    tasks.slice(0, 8).forEach(task => {
      const row = document.createElement("div");
      row.className = "task";
      const check = document.createElement("button");
      check.type = "button";
      check.className = "task-check";
      check.title = "Marcar como terminada";
      check.setAttribute("aria-label", `Completar: ${task.title}`);
      check.textContent = "";
      check.addEventListener("click", () => updateTaskStatus(task.id, "done", check));
      const copy = document.createElement("div");
      const title = document.createElement("div");
      title.className = "task-title";
      title.textContent = task.title;
      const meta = document.createElement("div");
      meta.className = "task-meta";
      meta.textContent = `${clientName(task.client_id)} · ${formatDate(task.due_date)} · ${memberName(task.assigned_to)}`;
      copy.append(title, meta);
      const priority = document.createElement("span");
      priority.className = `priority ${task.priority}`;
      priority.textContent = task.priority === "high" ? "Alta" : task.priority === "low" ? "Baja" : "Normal";
      row.append(check, copy, priority);
      container.append(row);
    });
  }

  function renderDueRows() {
    const container = document.getElementById("dueRows");
    container.replaceChildren();
    const tasks = state.tasks
      .filter(task => task.due_date && !["done", "cancelled"].includes(task.status))
      .sort((a, b) => a.due_date.localeCompare(b.due_date))
      .slice(0, 5);
    setEmptyState("noDue", tasks.length === 0);
    tasks.forEach(task => {
      const row = document.createElement("div");
      row.className = "due";
      const copy = document.createElement("div");
      const title = document.createElement("b");
      title.textContent = task.title;
      const note = document.createElement("small");
      note.textContent = clientName(task.client_id);
      copy.append(title, note);
      const date = document.createElement("span");
      date.className = "due-date";
      date.textContent = formatDate(task.due_date);
      row.append(copy, date);
      container.append(row);
    });
  }

  function renderDashboard() {
    document.getElementById("activeCount").textContent = String(state.clients.filter(client => client.status === "active").length);
    const openTasks = state.tasks.filter(task => !["done", "cancelled"].includes(task.status));
    document.getElementById("openCount").textContent = String(openTasks.length);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(today);
    end.setDate(today.getDate() + 7);
    const week = openTasks.filter(task => {
      if (!task.due_date) return false;
      const due = new Date(`${task.due_date}T12:00:00`);
      return due >= today && due <= end;
    }).length;
    document.getElementById("weekCount").textContent = String(week);
    renderClients();
    renderTaskRows();
    renderDueRows();
    renderMembers();
    const clientSelect = document.getElementById("taskClient");
    clientSelect.replaceChildren();
    addOption(clientSelect, "", "Tarea interna / sin cliente");
    state.clients.filter(client => client.status === "active").forEach(client => addOption(clientSelect, client.id, client.legal_name));
  }

  async function loadData() {
    const [membersResult, clientsResult, tasksResult] = await Promise.all([
      state.db.from("studio_members").select("user_id,display_name,role,is_active").eq("is_active", true).order("display_name"),
      state.db.from("clients").select("id,legal_name,ruc,tax_regime,status,assigned_to,notes,created_at,updated_at").order("legal_name"),
      state.db.from("tasks").select("id,title,details,client_id,assigned_to,due_date,priority,status,created_at,updated_at").order("due_date", { ascending: true, nullsFirst: false })
    ]);
    const firstError = membersResult.error || clientsResult.error || tasksResult.error;
    if (firstError) throw firstError;
    state.members = membersResult.data || [];
    state.clients = clientsResult.data || [];
    state.tasks = tasksResult.data || [];
    renderDashboard();
  }

  async function showApp(session) {
    state.user = session.user;
    loginPanel.classList.add("hidden");
    passwordResetPanel.classList.add("hidden");
    appPanel.classList.remove("hidden");
    document.getElementById("signOut").classList.remove("hidden");
    document.getElementById("who").textContent = session.user.email || "Cuenta del estudio";
    document.getElementById("today").textContent = new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "2-digit", month: "long" }).format(new Date()).toLocaleUpperCase("es-PE");
    try {
      const membership = await state.db.from("studio_members").select("user_id").eq("user_id", session.user.id).eq("is_active", true).maybeSingle();
      if (membership.error) throw membership.error;
      if (!membership.data) {
        appPanel.classList.add("hidden");
        document.getElementById("signOut").classList.remove("hidden");
        const notice = document.getElementById("memberNotice");
        notice.textContent = "Tu cuenta todavía no forma parte del equipo ALVAPEN. Pídele al administrador que te agregue a studio_members y vuelve a iniciar sesión.";
        notice.classList.remove("hidden");
        return;
      }
      document.getElementById("memberNotice").classList.add("hidden");
      await loadData();
    } catch (error) {
      showToast(`No pude cargar el CRM: ${error.message || "revisa Supabase y las políticas RLS"}`);
    }
  }

  function showPasswordReset(session) {
    state.user = session.user;
    loginPanel.classList.add("hidden");
    appPanel.classList.add("hidden");
    passwordResetPanel.classList.remove("hidden");
    document.getElementById("signOut").classList.add("hidden");
  }

  async function updateTaskStatus(id, status, button) {
    button.disabled = true;
    const { error } = await state.db.from("tasks").update({ status }).eq("id", id);
    button.disabled = false;
    if (error) return showToast(`No se pudo actualizar la tarea: ${error.message}`);
    await loadData();
    showToast("Tarea marcada como terminada");
  }

  function openDialog(id) {
    document.getElementById(id).showModal();
  }

  function closeDialog(id) {
    document.getElementById(id).close();
  }

  function values(form) {
    return Object.fromEntries(new FormData(form).entries());
  }

  async function saveClient(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = values(form);
    payload.ruc = payload.ruc.trim();
    payload.legal_name = payload.legal_name.trim();
    payload.assigned_to = payload.assigned_to || null;
    payload.created_by = state.user.id;
    const button = form.querySelector("button[type=submit]");
    setBusy(button, true, "Guardando…");
    const { error } = await state.db.from("clients").insert(payload);
    setBusy(button, false);
    if (error) return showToast(error.code === "23505" ? "Ese RUC ya está registrado." : `No se pudo guardar: ${error.message}`);
    form.reset();
    closeDialog("clientDialog");
    await loadData();
    showToast("Cliente registrado");
  }

  async function saveTask(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const payload = values(form);
    payload.title = payload.title.trim();
    payload.client_id = payload.client_id || null;
    payload.assigned_to = payload.assigned_to || null;
    payload.due_date = payload.due_date || null;
    payload.created_by = state.user.id;
    const button = form.querySelector("button[type=submit]");
    setBusy(button, true, "Guardando…");
    const { error } = await state.db.from("tasks").insert(payload);
    setBusy(button, false);
    if (error) return showToast(`No se pudo guardar: ${error.message}`);
    form.reset();
    closeDialog("taskDialog");
    await loadData();
    showToast("Tarea registrada");
  }

  document.getElementById("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    loginError.textContent = "";
    const button = document.getElementById("loginButton");
    setBusy(button, true, "Ingresando…");
    const form = values(event.currentTarget);
    const { error } = await state.db.auth.signInWithPassword({ email: form.email, password: form.password });
    setBusy(button, false);
    if (error) loginError.textContent = "No pude iniciar sesión. Revisa el correo, la contraseña y la configuración del proyecto.";
  });

  document.getElementById("sendOtpButton").addEventListener("click", async () => {
    loginError.textContent = "";
    const emailInput = document.getElementById("email");
    const email = emailInput.value.trim();
    if (!email || !emailInput.checkValidity()) {
      loginError.textContent = "Escribe un correo válido para enviarte el código.";
      emailInput.focus();
      return;
    }
    const button = document.getElementById("sendOtpButton");
    setBusy(button, true, "Enviando…");
    const { error } = await state.db.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}${window.location.pathname}`
      }
    });
    setBusy(button, false);
    if (error) {
      const message = error.message || "";
      loginError.textContent = /rate limit|too many|security purposes|email rate/i.test(message)
        ? "Espera un minuto antes de volver a pedir un código."
        : `No pude enviar el código: ${message}`;
      return;
    }
    document.getElementById("otpForm").classList.remove("hidden");
    document.getElementById("otpCode").focus();
    showToast("Te envié un código de seis dígitos. Revisa tu correo.");
  });

  document.getElementById("otpForm").addEventListener("submit", async event => {
    event.preventDefault();
    loginError.textContent = "";
    const email = document.getElementById("email").value.trim();
    const token = document.getElementById("otpCode").value.trim();
    if (token.length !== 6 || [...token].some(char => char < "0" || char > "9")) {
      loginError.textContent = "Ingresa los seis dígitos del código.";
      return;
    }
    const button = document.getElementById("verifyOtpButton");
    setBusy(button, true, "Verificando…");
    const { error } = await state.db.auth.verifyOtp({ email, token, type: "email" });
    setBusy(button, false);
    if (error) loginError.textContent = "El código no es válido o ya venció. Solicita uno nuevo.";
  });


  document.getElementById("resetPasswordButton").addEventListener("click", async () => {
    loginError.textContent = "";
    const emailInput = document.getElementById("email");
    const email = emailInput.value.trim();
    if (!email || !emailInput.checkValidity()) {
      loginError.textContent = "Escribe un correo válido para recuperar el acceso.";
      emailInput.focus();
      return;
    }
    const button = document.getElementById("resetPasswordButton");
    setBusy(button, true, "Enviando…");
    const { error } = await state.db.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${window.location.pathname}`
    });
    setBusy(button, false);
    if (error) {
      const message = error.message || "";
      loginError.textContent = /rate limit|too many|security purposes|email rate/i.test(message)
        ? "Espera un minuto antes de volver a pedir un correo."
        : `No pude enviar el correo: ${message}`;
      return;
    }
    showToast("Te envié un enlace para crear tu contraseña. Revisa tu correo.");
  });

  document.getElementById("passwordResetForm").addEventListener("submit", async event => {
    event.preventDefault();
    const resetError = document.getElementById("passwordResetError");
    resetError.textContent = "";
    const password = document.getElementById("newPassword").value;
    const confirmation = document.getElementById("confirmPassword").value;
    if (password.length < 8) {
      resetError.textContent = "Usa una contraseña de al menos 8 caracteres.";
      return;
    }
    if (password !== confirmation) {
      resetError.textContent = "Las contraseñas no coinciden.";
      return;
    }
    const button = document.getElementById("savePasswordButton");
    setBusy(button, true, "Guardando…");
    const { data, error } = await state.db.auth.updateUser({ password });
    setBusy(button, false);
    if (error) {
      resetError.textContent = `No pude guardar la contraseña: ${error.message}`;
      return;
    }
    showToast("Contraseña guardada.");
    if (data.user) await showApp({ user: data.user });
  });

  document.getElementById("signOut").addEventListener("click", async () => {
    await state.db.auth.signOut();
    location.reload();
  });
  document.getElementById("clientSearch").addEventListener("input", renderClients);
  document.getElementById("newClient").addEventListener("click", () => openDialog("clientDialog"));
  document.getElementById("newTask").addEventListener("click", () => openDialog("taskDialog"));
  document.getElementById("inviteInfo").addEventListener("click", () => showToast("Las invitaciones se gestionan en Supabase Auth; consulta la guía de configuración."));
  document.getElementById("clientForm").addEventListener("submit", saveClient);
  document.getElementById("taskForm").addEventListener("submit", saveTask);
  document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => closeDialog(button.dataset.close)));

  if (!config.supabaseUrl || !config.publishableKey || !window.supabase) {
    setupNotice.classList.remove("hidden");
  } else {
    state.db = window.supabase.createClient(config.supabaseUrl, config.publishableKey);
    state.db.auth.getSession().then(({ data, error }) => {
      if (error || !data.session) loginPanel.classList.remove("hidden");
      else if (window.location.hash.includes("type=recovery")) showPasswordReset(data.session);
      else void showApp(data.session);
    });
    state.db.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) showPasswordReset(session);
      else if (session) void showApp(session);
      else {
        state.user = null;
        appPanel.classList.add("hidden");
        document.getElementById("signOut").classList.add("hidden");
        loginPanel.classList.remove("hidden");
      }
    });
  }
})();

