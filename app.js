let cards = [];
let currentFilter = 'all';
let currentDeck = '';
let searchQuery = '';

let studyQueue = [];
let studyIndex = 0;
let studyFlipped = false;
let studyAnswered = false;

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

const form = $('#add-form');
const grid = $('#card-grid');
const stats = $('#stats');
const progressFill = $('#progress-fill');
const filterBtns = $$('.filter-btn');
const studyStart = $('#study-start');
const modal = $('#edit-modal');
const editForm = $('#edit-form');
const editId = $('#edit-id');
const editQuestion = $('#edit-question');
const editAnswer = $('#edit-answer');
const cancelEdit = $('#cancel-edit');
const modalClose = $('#modal-close');
const themeToggle = $('#theme-toggle');
const deckSelect = $('#deck-select');
const searchInput = $('#search-input');
const exportBtn = $('#export-btn');
const importBtn = $('#import-btn');
const importFile = $('#import-file');
const deckManageBtn = $('#deck-manage-btn');
const deckModal = $('#deck-modal');
const deckModalClose = $('#deck-modal-close');
const deckManageList = $('#deck-manage-list');

const studyOverlay = $('#study-mode');
const studyCardInner = $('#study-card-inner');
const studyQuestion = $('#study-question');
const studyAnswer = $('#study-answer');
const studyProgress = $('#study-progress');
const studyHint = $('#study-hint');
const studyActions = $('#study-actions');
const studyDone = $('#study-done');
const studyDoneText = $('#study-done-text');
const studyKnown = $('#study-known');
const studyUnknown = $('#study-unknown');
const studyExit = $('#study-exit');
const studyBack = $('#study-back');

function getPreferredTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'dark' ? '\u2600' : '\u263E';
  localStorage.setItem('theme', theme);
}

function toggleTheme() {
  var current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

function initTheme() {
  var saved = localStorage.getItem('theme');
  if (saved) {
    applyTheme(saved);
  } else {
    applyTheme(getPreferredTheme());
  }
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
    if (!localStorage.getItem('theme')) {
      applyTheme(e.matches ? 'dark' : 'light');
    }
  });
}

themeToggle.addEventListener('click', toggleTheme);

// --- Auth integration ---

window.__onAuthChange = async function (user) {
  if (user) {
    await loadFromSupabase();
  } else {
    cards = [];
    render();
  }
};

// --- Supabase data layer ---

async function loadFromSupabase() {
  try {
    var { data, error } = await supabaseClient
      .from('flashcards')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    cards = data || [];
  } catch (e) {
    console.error('Erreur chargement:', e);
    cards = [];
  }
  render();
}

function getDecks() {
  var map = {};
  cards.forEach(function (c) {
    map[c.deck] = (map[c.deck] || 0) + 1;
  });
  return map;
}

async function add(question, answer, deck) {
  var newCard = {
    question: question,
    answer: answer,
    deck: deck || 'General',
    known: false,
  };
  var { data, error } = await supabaseClient
    .from('flashcards')
    .insert(newCard)
    .select()
    .single();
  if (error) {
    alert('Erreur lors de l\'ajout: ' + error.message);
    return;
  }
  cards.push(data);
  render();
}

async function remove(id) {
  if (!confirm('Supprimer cette carte ?')) return;
  var { error } = await supabaseClient
    .from('flashcards')
    .delete()
    .eq('id', id);
  if (error) {
    alert('Erreur lors de la suppression: ' + error.message);
    return;
  }
  cards = cards.filter(function (c) { return c.id !== id; });
  render();
}

async function toggleKnown(id) {
  var card = cards.find(function (c) { return c.id === id; });
  if (!card) return;
  var newKnown = !card.known;
  var { error } = await supabaseClient
    .from('flashcards')
    .update({ known: newKnown })
    .eq('id', id);
  if (error) {
    alert('Erreur: ' + error.message);
    return;
  }
  card.known = newKnown;
  render();
}

async function update(id, question, answer) {
  var { error } = await supabaseClient
    .from('flashcards')
    .update({ question: question, answer: answer })
    .eq('id', id);
  if (error) {
    alert('Erreur lors de la modification: ' + error.message);
    return;
  }
  var card = cards.find(function (c) { return c.id === id; });
  if (card) {
    card.question = question;
    card.answer = answer;
  }
  render();
}

function filtered() {
  var result = cards;

  if (currentFilter === 'known') result = result.filter(function (c) { return c.known; });
  else if (currentFilter === 'unknown') result = result.filter(function (c) { return !c.known; });

  if (currentDeck) result = result.filter(function (c) { return c.deck === currentDeck; });

  if (searchQuery) {
    var q = searchQuery.toLowerCase();
    result = result.filter(function (c) {
      return c.question.toLowerCase().indexOf(q) !== -1 || c.answer.toLowerCase().indexOf(q) !== -1;
    });
  }

  return result;
}

