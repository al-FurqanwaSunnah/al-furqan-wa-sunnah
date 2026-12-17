
(() => {
  const $ = id => document.getElementById(id);
  const audio = $('audioElement');
  let currentId = null;

  const favorites = new Set(
    JSON.parse(localStorage.getItem('afs-favorites') || '[]')
  );

  const fmt = n => {
    if (!Number.isFinite(n)) return '0:00';
    const m = Math.floor(n / 60);
    const s = Math.floor(n % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  function allRecords() {
    return (window.PUBLIC_AUDIO_CATALOG || []).map(x => ({
      ...x,
      sourceType: 'public'
    }));
  }

  function esc(v = '') {
    return String(v).replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  function render() {
    const list = allRecords();
    const q = $('searchInput').value.trim().toLowerCase();
    const cat = $('categoryFilter').value;

    const filtered = list.filter(x =>
      (cat === 'Toutes' || x.category === cat) &&
      (!q || `${x.title} ${x.teacher || ''} ${x.description || ''}`
        .toLowerCase().includes(q))
    );

    $('audioTotal').textContent =
      `${list.length} audio${list.length > 1 ? 's' : ''}`;

    $('emptyState').hidden = filtered.length > 0;
    $('audioGrid').innerHTML = filtered.map(x => `
      <article class="audio-card">
        <div class="card-top">
          <div class="audio-icon">♫</div>
          <button class="fav-btn ${favorites.has(x.id) ? 'is-fav' : ''}"
            data-fav="${esc(x.id)}"
            aria-label="Ajouter aux favoris">
            ${favorites.has(x.id) ? '♥' : '♡'}
          </button>
        </div>
        <h3>${esc(x.title)}</h3>
        <div class="card-teacher">${esc(x.teacher || 'Al Furqan wa Sunnah')}</div>
        <p class="card-desc">${esc(x.description || 'Écouter cet audio depuis la bibliothèque.')}</p>
        <div class="card-bottom">
          <span class="card-category">${esc(x.category || 'Autres')}</span>
          <button class="listen-btn" data-play="${esc(x.id)}">▶ Écouter</button>
        </div>
      </article>
    `).join('');

    renderCategories();
    renderFavorites();
    $('favCount').textContent = favorites.size;
  }

  function renderCategories() {
    const cats = [
      'Toutes',
      'Hadith Kiboushi',
      'Hadith Shimaore',
      'Tafsir Kiboushi',
      'Tafsir Shimaore',
      'Adhkar Kiboushi',
      'Adhkar Shimaore',
      'Fiqh Kiboushi',
      'Fiqh Shimaore',
      'Nassuha Kiboushi',
      'Nassuha Shimaore',
      'Adab Kiboushi',
      'Adab Shimaore',
      'Les 40 Hadith de Nawawi',
      'Tajwid'
    ];

    const select = $('categoryFilter');
    const old = select.value;

    select.innerHTML = cats.map(c =>
      `<option value="${esc(c)}">${c === 'Toutes' ? 'Toutes les catégories' : esc(c)}</option>`
    ).join('');

    select.value = cats.includes(old) ? old : 'Toutes';

    $('categoryChips').innerHTML = cats.map(c =>
      `<button class="chip ${select.value === c ? 'selected' : ''}"
        data-category="${esc(c)}">${esc(c)}</button>`
    ).join('');
  }

  function renderFavorites() {
    const fav = allRecords().filter(x => favorites.has(x.id));

    $('favoritesList').innerHTML = fav.length
      ? fav.map(x => `
        <div class="favorite-row">
          <div>
            <b>${esc(x.title)}</b>
            <small>${esc(x.teacher || '')} · ${esc(x.category || 'Autres')}</small>
          </div>
          <button data-play="${esc(x.id)}">▶ Écouter</button>
        </div>
      `).join('')
      : '<p class="muted">Tes audios favoris apparaîtront ici.</p>';
  }

  function playById(id) {
    const item = allRecords().find(x => x.id === id);
    if (!item) return;

    currentId = id;

    // Suivi des écoutes dans Google Analytics
    if (typeof gtag === 'function') {
      gtag('event', 'audio_play', {
        audio_title: item.title,
        audio_id: item.id,
        audio_category: item.category || 'Autres',
        audio_teacher: item.teacher || 'Inconnu'
      });
    }

    audio.src = item.src;
    $('playerTitle').textContent = item.title;
    $('playerTeacher').textContent = item.teacher || 'Al Furqan wa Sunnah';
    $('player').hidden = false;

    audio.play().then(updatePlayButton).catch(() => {
      $('playingLabel').textContent = 'PRÊT À ÊTRE ÉCOUTÉ';
    });
  }

  function updatePlayButton() {
    $('playBtn').textContent = audio.paused ? '▶' : 'Ⅱ';
    $('playingLabel').textContent =
      audio.paused ? 'EN PAUSE' : 'EN COURS D’ÉCOUTE';
  }

  document.addEventListener('click', e => {
    const play = e.target.closest('[data-play]');
    if (play) {
      playById(play.dataset.play);
      return;
    }

    const fav = e.target.closest('[data-fav]');
    if (fav) {
      const id = fav.dataset.fav;
      favorites.has(id) ? favorites.delete(id) : favorites.add(id);
      localStorage.setItem('afs-favorites', JSON.stringify([...favorites]));
      render();
      return;
    }

    const chip = e.target.closest('[data-category]');
    if (chip) {
      $('categoryFilter').value = chip.dataset.category;
      render();
    }
  });

  $('searchInput').addEventListener('input', render);
  $('categoryFilter').addEventListener('change', render);

  document.querySelectorAll('.nav-link').forEach(a => {
    a.addEventListener('click', () => $('mainNav').classList.remove('open'));
  });

  $('playBtn').onclick = () => {
    if (!audio.src) return;
    if (audio.paused) audio.play();
    else audio.pause();
  };

  $('backBtn').onclick = () => {
    audio.currentTime = Math.max(0, audio.currentTime - 15);
  };

  $('forwardBtn').onclick = () => {
    audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 15);
  };

  $('closePlayer').onclick = () => {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    $('player').hidden = true;
  };

  audio.addEventListener('play', updatePlayButton);
  audio.addEventListener('pause', updatePlayButton);

  audio.addEventListener('loadedmetadata', () => {
    $('duration').textContent = fmt(audio.duration);
  });

  audio.addEventListener('timeupdate', () => {
    $('currentTime').textContent = fmt(audio.currentTime);
    $('seekBar').value = audio.duration
      ? audio.currentTime / audio.duration * 100
      : 0;
  });

  $('seekBar').oninput = () => {
    if (audio.duration) {
      audio.currentTime = audio.duration * Number($('seekBar').value) / 100;
    }
  };

  audio.addEventListener('ended', updatePlayButton);

  $('year').textContent = new Date().getFullYear();

  render();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
