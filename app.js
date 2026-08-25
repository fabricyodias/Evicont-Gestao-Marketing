/* ====================================================
   EVICONT · Plataforma de Marketing — Application
   v0.2 · Persistência: window.storage / localStorage
   ==================================================== */

/* ===================== CONSTANTES ===================== */
const STATUS_LIST = ['Não iniciado', 'Em andamento', 'Pausado', 'Concluído'];
const PRIO_LIST   = ['Alta', 'Média', 'Baixa'];
const AREA_LIST   = ['Conteúdo', 'Design', 'Vídeo', 'Estratégia', 'Análise'];
const TIPO_POST   = ['Carrossel', 'Reels', 'Story', 'Vídeo', 'Feed'];
const PLAT_LIST   = ['Instagram', 'TikTok', 'YouTube', 'LinkedIn'];
const STATUS_POST = ['Planejado', 'Em produção', 'Aprovado', 'Publicado'];
const CAT_IDEIA   = ['Carrossel', 'Reels', 'Stories', 'Vídeo YouTube', 'Campanha', 'Newsletter'];
const QUADRO_LIST = [
  '35 anos em 35 histórias',
  'Contabilidade Raiz',
  'Sem Justa Causa',
  'Conta em 1 Minuto',
  'Societário',
  'Institucional',
  'Avulso'
];
const ETAPA_LIST  = ['Atração', 'Consideração', 'Conversão'];

const C = {
  orange: '#E8811A', orangeDark: '#C66D14', soft: '#FBE8D2',
  ink: '#1A1A1A', ink2: '#2D2D2D', muted: '#7A726A', line: '#E2DBD0',
  green: '#4A7C59', red: '#B8453A', blue: '#3A6E8F', gold: '#C99A3F'
};

/* ===================== ESTADO ===================== */
let state = {
  user: null,
  tasks: [],
  posts: [],
  ideas: [],
  calDate: new Date(),
  currentView: 'dashboard',
};
let charts = {};

/* ===================== STORAGE ===================== */
const Storage = {
  hasClaudeStorage() {
    return typeof window !== 'undefined' && window.storage && typeof window.storage.set === 'function';
  },
  async list(prefix) {
    if (this.hasClaudeStorage()) return await window.storage.list(prefix);
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) keys.push(k);
    }
    return { keys };
  },
  async get(key) {
    if (this.hasClaudeStorage()) {
      try { return await window.storage.get(key); } catch (e) { return null; }
    }
    const value = localStorage.getItem(key);
    return value !== null ? { value } : null;
  },
  async set(key, value) {
    if (this.hasClaudeStorage()) return await window.storage.set(key, value);
    localStorage.setItem(key, value);
    return { value };
  },
  async delete(key) {
    if (this.hasClaudeStorage()) return await window.storage.delete(key);
    localStorage.removeItem(key);
    return { deleted: true };
  }
};

const KEYS = { user: 'evicont:user', tasks: 'evicont:tasks', posts: 'evicont:posts', ideas: 'evicont:ideas', seeded: 'evicont:seeded' };

async function loadState() {
  const pairs = await Promise.all(
    ['user', 'tasks', 'posts', 'ideas'].map(async k => {
      try {
        const r = await Storage.get(KEYS[k]);
        return [k, r && r.value ? JSON.parse(r.value) : null];
      } catch (e) { return [k, null]; }
    })
  );
  pairs.forEach(([k, v]) => { if (v !== null && v !== undefined) state[k] = v; });
}
async function isSeeded() {
  try { const r = await Storage.get(KEYS.seeded); return !!(r && r.value); } catch (e) { return false; }
}
async function saveKey(key, value) {
  try { await Storage.set(KEYS[key] || ('evicont:' + key), JSON.stringify(value)); }
  catch (e) { console.warn('Falha ao salvar', key, e); toast('Não foi possível salvar. Verifique o espaço do navegador.', 'error'); }
}
async function saveAll() {
  await Promise.all([saveKey('tasks', state.tasks), saveKey('posts', state.posts), saveKey('ideas', state.ideas)]);
}

/* ===================== UTILS ===================== */
const uid = () => 't_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);

/* Converte Date -> 'YYYY-MM-DD' usando o fuso LOCAL.
   (toISOString() converteria para UTC e jogaria a data um dia para trás no Brasil.) */
const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseISO = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const isoToday = () => toISO(new Date());

const fmtDate = d => {
  if (!d) return '—';
  const dt = (d instanceof Date) ? d : parseISO(d);
  return dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
};
const diffDays = target => {
  if (!target) return null;
  const t = parseISO(target);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((t - today) / 86400000);
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const slug = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
const byCount = obj => Object.entries(obj).sort((a, b) => b[1] - a[1]);

function countBy(list, fn) {
  return list.reduce((acc, item) => {
    const k = fn(item) || 'Sem definição';
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});
}

/* ===================== TOAST (com desfazer) ===================== */
let toastTimer = null;
function toast(msg, type = 'success', undo = null) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  clearTimeout(toastTimer);
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  const icon = type === 'success'
    ? '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>'
    : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  t.innerHTML = icon + '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button" class="undo">Desfazer</button>' : '');
  document.body.appendChild(t);
  if (undo) {
    t.querySelector('.undo').addEventListener('click', async () => {
      clearTimeout(toastTimer);
      t.remove();
      await undo();
    });
  }
  toastTimer = setTimeout(() => t.remove(), undo ? 6000 : 2600);
}

/* ===================== MODAL GENÉRICO ===================== */
const F = {
  text: (name, label, value = '', { full = false, required = false, type = 'text', placeholder = '' } = {}) =>
    `<div class="form-field ${full ? 'full' : ''}"><label for="f_${name}">${esc(label)}</label>
     <input id="f_${name}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''}></div>`,
  select: (name, label, options, value = '', { full = false, blank = '' } = {}) =>
    `<div class="form-field ${full ? 'full' : ''}"><label for="f_${name}">${esc(label)}</label>
     <select id="f_${name}" name="${name}">${blank !== null ? `<option value="">${esc(blank || '—')}</option>` : ''}
     ${options.map(o => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`,
  area: (name, label, value = '', { rows = 3, placeholder = '' } = {}) =>
    `<div class="form-field full"><label for="f_${name}">${esc(label)}</label>
     <textarea id="f_${name}" name="${name}" rows="${rows}" placeholder="${esc(placeholder)}">${esc(value)}</textarea></div>`,
  sep: label => `<div class="form-sep full"><span>${esc(label)}</span></div>`
};