function esc(str) {
  var el = document.createElement('div');
  el.textContent = str;
  return el.innerHTML;
}

function renderDeckOptions() {
  var decks = getDecks();
  var html = '<option value="">Tous les decks</option>';
  var keys = Object.keys(decks).sort();
  for (var i = 0; i < keys.length; i++) {
    var d = keys[i];
    var selected = currentDeck === d ? ' selected' : '';
    html += '<option value="' + esc(d) + '"' + selected + '>' + esc(d) + ' (' + decks[d] + ')</option>';
  }
  deckSelect.innerHTML = html;
}

function updateDatalist() {
  var decks = getDecks();
  var list = $('#deck-list');
  var keys = Object.keys(decks).sort();
  var html = '';
  for (var i = 0; i < keys.length; i++) {
    html += '<option value="' + esc(keys[i]) + '">';
  }
  list.innerHTML = html;
}

function render() {
  var list = filtered();
  var total = cards.length;
  var known = cards.filter(function (c) { return c.known; }).length;
  var unknown = total - known;
  var pct = total > 0 ? Math.round((known / total) * 100) : 0;
  var deckCount = Object.keys(getDecks()).length;

  stats.textContent = total + ' carte' + (total > 1 ? 's' : '') + '  \u00B7  ' + known + ' connue' + (known > 1 ? 's' : '') + '  \u00B7  ' + pct + '%  \u00B7  ' + deckCount + ' deck' + (deckCount > 1 ? 's' : '');

  progressFill.style.width = pct + '%';
  progressFill.style.background = pct === 100 ? 'var(--success)' : 'var(--primary)';

  studyStart.style.display = unknown > 0 ? '' : 'none';
  renderDeckOptions();
  updateDatalist();

  var emptyMsg = '';
  if (cards.length === 0) {
    emptyMsg = 'Aucune carte. Ajoutez votre premiere carte !';
  } else if (list.length === 0 && searchQuery) {
    emptyMsg = 'Aucune carte ne correspond a votre recherche.';
  } else if (list.length === 0) {
    emptyMsg = 'Aucune carte ne correspond a ce filtre.';
  }

  if (emptyMsg) {
    grid.innerHTML = '<div class="empty-state"><p>' + emptyMsg + '</p></div>';
    return;
  }

  grid.innerHTML = list.map(function (c) {
    var showDeck = c.deck !== 'General' && !currentDeck;
    var deckBadge = showDeck ? '<span class="card-deck" data-deck="' + esc(c.deck) + '">' + esc(c.deck) + '</span>' : '';
    var knownLabel = c.known ? 'Connue' : 'Marquer connue';
    var knownActive = c.known ? ' active' : '';

    return '<div class="card" data-id="' + c.id + '">' +
      '<div class="card-inner' + (c.known ? ' known' : '') + '">' +
        '<div class="card-front">' +
          deckBadge +
          '<p class="card-question">' + esc(c.question) + '</p>' +
          '<p class="card-hint">Cliquez pour voir la reponse</p>' +
        '</div>' +
        '<div class="card-back">' +
          '<p class="card-answer">' + esc(c.answer) + '</p>' +
          '<div class="card-actions">' +
            '<button class="known-btn' + knownActive + '" data-action="known" data-id="' + c.id + '">' + knownLabel + '</button>' +
            '<button class="edit-btn" data-action="edit" data-id="' + c.id + '">Modifier</button>' +
            '<button class="delete-btn" data-action="delete" data-id="' + c.id + '">Supprimer</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }).join('');
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  var q = $('#question-input').value.trim();
  var a = $('#answer-input').value.trim();
  if (!q || !a) return;
  var d = $('#deck-input').value.trim() || 'General';
  await add(q, a, d);
  form.reset();
  $('#question-input').focus();
});

grid.addEventListener('click', async function (e) {
  var cardEl = e.target.closest('.card');
  if (!cardEl) return;

  var deckBadge = e.target.closest('.card-deck');
  if (deckBadge) {
    e.stopPropagation();
    currentDeck = deckBadge.dataset.deck;
    deckSelect.value = currentDeck;
    render();
    return;
  }

  var btn = e.target.closest('[data-action]');
  if (btn) {
    e.stopPropagation();
    var id = btn.dataset.id;
    var action = btn.dataset.action;
    if (action === 'known') await toggleKnown(id);
    else if (action === 'delete') await remove(id);
    else if (action === 'edit') openModal(id);
    return;
  }

  cardEl.querySelector('.card-inner').classList.toggle('flipped');
});

filterBtns.forEach(function (btn) {
  btn.addEventListener('click', function () {
    filterBtns.forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

deckSelect.addEventListener('change', function () {
  currentDeck = this.value;
  render();
});

searchInput.addEventListener('input', function () {
  searchQuery = this.value;
  render();
});

function openModal(id) {
  var card = cards.find(function (c) { return c.id === id; });
  if (!card) return;
  editId.value = card.id;
  editQuestion.value = card.question;
  editAnswer.value = card.answer;
  modal.classList.add('open');
  editQuestion.focus();
  editQuestion.select();
}

function closeModal() {
  modal.classList.remove('open');
}

cancelEdit.addEventListener('click', closeModal);
modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', function (e) {
  if (e.target === modal) closeModal();
});

editForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  var q = editQuestion.value.trim();
  var a = editAnswer.value.trim();
  if (!q || !a) return;
  await update(editId.value, q, a);
  closeModal();
});

function enterStudy() {
  studyQueue = cards.filter(function (c) {
    if (c.known) return false;
    if (currentDeck && c.deck !== currentDeck) return false;
    return true;
  });
  if (studyQueue.length === 0) return;
  studyIndex = 0;
  studyFlipped = false;
  studyAnswered = false;
  studyOverlay.classList.add('open');
  showStudyCard();
}

function showStudyCard() {
  var card = studyQueue[studyIndex];
  if (!card) {
    finishStudy();
    return;
  }
  studyQuestion.textContent = card.question;
  studyAnswer.textContent = card.answer;
  studyCardInner.classList.remove('flipped');
  studyFlipped = false;
  studyAnswered = false;
  studyProgress.textContent = (studyIndex + 1) + ' / ' + studyQueue.length;
  studyHint.hidden = false;
  studyActions.hidden = true;
  studyDone.hidden = true;
}

function flipStudy() {
  if (studyAnswered) return;
  studyCardInner.classList.toggle('flipped');
  studyFlipped = !studyFlipped;
  studyHint.hidden = studyFlipped;
  studyActions.hidden = !studyFlipped;
}

async function answerStudy(known) {
  if (!studyFlipped || studyAnswered) return;
  var card = studyQueue[studyIndex];
  card.known = known;
  await supabaseClient.from('flashcards').update({ known: known }).eq('id', card.id);
  studyAnswered = true;
  studyIndex++;
  setTimeout(function () {
    if (studyIndex < studyQueue.length) {
      showStudyCard();
    } else {
      finishStudy();
    }
  }, 250);
}

function finishStudy() {
  studyHint.hidden = true;
  studyActions.hidden = true;
  studyDone.hidden = false;
  studyCardInner.classList.remove('flipped');
  studyProgress.textContent = studyQueue.length + ' / ' + studyQueue.length;
  var done = studyQueue.filter(function (c) { return c.known; }).length;
  studyDoneText.textContent = 'Revision terminee ! ' + done + ' / ' + studyQueue.length + ' carte' + (studyQueue.length > 1 ? 's' : '') + ' connue' + (done > 1 ? 's' : '');
}

function exitStudy() {
  studyOverlay.classList.remove('open');
  render();
}

studyStart.addEventListener('click', enterStudy);
studyExit.addEventListener('click', exitStudy);
studyBack.addEventListener('click', exitStudy);
studyKnown.addEventListener('click', function () { answerStudy(true); });
studyUnknown.addEventListener('click', function () { answerStudy(false); });

$('#study-card').addEventListener('click', function (e) {
  if (e.target.closest('button')) return;
  flipStudy();
});

function openDeckManager() {
  deckManageList.innerHTML = '';
  var decks = getDecks();
  var keys = Object.keys(decks).sort();

  if (keys.length === 0) {
    deckManageList.innerHTML = '<div class="deck-manage-empty">Aucun deck. Ajoutez une carte avec un nom de deck.</div>';
  } else {
    for (var i = 0; i < keys.length; i++) {
      var name = keys[i];
      var count = decks[name];
      var item = document.createElement('div');
      item.className = 'deck-manage-item';
      item.innerHTML =
        '<span class="deck-manage-item-name">' + esc(name) + '</span>' +
        '<span class="deck-manage-item-count">' + count + ' carte' + (count > 1 ? 's' : '') + '</span>' +
        '<div class="deck-manage-item-actions">' +
          '<button class="deck-manage-btn-sm rename-deck" data-deck="' + esc(name) + '">Renommer</button>' +
          '<button class="deck-manage-btn-sm danger delete-deck" data-deck="' + esc(name) + '">Supprimer</button>' +
        '</div>';
      deckManageList.appendChild(item);
    }
  }

  deckModal.classList.add('open');
}

async function renameDeck(oldName) {
  var newName = prompt('Nouveau nom pour le deck "' + oldName + '" :', oldName);
  if (!newName || newName.trim() === '' || newName === oldName) return;
  newName = newName.trim();
  var ids = cards.filter(function (c) { return c.deck === oldName; }).map(function (c) { return c.id; });
  if (ids.length > 0) {
    var { error } = await supabaseClient.from('flashcards').update({ deck: newName }).in('id', ids);
    if (error) {
      alert('Erreur: ' + error.message);
      return;
    }
  }
  cards.forEach(function (c) {
    if (c.deck === oldName) c.deck = newName;
  });
  render();
  openDeckManager();
}

async function deleteDeck(name) {
  if (name === 'General') {
    alert('Impossible de supprimer le deck General.');
    return;
  }
  if (!confirm('Supprimer le deck "' + name + '" ? Les cartes seront deplacees dans "General".')) return;
  var ids = cards.filter(function (c) { return c.deck === name; }).map(function (c) { return c.id; });
  if (ids.length > 0) {
    var { error } = await supabaseClient.from('flashcards').update({ deck: 'General' }).in('id', ids);
    if (error) {
      alert('Erreur: ' + error.message);
      return;
    }
  }
  cards.forEach(function (c) {
    if (c.deck === name) c.deck = 'General';
  });
  render();
  openDeckManager();
}

deckManageBtn.addEventListener('click', openDeckManager);

deckModalClose.addEventListener('click', function () {
  deckModal.classList.remove('open');
});

deckModal.addEventListener('click', function (e) {
  if (e.target === deckModal) deckModal.classList.remove('open');
});

deckManageList.addEventListener('click', function (e) {
  var btn = e.target.closest('[data-deck]');
  if (!btn) return;
  var name = btn.dataset.deck;
  if (btn.classList.contains('rename-deck')) {
    renameDeck(name);
  } else if (btn.classList.contains('delete-deck')) {
    deleteDeck(name);
  }
});

exportBtn.addEventListener('click', function () {
  var blob = new Blob([JSON.stringify(cards, null, 2)], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'flashcards-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
});

importBtn.addEventListener('click', function () {
  importFile.click();
});

importFile.addEventListener('change', function () {
  if (this.files && this.files[0]) {
    importData(this.files[0]);
  }
  this.value = '';
});

async function importData(file) {
  var reader = new FileReader();
  reader.onload = async function (e) {
    try {
      var data = JSON.parse(e.target.result);
      if (!Array.isArray(data)) throw new Error('Invalid');
      data = data.map(function (c) {
        return {
          question: c.question,
          answer: c.answer,
          deck: c.deck || 'General',
          known: c.known || false,
        };
      });
      if (!confirm('Importer ' + data.length + ' carte(s) ? Les cartes actuelles seront remplacees.')) return;

      var { data: existing } = await supabaseClient.from('flashcards').select('id');
      if (existing && existing.length > 0) {
        var ids = existing.map(function (c) { return c.id; });
        await supabaseClient.from('flashcards').delete().in('id', ids);
      }

      var { data: inserted, error: insErr } = await supabaseClient.from('flashcards').insert(data).select();
      if (insErr) throw insErr;

      cards = inserted || [];
      render();
    } catch (err) {
      alert('Erreur : fichier JSON invalide');
    }
  };
  reader.readAsText(file);
}

document.addEventListener('keydown', function (e) {
  var tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

  if (studyOverlay.classList.contains('open')) {
    if (e.key === 'Escape') {
      exitStudy();
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!studyFlipped && !studyAnswered) flipStudy();
    } else if (e.key === 'k' || e.key === 'K') {
      answerStudy(true);
    } else if (e.key === 'u' || e.key === 'U') {
      answerStudy(false);
    }
    return;
  }

  if (e.key === 'Escape') {
    if (modal.classList.contains('open')) closeModal();
    else if (deckModal.classList.contains('open')) deckModal.classList.remove('open');
  } else if (e.key === '1') {
    filterBtns.forEach(function (b) { b.classList.remove('active'); });
    filterBtns[0].classList.add('active');
    currentFilter = 'all';
    render();
  } else if (e.key === '2') {
    filterBtns.forEach(function (b) { b.classList.remove('active'); });
    filterBtns[1].classList.add('active');
    currentFilter = 'known';
    render();
  } else if (e.key === '3') {
    filterBtns.forEach(function (b) { b.classList.remove('active'); });
    filterBtns[2].classList.add('active');
    currentFilter = 'unknown';
    render();
  } else if (e.key === 'r' || e.key === 'R') {
    if (studyStart.style.display !== 'none') enterStudy();
  } else if (e.key === 'n') {
    e.preventDefault();
    $('#question-input').focus();
  }
});

initTheme();
