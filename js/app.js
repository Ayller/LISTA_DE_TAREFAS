// ─── Estado ────────────────────────────────────────────────────────────────

const CORES = [
  '#6c63ff','#f87171','#fb923c','#fbbf24','#4ade80',
  '#34d399','#22d3ee','#60a5fa','#e879f9','#f472b6',
];

let tarefas = JSON.parse(localStorage.getItem('tarefas') || '[]');
let categorias = JSON.parse(localStorage.getItem('categorias') || '[]');
let filtroAtivo = 'todas';
let ordemAtiva = 'criacao';
let tarefaEditandoId = null;
let corSelecionada = CORES[0];

// ─── Persistência ──────────────────────────────────────────────────────────

function salvar() {
  localStorage.setItem('tarefas', JSON.stringify(tarefas));
  localStorage.setItem('categorias', JSON.stringify(categorias));
}

// ─── Utilitários ───────────────────────────────────────────────────────────

function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function hoje() {
  return new Date().toISOString().slice(0, 10);
}

function formatarData(iso) {
  if (!iso) return '';
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function statusPrazo(iso) {
  if (!iso) return '';
  if (iso < hoje()) return 'vencido';
  if (iso === hoje()) return 'hoje';
  return '';
}

function labelPrazo(iso) {
  if (!iso) return '';
  const s = statusPrazo(iso);
  if (s === 'vencido') return `📅 Venceu em ${formatarData(iso)}`;
  if (s === 'hoje')    return `📅 Vence hoje`;
  return `📅 ${formatarData(iso)}`;
}

function categoriaPorId(id) {
  return categorias.find(c => c.id === id) || null;
}

// ─── Filtragem e ordenação ─────────────────────────────────────────────────

function tarefasFiltradas() {
  let lista = [...tarefas];

  if (filtroAtivo === 'hoje') {
    lista = lista.filter(t => t.prazo === hoje());
  } else if (filtroAtivo === 'pendentes') {
    lista = lista.filter(t => !t.concluida);
  } else if (filtroAtivo === 'concluidas') {
    lista = lista.filter(t => t.concluida);
  } else if (filtroAtivo !== 'todas') {
    lista = lista.filter(t => t.categoriaId === filtroAtivo);
  }

  const peso = { alta: 0, media: 1, baixa: 2 };

  switch (ordemAtiva) {
    case 'prazo':
      lista.sort((a, b) => {
        if (!a.prazo && !b.prazo) return 0;
        if (!a.prazo) return 1;
        if (!b.prazo) return -1;
        return a.prazo.localeCompare(b.prazo);
      });
      break;
    case 'prioridade':
      lista.sort((a, b) => peso[a.prioridade] - peso[b.prioridade]);
      break;
    case 'nome':
      lista.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt'));
      break;
    default:
      lista.sort((a, b) => b.criadoEm - a.criadoEm);
  }

  return lista;
}

// ─── Contagens para sidebar ────────────────────────────────────────────────

function atualizarContagens() {
  document.getElementById('cont-todas').textContent     = tarefas.length;
  document.getElementById('cont-hoje').textContent      = tarefas.filter(t => t.prazo === hoje()).length;
  document.getElementById('cont-pendentes').textContent = tarefas.filter(t => !t.concluida).length;
  document.getElementById('cont-concluidas').textContent= tarefas.filter(t => t.concluida).length;
}

// ─── Renderização da lista ─────────────────────────────────────────────────

function renderizarLista() {
  const lista = tarefasFiltradas();
  const container = document.getElementById('lista-tarefas');
  const msgVazio = document.getElementById('msg-vazio');

  container.querySelectorAll('.tarefa').forEach(el => el.remove());

  if (lista.length === 0) {
    msgVazio.style.display = 'block';
    return;
  }
  msgVazio.style.display = 'none';

  lista.forEach(tarefa => {
    const cat = categoriaPorId(tarefa.categoriaId);
    const prazoStatus = statusPrazo(tarefa.prazo);

    const el = document.createElement('div');
    el.className = `tarefa prioridade-${tarefa.prioridade}${tarefa.concluida ? ' concluida' : ''}`;
    el.dataset.id = tarefa.id;

    el.innerHTML = `
      <button class="tarefa-check" data-id="${tarefa.id}" title="Marcar como concluída">
        ${tarefa.concluida ? '✓' : ''}
      </button>
      <div class="tarefa-corpo">
        <div class="tarefa-topo">
          <span class="tarefa-titulo">${escapar(tarefa.titulo)}</span>
          <span class="badge-prioridade ${tarefa.prioridade}">${tarefa.prioridade}</span>
          ${cat ? `<span class="badge-categoria" style="background:${cat.cor}22;color:${cat.cor}">${escapar(cat.nome)}</span>` : ''}
        </div>
        ${tarefa.descricao ? `<p class="tarefa-descricao">${escapar(tarefa.descricao)}</p>` : ''}
        ${tarefa.prazo ? `<div class="tarefa-meta"><span class="tarefa-prazo ${prazoStatus}">${labelPrazo(tarefa.prazo)}</span></div>` : ''}
      </div>
      <div class="tarefa-acoes">
        <button class="btn-acao editar" data-id="${tarefa.id}" title="Editar">✏️</button>
        <button class="btn-acao excluir" data-id="${tarefa.id}" title="Excluir">🗑️</button>
      </div>
    `;

    container.appendChild(el);
  });

  atualizarContagens();
}

function escapar(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ─── Sidebar: categorias ───────────────────────────────────────────────────

function renderizarCategorias() {
  const nav = document.getElementById('lista-categorias');
  nav.innerHTML = '';

  categorias.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = `nav-item${filtroAtivo === cat.id ? ' ativo' : ''}`;
    btn.dataset.filtro = cat.id;

    const total = tarefas.filter(t => t.categoriaId === cat.id).length;
    btn.innerHTML = `
      <span class="cor-categoria" style="background:${cat.cor}"></span>
      ${escapar(cat.nome)}
      <span class="nav-contagem">${total}</span>
    `;
    nav.appendChild(btn);
  });

  sincronizarSelectCategorias();
}