function openModal({ title, sub = '', body, submitLabel = 'Salvar', onSubmit, danger = null, wide = false }) {
  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  back.innerHTML = `
    <div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head">
        <div>
          <h3 class="serif">${esc(title)}</h3>
          ${sub ? `<div class="sub">${esc(sub)}</div>` : ''}
        </div>
        <button type="button" class="close" data-role="cancel" aria-label="Fechar">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <form novalidate="false">
        <div class="form-grid">${body}</div>
        <div class="modal-foot">
          ${danger ? `<button type="button" class="btn btn-danger-text" data-role="danger">${esc(danger.label)}</button><div class="foot-spacer"></div>` : ''}
          <button type="button" class="btn btn-soft" data-role="cancel">Cancelar</button>
          <button type="submit" class="btn btn-primary">${esc(submitLabel)}</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(back);
  document.body.classList.add('modal-open');

  const close = () => {
    back.remove();
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', onKey);
  };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);

  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  back.querySelectorAll('[data-role=cancel]').forEach(b => b.addEventListener('click', close));

  if (danger) {
    back.querySelector('[data-role=danger]').addEventListener('click', async () => {
      close();
      await danger.onClick();
    });
  }

  back.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const ok = await onSubmit(data);
    if (ok !== false) close();
  });

  const first = back.querySelector('input:not([type=hidden]), select, textarea');
  if (first) first.focus();
  return close;
}

/* ===================== LOGIN ===================== */
document.getElementById('loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const nome = document.getElementById('liNome').value.trim();
  const senha = document.getElementById('liSenha').value;
  if (nome.length < 2) return toast('Informe seu nome para continuar.', 'error');
  if (senha.length < 4) return toast('A senha precisa ter ao menos 4 caracteres.', 'error');
  state.user = { nome, role: 'Social Media', loggedAt: new Date().toISOString() };
  await saveKey('user', state.user);
  showApp();
  toast('Bem-vindo, ' + nome.split(' ')[0] + '.');
});

function showLogin() {
  document.getElementById('app').classList.add('hide');
  document.getElementById('login').classList.remove('hide');
  document.getElementById('loginForm').reset();
  document.getElementById('liNome').focus();
}

function showApp() {
  document.getElementById('login').classList.add('hide');
  document.getElementById('app').classList.remove('hide');
  const nome = state.user.nome;
  document.getElementById('userName').textContent = nome;
  document.getElementById('userAvatar').textContent = nome.charAt(0).toUpperCase();
  document.getElementById('dashName').textContent = nome.split(' ')[0];
  document.getElementById('dashGreeting').textContent = saudacao();
  document.getElementById('dashDate').textContent =
    new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  switchView('dashboard');
}

function saudacao() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

document.getElementById('logoutBtn').addEventListener('click', async () => {
  state.user = null;
  await saveKey('user', null);
  showLogin();
});

/* ===================== NAVEGAÇÃO ===================== */
document.querySelectorAll('aside nav button[data-view]').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});
document.querySelectorAll('[data-jump]').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.jump));
});

function switchView(view) {
  state.currentView = view;
  document.querySelectorAll('aside nav button[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  document.querySelectorAll('main > section').forEach(s => s.classList.toggle('hide', s.id !== 'view-' + view));
  if (view === 'dashboard')  renderDashboard();
  if (view === 'tarefas')    renderTasks();
  if (view === 'calendario') renderCalendar();
  if (view === 'ideias')     renderIdeas();
  if (view === 'relatorios') renderReports();
  window.scrollTo({ top: 0, behavior: 'instant' in document.body.style ? 'instant' : 'auto' });
}

/* ===================== DASHBOARD ===================== */
function renderDashboard() {
  const { tasks, posts } = state;
  const total = tasks.length;
  const done = tasks.filter(t => t.status === 'Concluído').length;
  const andamento = tasks.filter(t => t.status === 'Em andamento').length;
  const atrasadas = tasks.filter(t => t.status !== 'Concluído' && diffDays(t.prazo) !== null && diffDays(t.prazo) < 0).length;
  const taxa = total ? Math.round((done / total) * 100) : 0;

  const stats = [
    { label: 'Tarefas ativas', value: total - done, sub: `${done} concluídas no total`, accent: true },
    { label: 'Em andamento', value: andamento, trend: atrasadas > 0 ? `${atrasadas} em atraso` : 'Nenhum atraso', trendDown: atrasadas > 0 },
    { label: 'Postagens agendadas', value: posts.filter(p => p.status !== 'Publicado').length, sub: `${posts.filter(p => p.status === 'Publicado').length} publicadas` },
    { label: 'Taxa de conclusão', value: taxa, unit: '%', sub: 'Sobre tudo registrado' },
  ];

  document.getElementById('dashStats').innerHTML = stats.map(s => `
    <div class="stat-card ${s.accent ? 'accent' : ''}">
      ${!s.accent ? '<div class="stat-bar"></div>' : ''}
      <div class="stat-label">${s.label}</div>
      <div class="stat-value">${s.value}${s.unit ? `<sup>${s.unit}</sup>` : ''}</div>
      <div class="stat-trend ${s.trendDown ? 'down' : ''}">${s.trend || s.sub}</div>
    </div>`).join('');

  /* Próximos prazos — 7 dias + tudo que já está atrasado */
  const upcoming = tasks
    .filter(t => t.status !== 'Concluído' && t.prazo)
    .filter(t => diffDays(t.prazo) <= 7)
    .sort((a, b) => parseISO(a.prazo) - parseISO(b.prazo))
    .slice(0, 6);

  document.getElementById('dashUpcoming').innerHTML = upcoming.length ? upcoming.map(t => {
    const d = diffDays(t.prazo);
    const cls = d < 0 ? 'atrasado' : (d === 0 ? 'hoje' : 'ok');
    return `<div class="recent-item" data-task="${t.id}" role="button" tabindex="0">
      <div class="dot ${d < 0 || t.prioridade === 'Alta' ? 'red' : ''}"></div>
      <div><div class="title">${esc(t.titulo)}</div><div class="meta">${esc(t.area || '—')} · ${fmtDate(t.prazo)}</div></div>
      <div class="badge-dia ${cls}">${d < 0 ? `${Math.abs(d)}d atraso` : d === 0 ? 'Hoje' : `em ${d}d`}</div>
    </div>`;
  }).join('') : emptyInline('Nenhum prazo nos próximos 7 dias.');

  document.querySelectorAll('#dashUpcoming [data-task]').forEach(el => {
    el.addEventListener('click', () => openTaskModal(el.dataset.task));
    el.addEventListener('keydown', e => { if (e.key === 'Enter') openTaskModal(el.dataset.task); });
  });

  /* Postagens dos próximos 7 dias */
  const hoje = isoToday();
  const limite = toISO(new Date(Date.now() + 7 * 86400000));
  const weekPosts = posts
    .filter(p => p.data && p.data >= hoje && p.data <= limite)
    .sort((a, b) => a.data.localeCompare(b.data))
    .slice(0, 6);

  document.getElementById('dashPosts').innerHTML = weekPosts.length ? weekPosts.map(p => `
    <div class="recent-item" data-post="${p.id}" role="button" tabindex="0">
      <div class="dot ${p.status === 'Publicado' ? 'green' : p.status === 'Aprovado' ? 'blue' : 'gold'}"></div>
      <div><div class="title">${esc(p.titulo)}</div><div class="meta">${esc(p.plataforma || '—')} · ${esc(p.tipo || '—')}</div></div>
      <div class="badge-dia ok">${fmtDate(p.data)}</div>
    </div>`).join('') : emptyInline('Nada agendado para os próximos 7 dias.');

  document.querySelectorAll('#dashPosts [data-post]').forEach(el => {
    el.addEventListener('click', () => openPostModal(el.dataset.post));
    el.addEventListener('keydown', e => { if (e.key === 'Enter') openPostModal(el.dataset.post); });
  });
}

const emptyInline = msg => `<p style="padding:20px;color:var(--muted);font-size:13px">${esc(msg)}</p>`;
const emptyBlock = (titulo, msg, acao) => `<div class="empty"><h4>${esc(titulo)}</h4><p>${esc(msg)}</p>${acao || ''}</div>`;

document.getElementById('quickTaskBtn').addEventListener('click', () => openTaskModal());
document.getElementById('quickIdeiaBtn').addEventListener('click', () => openIdeaModal());

/* ===================== TAREFAS ===================== */
function filteredTasks() {
  const search = (document.getElementById('taskSearch').value || '').toLowerCase().trim();
  const fStatus = document.getElementById('taskStatusFilter').value;
  const fPrio = document.getElementById('taskPrioFilter').value;
  const fArea = document.getElementById('taskAreaFilter').value;
  const fQuadro = document.getElementById('taskQuadroFilter').value;

  return state.tasks.filter(t => {
    if (fStatus && t.status !== fStatus) return false;
    if (fPrio && t.prioridade !== fPrio) return false;
    if (fArea && t.area !== fArea) return false;
    if (fQuadro && t.quadro !== fQuadro) return false;
    if (search) {
      const blob = [t.titulo, t.area, t.responsavel, t.quadro, t.meta, t.motivo, t.stakeholders, t.observacoes]
        .filter(Boolean).join(' ').toLowerCase();
      if (!blob.includes(search)) return false;
    }
    return true;
  }).sort((a, b) => {
    if ((a.status === 'Concluído') !== (b.status === 'Concluído')) return a.status === 'Concluído' ? 1 : -1;
    const ad = a.prazo ? parseISO(a.prazo).getTime() : Infinity;
    const bd = b.prazo ? parseISO(b.prazo).getTime() : Infinity;
    return ad - bd;
  });
}

function renderTasks() {
  const list = filteredTasks();
  document.getElementById('taskCount').textContent = `${list.length} de ${state.tasks.length} tarefas`;

  if (!list.length) {
    document.getElementById('taskTableWrap').innerHTML = state.tasks.length
      ? emptyBlock('Nenhuma tarefa com esses filtros', 'Ajuste a busca ou limpe os filtros para ver tudo.', '<button class="btn btn-soft" id="clearTaskFilters" style="margin-top:16px">Limpar filtros</button>')
      : emptyBlock('Nenhuma tarefa registrada', 'Crie a primeira demanda para começar a acompanhar a operação.', '<button class="btn btn-primary" id="emptyNewTask" style="margin-top:16px">Nova tarefa</button>');
    const clear = document.getElementById('clearTaskFilters');
    if (clear) clear.addEventListener('click', () => {
      ['taskSearch', 'taskStatusFilter', 'taskPrioFilter', 'taskAreaFilter', 'taskQuadroFilter'].forEach(id => document.getElementById(id).value = '');
      renderTasks();
    });
    const nt = document.getElementById('emptyNewTask');
    if (nt) nt.addEventListener('click', () => openTaskModal());
    return;
  }

  const rows = list.map(t => {
    const d = diffDays(t.prazo);
    let dayHtml = '<span style="color:var(--muted)">—</span>';
    if (t.prazo) {
      const cls = t.status === 'Concluído' ? 'ok' : (d < 0 ? 'atrasado' : d === 0 ? 'hoje' : 'ok');
      const label = t.status === 'Concluído' ? 'Concluída' : (d < 0 ? `${Math.abs(d)}d atraso` : d === 0 ? 'Hoje' : `em ${d}d`);
      dayHtml = `<div class="cell-stack"><div style="font-size:12px">${fmtDate(t.prazo)}</div><div class="badge-dia ${cls}" style="font-size:11px">${label}</div></div>`;
    }
    const statusClass = 'badge-status-' + ({ 'Não iniciado': 'nao', 'Em andamento': 'andamento', 'Pausado': 'pausado', 'Concluído': 'concluido' }[t.status] || 'nao');
    const prioClass = 'badge-prio-' + ({ 'Alta': 'alta', 'Média': 'media', 'Baixa': 'baixa' }[t.prioridade] || 'media');

    return `<tr data-id="${t.id}">
      <td>
        <div class="task-title">${esc(t.titulo)}</div>
        ${t.quadro ? `<div class="task-sub">${esc(t.quadro)}</div>` : (t.meta ? `<div class="task-sub">${esc(t.meta)}</div>` : '')}
      </td>
      <td>${esc(t.area || '—')}</td>
      <td>${esc(t.responsavel || '—')}</td>
      <td><span class="badge ${statusClass}">${esc(t.status || 'Não iniciado')}</span></td>
      <td><span class="badge ${prioClass}">${esc(t.prioridade || 'Média')}</span></td>
      <td>${dayHtml}</td>
      <td><div class="row-actions">
        <button data-act="toggle">${t.status === 'Concluído' ? 'Reabrir' : 'Concluir'}</button>
        <button data-act="edit">Editar</button>
        <button data-act="delete">Excluir</button>
      </div></td>
    </tr>`;
  }).join('');

  document.getElementById('taskTableWrap').innerHTML = `<div class="table-wrap"><table class="tasks">
    <thead><tr><th>Tarefa</th><th>Área</th><th>Resp.</th><th>Status</th><th>Prio</th><th>Prazo</th><th></th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;

  document.querySelectorAll('table.tasks tbody tr').forEach(tr => {
    const id = tr.dataset.id;
    tr.querySelector('[data-act=edit]').addEventListener('click', () => openTaskModal(id));
    tr.querySelector('[data-act=toggle]').addEventListener('click', () => toggleTask(id));
    tr.querySelector('[data-act=delete]').addEventListener('click', () => deleteTask(id));
  });
}

