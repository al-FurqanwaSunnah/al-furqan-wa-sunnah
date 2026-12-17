
(() => {
  const $ = id => document.getElementById(id);
  const audio = $('audioElement');
  let currentId = null;
  let selectedCategory = null;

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

  function getCategories() {
    return [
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
  }

  function render() {
    const list = allRecords();
    const q = $('searchInput').value.trim().toLowerCase();

    $('audioTotal').textContent =
      `${list.length} audio${list.length > 1 ? 's' : ''}`;

    renderCategories();
    renderAudioList(list, q);
    renderFavorites();
    $('favCount').textContent = favorites.size;
  }

  function renderCategories() {
    const cats = getCategories();
    const grid = $('categoryGrid');

    grid.innerHTML = `
      <button class="category-card" data-category="Toutes">
        <span class="category-symbol">♫</span>
        <span class="category-name">Toutes les catégories</span>
        <span class="category-arrow">→</span>
      </button>
      ${cats.map((cat, i) => `
        <button class="category-card" data-category="${esc(cat)}">
          <span class="category-symbol">${['◈','♫','✧','◉'][i % 4]}</span>
          <span class="category-name">${esc(cat)}</span>
          <span class="category-arrow">→</span>
        </button>
      `).join('')}
    `;

    grid.hidden = selectedCategory !== null;
  }

  function renderAudioList(list, q) {
    const grid = $('audioGrid');
    const heading = $('audioListHeading');
    const back = $('backToCategories');

    if (!selectedCategory) {
      grid.innerHTML = '';
      $('emptyState').hidden = true;
      if (heading) heading.hidden = true;
      if (back) back.hidden = true;
      return;
    }

    const filtered = list.filter(x =>
      (selectedCategory === 'Toutes' || x.category === selectedCategory) &&
      (!q || `${x.title} ${x.teacher || ''} ${x.description || ''}`
        .toLowerCase().includes(q))
    );

    if (heading) {
      heading.hidden = false;
      heading.textContent = selectedCategory === 'Toutes'
        ? 'Tous les audios'
        : selectedCategory;
    }

    if (back) back.hidden = false;

    $('emptyState').hidden = filtered.length > 0;

    grid.innerHTML = filtered.map(x => `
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
    const category = e.target.closest('[data-category]');
    if (category) {
      selectedCategory = category.dataset.category;
      $('searchInput').value = '';
      render();
      return;
    }

    const back = e.target.closest('#backToCategories');
    if (back) {
      selectedCategory = null;
      $('searchInput').value = '';
      render();
      return;
    }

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
    }
  });

  $('searchInput').addEventListener('input', render);

  $('categoryFilter').hidden = true;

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