function sincronizarSelectCategorias() {
  const sel = document.getElementById('input-categoria');
  const valorAtual = sel.value;
  sel.innerHTML = '<option value="">— Sem categoria —</option>';
  categorias.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.textContent = cat.nome;
    sel.appendChild(opt);
  });
  sel.value = valorAtual;
}

// ─── Cabeçalho dinâmico ────────────────────────────────────────────────────

function atualizarCabecalho() {
  const titulo = document.getElementById('titulo-filtro');
  const subtitulo = document.getElementById('subtitulo-filtro');
  const mapa = {
    todas: 'Todas as tarefas',
    hoje: 'Tarefas de hoje',
    pendentes: 'Pendentes',
    concluidas: 'Concluídas',
  };
  if (mapa[filtroAtivo]) {
    titulo.textContent = mapa[filtroAtivo];
    subtitulo.textContent = '';
  } else {
    const cat = categoriaPorId(filtroAtivo);
    titulo.textContent = cat ? cat.nome : '';
    subtitulo.textContent = 'Categoria';
  }
}

// ─── Modal de tarefa ───────────────────────────────────────────────────────

function abrirModalTarefa(id = null) {
  tarefaEditandoId = id;
  const modal = document.getElementById('modal-tarefa');
  const tituloModal = document.getElementById('modal-titulo');

  if (id) {
    const t = tarefas.find(t => t.id === id);
    tituloModal.textContent = 'Editar tarefa';
    document.getElementById('input-titulo').value = t.titulo;
    document.getElementById('input-descricao').value = t.descricao || '';
    document.getElementById('input-prioridade').value = t.prioridade;
    document.getElementById('input-prazo').value = t.prazo || '';
    document.getElementById('input-categoria').value = t.categoriaId || '';
  } else {
    tituloModal.textContent = 'Nova tarefa';
    document.getElementById('input-titulo').value = '';
    document.getElementById('input-descricao').value = '';
    document.getElementById('input-prioridade').value = 'media';
    document.getElementById('input-prazo').value = '';
    document.getElementById('input-categoria').value = '';
  }

  modal.setAttribute('aria-hidden', 'false');
  modal.classList.add('visivel');
  document.getElementById('input-titulo').focus();
}

function fecharModalTarefa() {
  const modal = document.getElementById('modal-tarefa');
  modal.setAttribute('aria-hidden', 'true');
  modal.classList.remove('visivel');
  tarefaEditandoId = null;
}

function salvarTarefa() {
  const titulo = document.getElementById('input-titulo').value.trim();
  if (!titulo) {
    document.getElementById('input-titulo').focus();
    return;
  }

  const dados = {
    titulo,
    descricao: document.getElementById('input-descricao').value.trim(),
    prioridade: document.getElementById('input-prioridade').value,
    prazo: document.getElementById('input-prazo').value,
    categoriaId: document.getElementById('input-categoria').value || null,
  };

  if (tarefaEditandoId) {
    const idx = tarefas.findIndex(t => t.id === tarefaEditandoId);
    tarefas[idx] = { ...tarefas[idx], ...dados };
  } else {
    tarefas.push({ id: gerarId(), concluida: false, criadoEm: Date.now(), ...dados });
  }

  salvar();
  fecharModalTarefa();
  renderizar();
}

// ─── Modal de categoria ────────────────────────────────────────────────────