async function toggleTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  if (t.status === 'Concluído') { t.status = 'Em andamento'; t.dataConclusao = null; }
  else { t.status = 'Concluído'; t.dataConclusao = isoToday(); }
  await saveKey('tasks', state.tasks);
  renderTasks();
  toast(t.status === 'Concluído' ? 'Tarefa concluída.' : 'Tarefa reaberta.');
}

async function deleteTask(id) {
  const idx = state.tasks.findIndex(x => x.id === id);
  if (idx < 0) return;
  const [removed] = state.tasks.splice(idx, 1);
  await saveKey('tasks', state.tasks);
  renderTasks();
  toast(`"${removed.titulo}" excluída.`, 'success', async () => {
    state.tasks.splice(idx, 0, removed);
    await saveKey('tasks', state.tasks);
    renderTasks();
    toast('Exclusão desfeita.');
  });
}

['taskSearch', 'taskStatusFilter', 'taskPrioFilter', 'taskAreaFilter', 'taskQuadroFilter'].forEach(id => {
  document.getElementById(id).addEventListener('input', renderTasks);
});
document.getElementById('newTaskBtn').addEventListener('click', () => openTaskModal());

function openTaskModal(id = null) {
  const t = id ? state.tasks.find(x => x.id === id) || {} : {};
  const isNew = !id;

  const body = [
    F.text('titulo', 'Tarefa *', t.titulo, { full: true, required: true, placeholder: 'O que precisa ser feito' }),
    F.select('area', 'Área', AREA_LIST, t.area, { blank: 'Sem área' }),
    F.text('responsavel', 'Responsável', t.responsavel || (state.user ? state.user.nome : '')),
    F.select('status', 'Status', STATUS_LIST, t.status || 'Não iniciado', { blank: null }),
    F.select('prioridade', 'Prioridade', PRIO_LIST, t.prioridade || 'Média', { blank: null }),
    F.text('prazo', 'Prazo', t.prazo, { type: 'date' }),
    F.select('quadro', 'Quadro', QUADRO_LIST, t.quadro, { blank: 'Sem quadro' }),
    F.sep('Modelo de impacto'),
    F.text('meta', 'Meta', t.meta, { full: true, placeholder: 'O resultado esperado — ex: 3 Reels publicados até sexta' }),
    F.area('motivo', 'Por que essa tarefa existe', t.motivo, { rows: 2, placeholder: 'O problema que ela resolve' }),
    F.area('contribuicao', 'Como contribui para o objetivo do mês', t.contribuicao, { rows: 2 }),
    F.text('stakeholders', 'Envolvidos', t.stakeholders, { full: true, placeholder: 'Quem participa ou precisa aprovar' }),
    F.area('observacoes', 'Observações', t.observacoes, { rows: 2 }),
    F.text('feedback', 'Link de referência', t.feedback, { full: true, placeholder: 'Notion, Drive, briefing...' })
  ].join('');

  openModal({
    title: isNew ? 'Nova tarefa' : 'Editar tarefa',
    sub: isNew ? 'Registre a demanda e o impacto esperado' : `Criada em ${fmtDate((t.criadoEm || '').slice(0, 10))}`,
    body,
    submitLabel: isNew ? 'Criar tarefa' : 'Salvar alterações',
    danger: isNew ? null : { label: 'Excluir tarefa', onClick: () => deleteTask(id) },
    onSubmit: async data => {
      if (!data.titulo.trim()) { toast('Dê um título para a tarefa.', 'error'); return false; }
      if (isNew) {
        state.tasks.unshift({ id: uid(), ...data, criadoEm: new Date().toISOString(), dataConclusao: data.status === 'Concluído' ? isoToday() : null });
      } else {
        const idx = state.tasks.findIndex(x => x.id === id);
        const prev = state.tasks[idx];
        const dataConclusao = data.status === 'Concluído' ? (prev.dataConclusao || isoToday()) : null;
        state.tasks[idx] = { ...prev, ...data, dataConclusao };
      }
      await saveKey('tasks', state.tasks);
      renderTasks(); renderDashboard();
      toast(isNew ? 'Tarefa criada.' : 'Tarefa atualizada.');
    }
  });
}

