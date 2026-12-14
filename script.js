// 1. Configure suas credenciais do Supabase aqui:
const SUPABASE_URL = 'https://kghihaiktaqxsscnmnse.supabase.co/rest/v1/';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtnaGloYWlrdGFxeHNzY25tbnNlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNjgxMzksImV4cCI6MjExMjg0NDEzOX0.taIE5xjGqvDLMfmIopk4iiK5SN_rAzAdFvpxJaz6d6M';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const listaContainer = document.getElementById('lista-categorias');
const modalOverlay = document.getElementById('modal-overlay');
const modalItemTitulo = document.getElementById('modal-item-titulo');
const inputNome = document.getElementById('input-nome');
const btnCancelar = document.getElementById('btn-cancelar');
const btnConfirmar = document.getElementById('btn-confirmar');

let itensCache = [];
let itemSelecionadoId = null;

// Carrega os itens do banco de dados
async function carregarItens() {
  const { data, error } = await supabaseClient
    .from('itens_festa')
    .select('*')
    .order('ordem', { ascending: true });

  if (error) {
    listaContainer.innerHTML = '<p class="loading">Erro ao carregar a lista. Verifique a conexão com o Supabase.</p>';
    console.error(error);
    return;
  }

  itensCache = data;
  renderizarLista(data);
}

// Agrupa por categoria e desenha na tela
function renderizarLista(itens) {
  const categorias = {};

  itens.forEach(item => {
    if (!categorias[item.categoria]) {
      categorias[item.categoria] = [];
    }
    categorias[item.categoria].push(item);
  });

  listaContainer.innerHTML = '';

  for (const [categoria, listaItens] of Object.entries(categorias)) {
    const bloco = document.createElement('div');
    bloco.className = 'category-block';

    const titulo = document.createElement('h4');
    titulo.className = 'category-title';
    titulo.textContent = categoria;
    bloco.appendChild(titulo);

    listaItens.forEach(item => {
      const card = document.createElement('div');
      card.className = 'item-card';

      const participantes = item.participantes || [];
      let nomesHTML = '';

      if (participantes.length === 0) {
        nomesHTML = `<span class="empty-tag">Ninguém escolheu ainda</span>`;
      } else {
        nomesHTML = participantes
          .map((nome, idx) => `
            <span class="name-tag">
              ${escaparHTML(nome)}
              <button class="remove-name-btn" title="Remover nome" onclick="removerNome(${item.id}, ${idx})">×</button>
            </span>
          `)
          .join('');
      }

      card.innerHTML = `
        <div class="item-info">
          <span class="item-name">${escaparHTML(item.nome_item)}</span>
          <div class="names-list">${nomesHTML}</div>
        </div>
        <button class="btn-add" onclick="abrirModal(${item.id}, '${escaparHTML(item.nome_item)}')">+ Eu levo</button>
      `;

      bloco.appendChild(card);
    });

    listaContainer.appendChild(bloco);
  }
}

// Abre o modal para inserir o nome
window.abrirModal = function(id, nomeItem) {
  itemSelecionadoId = id;
  modalItemTitulo.textContent = nomeItem;
  inputNome.value = '';
  modalOverlay.classList.remove('hidden');
  inputNome.focus();
};

btnCancelar.addEventListener('click', () => {
  modalOverlay.classList.add('hidden');
});

// Salva o novo nome no Supabase
btnConfirmar.addEventListener('click', async () => {
  const nomeDigitado = inputNome.value.trim();
  if (!nomeDigitado || !itemSelecionadoId) return;

  btnConfirmar.disabled = true;
  btnConfirmar.textContent = 'Salvando...';

  const itemAtual = itensCache.find(i => i.id === itemSelecionadoId);
  const novaLista = [...(itemAtual.participantes || []), nomeDigitado];

  const { error } = await supabaseClient
    .from('itens_festa')
    .update({ participantes: novaLista })
    .eq('id', itemSelecionadoId);

  btnConfirmar.disabled = false;
  btnConfirmar.textContent = 'Confirmar';
  modalOverlay.classList.add('hidden');

  if (error) {
    alert('Não foi possível salvar. Tente novamente.');
    console.error(error);
  } else {
    await carregarItens();
  }
});

// Remove um nome caso alguém tenha digitado errado
window.removerNome = async function(itemId, indexParaRemover) {
  const itemAtual = itensCache.find(i => i.id === itemId);
  if (!itemAtual) return;

  const nome = itemAtual.participantes[indexParaRemover];
  if (!confirm(`Remover "${nome}" deste item?`)) return;

  const novaLista = itemAtual.participantes.filter((_, idx) => idx !== indexParaRemover);

  const { error } = await supabaseClient
    .from('itens_festa')
    .update({ participantes: novaLista })
    .eq('id', itemId);

  if (!error) {
    await carregarItens();
  }
};

// Evita problemas com caracteres especiais
function escaparHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto;
  return div.innerHTML;
}

// Inicia o carregamento ao abrir a página
carregarItens();
