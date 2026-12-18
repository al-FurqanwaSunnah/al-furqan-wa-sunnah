
(() => {
  const $ = id => document.getElementById(id);
  const audio = $('audioElement');

  let selectedCategory = null;
  let menuOpen = false;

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

    if (q) {
      const filtered = list.filter(x =>
        `${x.title} ${x.teacher || ''} ${x.description || ''} ${x.category || ''}`
          .toLowerCase().includes(q)
      );

      renderAudioList(filtered, 'Résultats de recherche');
    } else if (selectedCategory) {
      const filtered = list.filter(x =>
        x.category === selectedCategory
      );

      renderAudioList(filtered, selectedCategory);
    } else {
      hideAudioList();
    }

    renderFavorites();
    $('favCount').textContent = favorites.size;
  }

  function renderCategories() {
    const grid = $('categoryGrid');
    const button = $('openCategories');
    const query = $('searchInput').value.trim();

    grid.innerHTML = `
      <button class="category-option" data-category="Toutes">
        Toutes les catégories
        <span>›</span>
      </button>

      ${getCategories().map(cat => `
        <button class="category-option" data-category="${esc(cat)}">
          ${esc(cat)}
          <span>›</span>
        </button>
      `).join('')}
    `;

    grid.hidden = !menuOpen || !!selectedCategory || !!query;
    button.hidden = !!selectedCategory || !!query;

    button.setAttribute('aria-expanded', String(menuOpen));

    button.innerHTML = menuOpen
      ? '☰ &nbsp; Catégories <span>⌃</span>'
      : '☰ &nbsp; Catégories <span>⌄</span>';

    $('backToCategories').hidden = !selectedCategory && !query;
  }

  function hideAudioList() {
    $('audioGrid').innerHTML = '';
    $('audioListHeading').hidden = true;
    $('emptyState').hidden = true;
    $('backToCategories').hidden = true;
  }

  function renderAudioList(list, headingText) {
    const grid = $('audioGrid');
    const heading = $('audioListHeading');

    heading.hidden = false;
    heading.textContent = headingText;

    $('emptyState').hidden = list.length > 0;

    $('backToCategories').hidden = false;

    grid.innerHTML = list.map(x => `
      <article class="audio-card">
        <div class="card-top">
          <div class="audio-icon">♫</div>

          <button
            class="fav-btn ${favorites.has(x.id) ? 'is-fav' : ''}"
            data-fav="${esc(x.id)}"
            aria-label="Ajouter aux favoris"
          >
            ${favorites.has(x.id) ? '♥' : '♡'}
          </button>
        </div>

        <h3>${esc(x.title)}</h3>

        <div class="card-teacher">
          ${esc(x.teacher || 'Al Furqan wa Sunnah')}
        </div>

        <p class="card-desc">
          ${esc(x.description || 'Écouter cet audio depuis la bibliothèque.')}
        </p>

        <div class="card-bottom">
          <span class="card-category">
            ${esc(x.category || 'Autres')}
          </span>

          <button class="listen-btn" data-play="${esc(x.id)}">
            ▶ Écouter
          </button>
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
            <small>
              ${esc(x.teacher || '')} · ${esc(x.category || 'Autres')}
            </small>
          </div>

          <button data-play="${esc(x.id)}">
            ▶ Écouter
          </button>
        </div>
      `).join('')
      : '<p class="muted">Tes audios favoris apparaîtront ici.</p>';
  }

  function playById(id) {
    const item = allRecords().find(x => x.id === id);
    if (!item) return;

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
    $('playerTeacher').textContent =
      item.teacher || 'Al Furqan wa Sunnah';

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

  // OUVRIR ET FERMER LE MENU

  $('openCategories').addEventListener('click', () => {
    menuOpen = !menuOpen;
    render();
  });

  // CHOISIR UNE CATÉGORIE

  document.addEventListener('click', e => {
    const category = e.target.closest('[data-category]');

    if (category) {
      const value = category.dataset.category;

      selectedCategory = value === 'Toutes' ? 'Toutes' : value;
      menuOpen = false;

      $('searchInput').value = '';

      render();
      return;
    }

    // RETOUR À L'ÉTAT INITIAL, MENU FERMÉ

    if (e.target.closest('#backToCategories')) {
      selectedCategory = null;
      menuOpen = false;

      $('searchInput').value = '';

      render();
      return;
    }

    // LECTURE AUDIO

    const play = e.target.closest('[data-play]');

    if (play) {
      playById(play.dataset.play);
      return;
    }

    // FAVORIS

    const fav = e.target.closest('[data-fav]');

    if (fav) {
      const id = fav.dataset.fav;

      favorites.has(id)
        ? favorites.delete(id)
        : favorites.add(id);

      localStorage.setItem(
        'afs-favorites',
        JSON.stringify([...favorites])
      );

      render();
    }
  });

  // RECHERCHE

  $('searchInput').addEventListener('input', () => {
    menuOpen = false;
    render();
  });

  // NAVIGATION

  document.querySelectorAll('.nav-link').forEach(a => {
    a.addEventListener('click', () => {
      $('mainNav').classList.remove('open');
    });
  });

  // COMMANDES DU LECTEUR

  $('playBtn').onclick = () => {
    if (!audio.src) return;

    if (audio.paused) audio.play();
    else audio.pause();
  };

  $('backBtn').onclick = () => {
    audio.currentTime = Math.max(0, audio.currentTime - 15);
  };

  $('forwardBtn').onclick = () => {
    audio.currentTime = Math.min(
      audio.duration || 0,
      audio.currentTime + 15
    );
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
      audio.currentTime =
        audio.duration * Number($('seekBar').value) / 100;
    }
  };

  audio.addEventListener('ended', updatePlayButton);

  $('year').textContent = new Date().getFullYear();

  render();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