/* ===================== CALENDÁRIO ===================== */
document.getElementById('calPrev').addEventListener('click', () => shiftMonth(-1));
document.getElementById('calNext').addEventListener('click', () => shiftMonth(1));
document.getElementById('calToday').addEventListener('click', () => { state.calDate = new Date(); renderCalendar(); });
['calPlatFilter', 'calQuadroFilter'].forEach(id => document.getElementById(id).addEventListener('input', renderCalendar));
document.getElementById('newPostBtn').addEventListener('click', () => openPostModal());

/* Sempre reconstruir a data no dia 1 — setMonth() em dia 31 pula o mês. */
function shiftMonth(delta) {
  const d = state.calDate;
  state.calDate = new Date(d.getFullYear(), d.getMonth() + delta, 1);
  renderCalendar();
}

function visiblePosts() {
  const fPlat = document.getElementById('calPlatFilter').value;
  const fQuadro = document.getElementById('calQuadroFilter').value;
  return state.posts.filter(p => (!fPlat || p.plataforma === fPlat) && (!fQuadro || p.quadro === fQuadro));
}

function renderCalendar() {
  const d = state.calDate;
  const year = d.getFullYear(), month = d.getMonth();
  const mes = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  document.getElementById('calMonth').textContent = mes.charAt(0).toUpperCase() + mes.slice(1);

  const startDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysPrev = new Date(year, month, 0).getDate();
  const todayISO = isoToday();
  const posts = visiblePosts();

  const cells = [];
  for (let i = startDay - 1; i >= 0; i--) cells.push({ date: new Date(year, month - 1, daysPrev - i), other: true });
  for (let day = 1; day <= daysInMonth; day++) cells.push({ date: new Date(year, month, day), other: false });
  for (let i = 1; cells.length < 42; i++) cells.push({ date: new Date(year, month + 1, i), other: true });

  document.getElementById('calGrid').innerHTML = cells.map(c => {
    const iso = toISO(c.date);
    const events = posts.filter(p => p.data === iso);
    const shown = events.slice(0, 3);
    const rest = events.length - shown.length;
    return `<div class="cal-cell ${c.other ? 'other' : ''} ${iso === todayISO ? 'today' : ''}" data-date="${iso}">
      <div class="num">${c.date.getDate()}</div>
      <div class="events">
        ${shown.map(e => `<div class="ev tipo-${slug(e.tipo)} ${e.status === 'Publicado' ? 'publicado' : ''}" data-post="${e.id}" title="${esc(e.titulo)} · ${esc(e.plataforma || '')}">${esc(e.titulo)}</div>`).join('')}
        ${rest > 0 ? `<div class="ev more" data-day="${iso}">+${rest} no dia</div>` : ''}
      </div>
    </div>`;
  }).join('');

  document.querySelectorAll('.cal-cell').forEach(cell => {
    cell.addEventListener('click', e => {
      const ev = e.target.closest('.ev');
      if (ev && ev.dataset.post) return openPostModal(ev.dataset.post);
      if (ev && ev.dataset.day) return openDayModal(ev.dataset.day);
      openPostModal(null, cell.dataset.date);
    });
  });

  const mesCount = posts.filter(p => p.data && p.data.slice(0, 7) === `${year}-${String(month + 1).padStart(2, '0')}`).length;
  document.getElementById('calCount').textContent = `${mesCount} postagem${mesCount === 1 ? '' : 's'} no mês`;
}