function renderizarCoresGrade() {
  const grade = document.getElementById('cores-grade');
  grade.innerHTML = '';
  CORES.forEach(cor => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cor-opcao${cor === corSelecionada ? ' selecionada' : ''}`;
    btn.style.background = cor;
    btn.dataset.cor = cor;
    btn.title = cor;
    grade.appendChild(btn);
  });
}

function abrirModalCategoria() {
  corSelecionada = CORES[0];
  document.getElementById('input-nome-categoria').value = '';
  renderizarCoresGrade();
  const modal = document.getElementById('modal-categoria');
  modal.setAttribute('aria-hidden', 'false');
  modal.classList.add('visivel');
  document.getElementById('input-nome-categoria').focus();
}

function fecharModalCategoria() {
  const modal = document.getElementById('modal-categoria');
  modal.setAttribute('aria-hidden', 'true');
  modal.classList.remove('visivel');
}

function salvarCategoria() {
  const nome = document.getElementById('input-nome-categoria').value.trim();
  if (!nome) return;
  categorias.push({ id: gerarId(), nome, cor: corSelecionada });
  salvar();
  fecharModalCategoria();
  renderizarCategorias();
}

// ─── Renderização geral ────────────────────────────────────────────────────

function renderizar() {
  renderizarCategorias();
  atualizarCabecalho();
  renderizarLista();
  sincronizarNavAtivo();
}

function sincronizarNavAtivo() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('ativo', btn.dataset.filtro === filtroAtivo);
  });
}

// ─── Eventos ───────────────────────────────────────────────────────────────

// Sidebar: filtros fixos
document.querySelectorAll('.nav-item[data-filtro]').forEach(btn => {
  btn.addEventListener('click', () => {
    filtroAtivo = btn.dataset.filtro;
    renderizar();
  });
});

// Sidebar: categorias dinâmicas (delegação)
document.getElementById('lista-categorias').addEventListener('click', e => {
  const btn = e.target.closest('.nav-item');
  if (!btn) return;
  filtroAtivo = btn.dataset.filtro;
  renderizar();
});

// Botão nova tarefa
document.getElementById('btn-nova-tarefa').addEventListener('click', () => abrirModalTarefa());

// Modal tarefa
document.getElementById('btn-fechar-tarefa').addEventListener('click', fecharModalTarefa);
document.getElementById('btn-cancelar-tarefa').addEventListener('click', fecharModalTarefa);
document.getElementById('btn-salvar-tarefa').addEventListener('click', salvarTarefa);
document.getElementById('input-titulo').addEventListener('keydown', e => {
  if (e.key === 'Enter') salvarTarefa();
});

// Fechar modal ao clicar no overlay
document.getElementById('modal-tarefa').addEventListener('click', e => {
  if (e.target === e.currentTarget) fecharModalTarefa();
});

// Modal categoria
document.getElementById('btn-nova-categoria').addEventListener('click', abrirModalCategoria);
document.getElementById('btn-criar-cat-modal').addEventListener('click', () => {
  fecharModalTarefa();
  abrirModalCategoria();
});
document.getElementById('btn-fechar-categoria').addEventListener('click', fecharModalCategoria);
document.getElementById('btn-cancelar-categoria').addEventListener('click', fecharModalCategoria);
document.getElementById('btn-salvar-categoria').addEventListener('click', salvarCategoria);
document.getElementById('input-nome-categoria').addEventListener('keydown', e => {
  if (e.key === 'Enter') salvarCategoria();
});
document.getElementById('modal-categoria').addEventListener('click', e => {
  if (e.target === e.currentTarget) fecharModalCategoria();
});

// Grade de cores
document.getElementById('cores-grade').addEventListener('click', e => {
  const btn = e.target.closest('.cor-opcao');
  if (!btn) return;
  corSelecionada = btn.dataset.cor;
  document.querySelectorAll('.cor-opcao').forEach(b => b.classList.toggle('selecionada', b.dataset.cor === corSelecionada));
});

// Ações nas tarefas (delegação)
document.getElementById('lista-tarefas').addEventListener('click', e => {
  const check  = e.target.closest('.tarefa-check');
  const editar = e.target.closest('.btn-acao.editar');
  const excluir = e.target.closest('.btn-acao.excluir');

  if (check) {
    const id = check.dataset.id;
    const t = tarefas.find(t => t.id === id);
    t.concluida = !t.concluida;
    salvar();
    renderizar();
  }

  if (editar) {
    abrirModalTarefa(editar.dataset.id);
  }

  if (excluir) {
    if (confirm('Excluir esta tarefa?')) {
      tarefas = tarefas.filter(t => t.id !== excluir.dataset.id);
      salvar();
      renderizar();
    }
  }
});

// Ordenação
document.getElementById('select-ordenar').addEventListener('change', e => {
  ordemAtiva = e.target.value;
  renderizarLista();
});

// Esc fecha modais
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    fecharModalTarefa();
    fecharModalCategoria();
  }
});

// ─── Init ──────────────────────────────────────────────────────────────────

renderizar();