function openDayModal(iso) {
  const list = visiblePosts().filter(p => p.data === iso);
  const body = `<div class="full">
    <div class="day-list">${list.map(p => `
      <div class="recent-item" data-post="${p.id}" role="button" tabindex="0">
        <div class="dot ${p.status === 'Publicado' ? 'green' : 'gold'}"></div>
        <div><div class="title">${esc(p.titulo)}</div><div class="meta">${esc(p.plataforma || '—')} · ${esc(p.tipo || '—')} · ${esc(p.status || '—')}</div></div>
      </div>`).join('')}
    </div></div>`;

  const close = openModal({
    title: fmtDate(iso),
    sub: `${list.length} postagem${list.length === 1 ? '' : 's'} nesse dia`,
    body,
    submitLabel: 'Agendar mais uma',
    onSubmit: async () => { openPostModal(null, iso); }
  });

  document.querySelectorAll('.day-list [data-post]').forEach(el => {
    el.addEventListener('click', () => { close(); openPostModal(el.dataset.post); });
  });
}

function openPostModal(id = null, dataPre = null) {
  const p = id ? state.posts.find(x => x.id === id) || {} : {};
  const isNew = !id;

  const body = [
    F.text('titulo', 'Título da postagem *', p.titulo, { full: true, required: true, placeholder: 'Ex: Reels — prazo do Simples Nacional' }),
    F.text('data', 'Data *', p.data || dataPre || isoToday(), { type: 'date', required: true }),
    F.select('plataforma', 'Plataforma', PLAT_LIST, p.plataforma || 'Instagram', { blank: null }),
    F.select('tipo', 'Formato', TIPO_POST, p.tipo || 'Reels', { blank: null }),
    F.select('status', 'Status', STATUS_POST, p.status || 'Planejado', { blank: null }),
    F.select('quadro', 'Quadro', QUADRO_LIST, p.quadro, { blank: 'Sem quadro' }),
    F.select('etapa', 'Etapa do funil', ETAPA_LIST, p.etapa, { blank: 'Não classificada' }),
    F.text('link', 'Link', p.link, { full: true, placeholder: 'Post publicado, roteiro ou arte' }),
    F.area('observacoes', 'Observações', p.observacoes, { rows: 2 })
  ].join('');

  openModal({
    title: isNew ? 'Agendar postagem' : 'Editar postagem',
    sub: 'A etapa do funil alimenta o relatório estratégico',
    body,
    submitLabel: isNew ? 'Agendar' : 'Salvar alterações',
    danger: isNew ? null : {
      label: 'Excluir postagem',
      onClick: async () => {
        const idx = state.posts.findIndex(x => x.id === id);
        const [removed] = state.posts.splice(idx, 1);
        await saveKey('posts', state.posts);
        renderCalendar(); renderDashboard();
        toast('Postagem excluída.', 'success', async () => {
          state.posts.splice(idx, 0, removed);
          await saveKey('posts', state.posts);
          renderCalendar(); renderDashboard();
          toast('Exclusão desfeita.');
        });
      }
    },
    onSubmit: async data => {
      if (!data.titulo.trim() || !data.data) { toast('Título e data são obrigatórios.', 'error'); return false; }
      if (isNew) state.posts.push({ id: uid(), ...data, criadoEm: new Date().toISOString() });
      else {
        const idx = state.posts.findIndex(x => x.id === id);
        state.posts[idx] = { ...state.posts[idx], ...data };
      }
      await saveKey('posts', state.posts);
      state.calDate = parseISO(data.data);
      renderCalendar(); renderDashboard();
      toast(isNew ? 'Postagem agendada.' : 'Postagem atualizada.');
    }
  });
}

/* ===================== IDEIAS ===================== */
['ideaSearch', 'ideaCatFilter', 'ideaQuadroFilter'].forEach(id => {
  document.getElementById(id).addEventListener('input', renderIdeas);
});
document.getElementById('newIdeaBtn').addEventListener('click', () => openIdeaModal());

function renderIdeas() {
  const search = (document.getElementById('ideaSearch').value || '').toLowerCase().trim();
  const fCat = document.getElementById('ideaCatFilter').value;
  const fQuadro = document.getElementById('ideaQuadroFilter').value;

  const list = state.ideas.filter(i => {
    if (fCat && i.categoria !== fCat) return false;
    if (fQuadro && i.quadro !== fQuadro) return false;
    if (search) {
      const blob = [i.titulo, i.descricao, i.categoria, i.quadro].filter(Boolean).join(' ').toLowerCase();
      if (!blob.includes(search)) return false;
    }
    return true;
  });

  document.getElementById('ideaCount').textContent = `${list.length} de ${state.ideas.length} ideias`;

  if (!list.length) {
    document.getElementById('ideasWrap').innerHTML = state.ideas.length
      ? emptyBlock('Nenhuma ideia com esses filtros', 'Ajuste a busca ou escolha outra categoria.')
      : emptyBlock('Banco de ideias vazio', 'Guarde aqui as pautas que aparecem no meio do dia — depois é só virar tarefa.');
    return;
  }

  document.getElementById('ideasWrap').innerHTML = `<div class="ideas-grid">${list.map(i => `
    <div class="idea-card" data-id="${i.id}">
      <span class="cat">${esc(i.categoria || 'GERAL')}</span>
      <h4>${esc(i.titulo)}</h4>
      <p>${esc(i.descricao || 'Sem descrição.')}</p>
      <div class="ifoot">
        <span class="meta-quadro">${esc(i.quadro || 'Sem quadro')}</span>
        <div class="iactions">
          <button data-act="task" title="Virar tarefa">Virar tarefa</button>
          <button data-act="edit" title="Editar">Editar</button>
          <button data-act="delete" title="Excluir">Excluir</button>
        </div>
      </div>
    </div>`).join('')}</div>`;

  document.querySelectorAll('.idea-card').forEach(card => {
    const id = card.dataset.id;
    card.querySelector('[data-act=task]').addEventListener('click', () => ideaToTask(id));
    card.querySelector('[data-act=edit]').addEventListener('click', () => openIdeaModal(id));
    card.querySelector('[data-act=delete]').addEventListener('click', () => deleteIdea(id));
  });
}

async function deleteIdea(id) {
  const idx = state.ideas.findIndex(x => x.id === id);
  if (idx < 0) return;
  const [removed] = state.ideas.splice(idx, 1);
  await saveKey('ideas', state.ideas);
  renderIdeas();
  toast('Ideia excluída.', 'success', async () => {
    state.ideas.splice(idx, 0, removed);
    await saveKey('ideas', state.ideas);
    renderIdeas();
    toast('Exclusão desfeita.');
  });
}

/* Ideia → tarefa: pré-preenche o modal de tarefa com o conteúdo da ideia */
function ideaToTask(id) {
  const i = state.ideas.find(x => x.id === id);
  if (!i) return;
  const areaSugerida = ['Reels', 'Stories', 'Vídeo YouTube'].includes(i.categoria) ? 'Vídeo'
    : ['Carrossel'].includes(i.categoria) ? 'Design' : 'Conteúdo';

  const body = [
    F.text('titulo', 'Tarefa *', i.titulo, { full: true, required: true }),
    F.select('area', 'Área', AREA_LIST, areaSugerida, { blank: 'Sem área' }),
    F.text('responsavel', 'Responsável', state.user ? state.user.nome : ''),
    F.select('prioridade', 'Prioridade', PRIO_LIST, 'Média', { blank: null }),
    F.text('prazo', 'Prazo', '', { type: 'date' }),
    F.select('quadro', 'Quadro', QUADRO_LIST, i.quadro, { blank: 'Sem quadro' }),
    F.area('observacoes', 'Descrição da ideia', i.descricao, { rows: 3 }),
    `<div class="form-field full"><label style="display:flex;align-items:center;gap:8px;text-transform:none;letter-spacing:0;font-size:13px">
      <input type="checkbox" name="arquivar" style="width:auto" checked> Remover do banco de ideias depois de virar tarefa</label></div>`
  ].join('');

  openModal({
    title: 'Virar tarefa',
    sub: 'A ideia entra na operação com prazo e responsável',
    body,
    submitLabel: 'Criar tarefa',
    onSubmit: async data => {
      const { arquivar, ...taskData } = data;
      state.tasks.unshift({
        id: uid(), ...taskData, status: 'Não iniciado',
        origem: 'ideia:' + i.id, criadoEm: new Date().toISOString(), dataConclusao: null
      });
      if (arquivar) state.ideas = state.ideas.filter(x => x.id !== id);
      await Promise.all([saveKey('tasks', state.tasks), saveKey('ideas', state.ideas)]);
      renderIdeas();
      toast('Ideia virou tarefa.');
    }
  });
}

function openIdeaModal(id = null) {
  const i = id ? state.ideas.find(x => x.id === id) || {} : {};
  const isNew = !id;

  const body = [
    F.text('titulo', 'Ideia *', i.titulo, { full: true, required: true, placeholder: 'Ex: Série sobre erros no MEI' }),
    F.select('categoria', 'Categoria', CAT_IDEIA, i.categoria, { blank: 'Sem categoria' }),
    F.select('quadro', 'Quadro', QUADRO_LIST, i.quadro, { blank: 'Sem quadro' }),
    F.area('descricao', 'Descrição', i.descricao, { rows: 4, placeholder: 'Ângulo, gancho, referência...' })
  ].join('');

  openModal({
    title: isNew ? 'Nova ideia' : 'Editar ideia',
    body,
    submitLabel: isNew ? 'Salvar ideia' : 'Salvar alterações',
    danger: isNew ? null : { label: 'Excluir ideia', onClick: () => deleteIdea(id) },
    onSubmit: async data => {
      if (!data.titulo.trim()) { toast('Dê um título para a ideia.', 'error'); return false; }
      if (isNew) state.ideas.unshift({ id: uid(), ...data, criadoEm: new Date().toISOString() });
      else {
        const idx = state.ideas.findIndex(x => x.id === id);
        state.ideas[idx] = { ...state.ideas[idx], ...data };
      }
      await saveKey('ideas', state.ideas);
      renderIdeas();
      toast(isNew ? 'Ideia salva.' : 'Ideia atualizada.');
    }
  });
}

/* ===================== RELATÓRIOS ===================== */
document.getElementById('reportPeriod').addEventListener('change', renderReports);

function periodStart() {
  const dias = parseInt(document.getElementById('reportPeriod').value, 10);
  if (!dias) return null;
  return toISO(new Date(Date.now() - dias * 86400000));
}

function reportData() {
  const start = periodStart();
  const tasks = start
    ? state.tasks.filter(t => (t.dataConclusao || (t.criadoEm || '').slice(0, 10) || '9999') >= start)
    : state.tasks;
  const posts = start ? state.posts.filter(p => p.data && p.data >= start) : state.posts;
  return { tasks, posts, start };
}

function renderReports() {
  const { tasks, posts } = reportData();

  const done = tasks.filter(t => t.status === 'Concluído');
  const atrasadas = tasks.filter(t => t.status !== 'Concluído' && diffDays(t.prazo) !== null && diffDays(t.prazo) < 0);
  const noPrazo = done.filter(t => t.prazo && t.dataConclusao && t.dataConclusao <= t.prazo).length;
  const pontualidade = done.length ? Math.round((noPrazo / done.length) * 100) : 0;
  const publicadas = posts.filter(p => p.status === 'Publicado').length;

  document.getElementById('insightStrip').innerHTML = `
    <div class="ig"><div class="label">Tarefas concluídas</div><div class="value">${done.length}<span class="unit">de ${tasks.length}</span></div></div>
    <div class="ig"><div class="label">Entregues no prazo</div><div class="value">${pontualidade}<span class="unit">%</span></div></div>
    <div class="ig"><div class="label">Postagens publicadas</div><div class="value">${publicadas}<span class="unit">de ${posts.length}</span></div></div>
    <div class="ig"><div class="label">Em atraso agora</div><div class="value">${atrasadas.length}<span class="unit">tarefas</span></div></div>`;

  renderFunnel(posts);
  renderStrategy(tasks, posts, { pontualidade, atrasadas });
  renderCharts(tasks, posts);
}

/* Funil = mix editorial das POSTAGENS por etapa da jornada.
   (Antes era contagem de tarefas por área, o que não é funil.) */
function renderFunnel(posts) {
  const total = posts.length;
  const conta = etapa => posts.filter(p => p.etapa === etapa).length;
  const semEtapa = posts.filter(p => !p.etapa).length;
  const stages = [
    { key: 'topo', etapa: 'Atração', label: 'ATRAÇÃO', desc: 'Alcance: quem ainda não conhece a EVICONT' },
    { key: 'meio', etapa: 'Consideração', label: 'CONSIDERAÇÃO', desc: 'Autoridade: quem já acompanha e compara' },
    { key: 'fundo', etapa: 'Conversão', label: 'CONVERSÃO', desc: 'Chamada para ação: contato, proposta, migração' }
  ].map(s => {
    const val = conta(s.etapa);
    return { ...s, val, share: total ? Math.round((val / total) * 100) : 0 };
  });

  document.getElementById('funnelWrap').innerHTML = `
    <div class="funnel-wrap">
      <div class="funnel-container">
        ${stages.map(s => `
          <div class="funnel-stage ${s.key}">
            <div class="funnel-info"><div class="label">${s.label}</div><div class="val">${s.val}</div></div>
            <span data-val="${s.val}">${s.label}</span>
            <div class="funnel-detail">${esc(s.desc)}</div>
            <div class="conversion-rate">${s.share}% do mix</div>
          </div>`).join('')}
      </div>
    </div>
    ${semEtapa ? `<div class="funnel-note">${semEtapa} postagem${semEtapa === 1 ? '' : 's'} sem etapa definida. Abra a postagem no calendário e classifique para o funil ficar completo.</div>` : ''}`;
}

function renderStrategy(tasks, posts, { pontualidade, atrasadas }) {
  const linhas = [];
  const total = posts.length;
  const share = etapa => total ? Math.round((posts.filter(p => p.etapa === etapa).length / total) * 100) : 0;
  const semEtapa = posts.filter(p => !p.etapa).length;

  if (!total) {
    linhas.push('Ainda não há postagens no período selecionado. Amplie o período ou agende conteúdo no calendário.');
  } else if (semEtapa / total > 0.5) {
    linhas.push('Mais da metade das postagens está sem etapa de funil. Enquanto isso não for classificado, o relativo aos objetivos de negócio fica no escuro.');
  } else {
    const conv = share('Conversão'), atr = share('Atração');
    if (conv < 15) linhas.push(`Só ${conv}% do conteúdo é de conversão. Vale abrir espaço para pelo menos uma chamada direta por semana — quem acompanha há meses precisa de um convite para virar cliente.`);
    else if (conv > 40) linhas.push(`${conv}% do conteúdo é de conversão. Peso alto de venda tende a derrubar alcance; equilibre com material de atração.`);
    if (atr < 30) linhas.push(`A base do funil está estreita: ${atr}% de atração. Sem entrada de público novo, o restante do conteúdo circula sempre entre os mesmos seguidores.`);
  }

  const porQuadro = countBy(posts.filter(p => p.quadro), p => p.quadro);
  const ranking = byCount(porQuadro);
  if (ranking.length > 1) {
    const [maior] = ranking[0], [menor] = ranking[ranking.length - 1];
    linhas.push(`Quadro mais produzido no período: <strong>${esc(maior)}</strong>. O que menos aparece é <strong>${esc(menor)}</strong> — se ele ainda faz parte da estratégia, precisa de ritmo.`);
  }

  if (atrasadas.length) linhas.push(`Há <strong>${atrasadas.length} tarefa(s) em atraso</strong>. Antes de abrir demanda nova, vale repriorizar o que já está parado.`);
  if (pontualidade && pontualidade < 70) linhas.push(`Pontualidade de ${pontualidade}%. Prazos que estouram com frequência costumam ser sinal de prazo otimista, não de time lento — considere estimar com folga.`);
  if (state.ideas.length > 20) linhas.push(`O banco tem ${state.ideas.length} ideias paradas. Escolha três para virar tarefa esta semana.`);

  document.getElementById('strategyAdvice').innerHTML = linhas.length
    ? linhas.map(l => `<p style="margin-bottom:12px">${l}</p>`).join('')
    : '<p>Operação equilibrada no período: prazos em dia e mix de funil consistente.</p>';
}

/* ===================== GRÁFICOS ===================== */
function destroyCharts() {
  Object.values(charts).forEach(c => { try { c.destroy(); } catch (e) {} });
  charts = {};
}

function renderCharts(tasks, posts) {
  if (typeof Chart === 'undefined') {
    document.querySelectorAll('.canvas-wrap').forEach(w => w.innerHTML = '<p style="color:var(--muted);font-size:13px">Gráficos indisponíveis: a biblioteca Chart.js não carregou.</p>');
    return;
  }
  destroyCharts();
  Chart.defaults.font.family = "'DM Sans', system-ui, sans-serif";
  Chart.defaults.color = C.muted;

  const donutOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, padding: 14, font: { size: 11 } } } },
    cutout: '62%'
  };
  const barOpts = (horizontal = false) => ({
    responsive: true, maintainAspectRatio: false,
    indexAxis: horizontal ? 'y' : 'x',
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: horizontal, color: C.line }, border: { display: false }, ticks: { precision: 0 } },
      y: { grid: { display: !horizontal, color: C.line }, border: { display: false }, ticks: { precision: 0 } }
    }
  });

  /* Status das tarefas */
  const statusCount = STATUS_LIST.map(s => tasks.filter(t => (t.status || 'Não iniciado') === s).length);
  charts.status = new Chart(document.getElementById('chartStatus'), {
    type: 'doughnut',
    data: {
      labels: STATUS_LIST,
      datasets: [{ data: statusCount, backgroundColor: [C.line, C.orange, C.gold, C.green], borderColor: '#FAF8F5', borderWidth: 3 }]
    },
    options: donutOpts
  });

  /* Produção mensal — últimos 12 meses */
  const meses = [];
  const base = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    meses.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: d.toLocaleDateString('pt-BR', { month: 'short' }) });
  }
  const concluidasMes = meses.map(m => tasks.filter(t => t.dataConclusao && t.dataConclusao.slice(0, 7) === m.key).length);
  const postadasMes = meses.map(m => posts.filter(p => p.data && p.data.slice(0, 7) === m.key).length);
  charts.monthly = new Chart(document.getElementById('chartMonthly'), {
    type: 'bar',
    data: {
      labels: meses.map(m => m.label),
      datasets: [
        { label: 'Tarefas concluídas', data: concluidasMes, backgroundColor: C.orange, borderRadius: 4 },
        { label: 'Postagens', data: postadasMes, backgroundColor: C.ink2, borderRadius: 4 }
      ]
    },
    options: {
      ...barOpts(), plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 10, boxHeight: 10, font: { size: 11 } } } }
    }
  });

  /* Produção por área */
  const areas = byCount(countBy(tasks, t => t.area));
  charts.area = new Chart(document.getElementById('chartArea'), {
    type: 'bar',
    data: { labels: areas.map(a => a[0]), datasets: [{ data: areas.map(a => a[1]), backgroundColor: C.orange, borderRadius: 4 }] },
    options: barOpts(true)
  });

  /* Postagens por tipo */
  const tipos = byCount(countBy(posts, p => p.tipo));
  charts.postType = new Chart(document.getElementById('chartPostType'), {
    type: 'doughnut',
    data: {
      labels: tipos.map(t => t[0]),
      datasets: [{ data: tipos.map(t => t[1]), backgroundColor: [C.orange, C.ink2, C.green, C.blue, C.gold, C.red], borderColor: '#FAF8F5', borderWidth: 3 }]
    },
    options: donutOpts
  });

  /* Ritmo por quadro */
  const quadros = byCount(countBy(posts, p => p.quadro));
  charts.quadro = new Chart(document.getElementById('chartQuadro'), {
    type: 'bar',
    data: { labels: quadros.map(q => q[0]), datasets: [{ data: quadros.map(q => q[1]), backgroundColor: C.orangeDark, borderRadius: 4 }] },
    options: barOpts(true)
  });

  /* Entregas por responsável */
  const resp = byCount(countBy(tasks.filter(t => t.status === 'Concluído'), t => t.responsavel));
  charts.resp = new Chart(document.getElementById('chartResp'), {
    type: 'bar',
    data: { labels: resp.map(r => r[0]), datasets: [{ data: resp.map(r => r[1]), backgroundColor: C.ink2, borderRadius: 4 }] },
    options: barOpts(true)
  });
}

/* ===================== EXPORTAÇÃO XLSX ===================== */
function exportXLSX(sheets, filename) {
  if (typeof XLSX === 'undefined') return toast('A biblioteca de exportação não carregou. Verifique a conexão.', 'error');
  try {
    const wb = XLSX.utils.book_new();
    sheets.forEach(s => {
      const ws = XLSX.utils.json_to_sheet(s.rows.length ? s.rows : [{ Aviso: 'Sem dados no período' }]);
      XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
    });
    XLSX.writeFile(wb, filename);
    toast('Arquivo gerado.');
  } catch (e) {
    console.error(e);
    toast('Não foi possível gerar o arquivo.', 'error');
  }
}

const stamp = () => isoToday().replace(/-/g, '');

document.getElementById('exportTasksBtn').addEventListener('click', () => {
  const rows = filteredTasks().map(t => ({
    Tarefa: t.titulo, Área: t.area || '', Quadro: t.quadro || '', Responsável: t.responsavel || '',
    Status: t.status || '', Prioridade: t.prioridade || '', Prazo: t.prazo || '',
    'Concluída em': t.dataConclusao || '', Meta: t.meta || '', Motivo: t.motivo || '',
    Contribuição: t.contribuicao || '', Envolvidos: t.stakeholders || '', Observações: t.observacoes || '', Link: t.feedback || ''
  }));
  exportXLSX([{ name: 'Tarefas', rows }], `evicont-tarefas-${stamp()}.xlsx`);
});

document.getElementById('exportPostsBtn').addEventListener('click', () => {
  const rows = visiblePosts()
    .slice().sort((a, b) => (a.data || '').localeCompare(b.data || ''))
    .map(p => ({
      Data: p.data || '', Título: p.titulo, Plataforma: p.plataforma || '', Formato: p.tipo || '',
      Status: p.status || '', Quadro: p.quadro || '', 'Etapa do funil': p.etapa || '', Link: p.link || '', Observações: p.observacoes || ''
    }));
  exportXLSX([{ name: 'Calendário', rows }], `evicont-calendario-${stamp()}.xlsx`);
});

document.getElementById('exportReportBtn').addEventListener('click', () => {
  const { tasks, posts } = reportData();
  const periodoLabel = document.getElementById('reportPeriod').selectedOptions[0].textContent;
  const done = tasks.filter(t => t.status === 'Concluído');
  const noPrazo = done.filter(t => t.prazo && t.dataConclusao && t.dataConclusao <= t.prazo).length;

  const resumo = [
    { Indicador: 'Período', Valor: periodoLabel },
    { Indicador: 'Tarefas no período', Valor: tasks.length },
    { Indicador: 'Tarefas concluídas', Valor: done.length },
    { Indicador: 'Entregues no prazo (%)', Valor: done.length ? Math.round((noPrazo / done.length) * 100) : 0 },
    { Indicador: 'Postagens no período', Valor: posts.length },
    { Indicador: 'Postagens publicadas', Valor: posts.filter(p => p.status === 'Publicado').length },
  ];
  const porArea = byCount(countBy(tasks, t => t.area)).map(([k, v]) => ({ Área: k, Tarefas: v }));
  const porQuadro = byCount(countBy(posts, p => p.quadro)).map(([k, v]) => ({ Quadro: k, Postagens: v }));
  const porEtapa = ETAPA_LIST.concat(['Sem definição']).map(e => ({
    Etapa: e,
    Postagens: e === 'Sem definição' ? posts.filter(p => !p.etapa).length : posts.filter(p => p.etapa === e).length
  }));
  const porResp = byCount(countBy(done, t => t.responsavel)).map(([k, v]) => ({ Responsável: k, Concluídas: v }));

  exportXLSX([
    { name: 'Resumo', rows: resumo },
    { name: 'Por área', rows: porArea },
    { name: 'Por quadro', rows: porQuadro },
    { name: 'Funil', rows: porEtapa },
    { name: 'Por responsável', rows: porResp }
  ], `evicont-relatorio-${stamp()}.xlsx`);
});

/* ===================== POPULAR FILTROS DINÂMICOS ===================== */
function popularSelects() {
  const fill = (id, list, blankLabel) => {
    const el = document.getElementById(id);
    el.innerHTML = `<option value="">${blankLabel}</option>` + list.map(o => `<option value="${esc(o)}">${esc(o)}</option>`).join('');
  };
  fill('taskQuadroFilter', QUADRO_LIST, 'Todos os quadros');
  fill('calQuadroFilter', QUADRO_LIST, 'Todos os quadros');
  fill('ideaQuadroFilter', QUADRO_LIST, 'Todos os quadros');
  fill('calPlatFilter', PLAT_LIST, 'Todas as plataformas');
}

/* ===================== INICIALIZAÇÃO ===================== */
async function init() {
  popularSelects();
  await loadState();

  /* Semeia os dados do Notion UMA vez. Antes a condição era tasks.length === 0,
     o que reimportava tudo sempre que o usuário esvaziava a lista. */
  const seeded = await isSeeded();
  if (!seeded && typeof window.NOTION_DATA !== 'undefined') {
    state.tasks = (window.NOTION_DATA.tasks || []).concat(state.tasks);
    state.posts = (window.NOTION_DATA.posts || []).concat(state.posts);
    state.ideas = (window.NOTION_DATA.ideas || []).concat(state.ideas);
    await saveAll();
    await Storage.set(KEYS.seeded, JSON.stringify({ at: new Date().toISOString() }));
  }

  if (state.user && state.user.nome) showApp();
  else showLogin();
}

init();
