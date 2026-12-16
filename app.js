(() => {
  const $ = id => document.getElementById(id);
  const audio = $('audioElement');
  let records = [];
  let currentId = null;
  let db;
  const favorites = new Set(JSON.parse(localStorage.getItem('afs-favorites') || '[]'));
  const fmt = n => { if (!Number.isFinite(n)) return '0:00'; const m=Math.floor(n/60),s=Math.floor(n%60); return `${m}:${String(s).padStart(2,'0')}`; };
  const openDB = () => new Promise((resolve,reject) => {
    if (!('indexedDB' in window)) return reject(new Error('Stockage local indisponible'));
    const req=indexedDB.open('AlFurqanAudio',1);
    req.onupgradeneeded=()=>{ if(!req.result.objectStoreNames.contains('audios')) req.result.createObjectStore('audios',{keyPath:'id'}); };
    req.onsuccess=()=>{db=req.result;resolve(db)}; req.onerror=()=>reject(req.error);
  });
  const dbAll = () => new Promise((resolve,reject)=>{const r=db.transaction('audios').objectStore('audios').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
  const dbPut = item => new Promise((resolve,reject)=>{const tx=db.transaction('audios','readwrite');tx.objectStore('audios').put(item);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});
  const dbDelete = id => new Promise((resolve,reject)=>{const tx=db.transaction('audios','readwrite');tx.objectStore('audios').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});
  function allRecords(){return [...(window.PUBLIC_AUDIO_CATALOG||[]).map(x=>({...x,sourceType:'public'})),...records.map(x=>({...x,sourceType:'local'}))]}
  function render(){
    const list=allRecords(); const q=$('searchInput').value.trim().toLowerCase(); const cat=$('categoryFilter').value;
    const filtered=list.filter(x=>(cat==='Toutes'||x.category===cat)&&(!q||`${x.title} ${x.teacher||''} ${x.description||''}`.toLowerCase().includes(q)));
    $('audioTotal').textContent=`${list.length} audio${list.length>1?'s':''}`;
    $('emptyState').hidden=list.length>0;
    $('audioGrid').innerHTML=filtered.map(x=>`<article class="audio-card"><div class="card-top"><div class="audio-icon">♫</div><button class="fav-btn ${favorites.has(x.id)?'is-fav':''}" data-fav="${esc(x.id)}" aria-label="Ajouter aux favoris">${favorites.has(x.id)?'♥':'♡'}</button></div><h3>${esc(x.title)}</h3><div class="card-teacher">${esc(x.teacher||'Al Furqan wa Sunnah')}</div><p class="card-desc">${esc(x.description||'Écouter cet audio depuis la bibliothèque.')}</p><div class="card-bottom"><span class="card-category">${esc(x.category||'Autres')}</span><button class="listen-btn" data-play="${esc(x.id)}">▶ Écouter</button></div>${x.sourceType==='local'?`<div style="text-align:right;margin-top:10px"><button class="remove-local" data-remove="${esc(x.id)}">Supprimer de cet appareil</button></div>`:''}</article>`).join('');
    renderCategories(list); renderFavorites(); $('favCount').textContent=favorites.size;
  }
  function renderCategories(list){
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
      `<button class="chip ${select.value === c ? 'selected' : ''}" data-category="${esc(c)}">${esc(c)}</button>`
    ).join('');
}

function renderFavorites(){const fav=allRecords().filter(x=>favorites.has(x.id));$('favoritesList').innerHTML=fav.length?fav.map(x=>`<div class="favorite-row"><div><b>${esc(x.title)}</b><small>${esc(x.teacher||'')} · ${esc(x.category||'Autres')}</small></div><button data-play="${esc(x.id)}">▶ Écouter</button></div>`).join(''):'<p class="muted">Tes audios favoris apparaîtront ici.</p>';}
  function esc(v=''){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function playById(id){const item=allRecords().find(x=>x.id===id);if(!item)return;currentId=id;audio.src=item.sourceType==='local'?URL.createObjectURL(item.file):item.src;$('playerTitle').textContent=item.title;$('playerTeacher').textContent=item.teacher||'Al Furqan wa Sunnah';$('player').hidden=false;audio.play().then(updatePlayButton).catch(()=>{$('playingLabel').textContent='PRÊT À ÊTRE ÉCOUTÉ'});}
  function updatePlayButton(){$('playBtn').textContent=audio.paused?'▶':'Ⅱ';$('playingLabel').textContent=audio.paused?'EN PAUSE':'EN COURS D’ÉCOUTE';}
  document.addEventListener('click',async e=>{
    const play=e.target.closest('[data-play]');if(play){playById(play.dataset.play);return;}
    const fav=e.target.closest('[data-fav]');if(fav){const id=fav.dataset.fav;favorites.has(id)?favorites.delete(id):favorites.add(id);localStorage.setItem('afs-favorites',JSON.stringify([...favorites]));render();return;}
    const remove=e.target.closest('[data-remove]');if(remove&&confirm('Supprimer cet audio de cet appareil ?')){await dbDelete(remove.dataset.remove);records=await dbAll();render();}
    const chip=e.target.closest('[data-category]');if(chip){$('categoryFilter').value=chip.dataset.category;render();}
  });
  $('searchInput').addEventListener('input',render);$('categoryFilter').addEventListener('change',render);
  $('openAdmin').onclick=$('emptyAdd').onclick=()=>$('adminModal').hidden=false;
  $('closeAdmin').onclick=()=>$('adminModal').hidden=true;
  $('adminModal').addEventListener('click',e=>{if(e.target===$('adminModal'))$('adminModal').hidden=true});
  $('menuBtn').onclick=()=>$('mainNav').classList.toggle('open');
  document.querySelectorAll('.nav-link').forEach(a=>a.addEventListener('click',()=>$('mainNav').classList.remove('open')));
  $('audioFile').addEventListener('change',e=>{$('fileLabel').textContent=e.target.files[0]?.name||'Choisir un fichier audio';if(e.target.files[0]&&!$('audioTitle').value)$('audioTitle').value=e.target.files[0].name.replace(/\.[^.]+$/,'').replace(/[_-]/g,' ')});
  $('audioForm').addEventListener('submit',async e=>{e.preventDefault();const file=$('audioFile').files[0];if(!file)return;$('formMessage').textContent='Ajout en cours…';try{const item={id:`local-${Date.now()}-${Math.random().toString(16).slice(2)}`,title:$('audioTitle').value.trim(),teacher:$('audioTeacher').value.trim(),category:$('audioCategory').value,description:$('audioDescription').value.trim(),file,addedAt:Date.now()};await dbPut(item);records=await dbAll();render();$('audioForm').reset();$('fileLabel').textContent='Choisir un fichier audio';$('formMessage').textContent='Audio ajouté à ta bibliothèque sur cet appareil.';setTimeout(()=>$('adminModal').hidden=true,1100);}catch(err){$('formMessage').textContent='Impossible d’enregistrer ce fichier. Essaie un fichier moins volumineux.';}});
  $('playBtn').onclick=()=>{if(!audio.src)return;if(audio.paused)audio.play();else audio.pause();};$('backBtn').onclick=()=>audio.currentTime=Math.max(0,audio.currentTime-15);$('forwardBtn').onclick=()=>audio.currentTime=Math.min(audio.duration||0,audio.currentTime+15);$('closePlayer').onclick=()=>{audio.pause();audio.removeAttribute('src');audio.load();$('player').hidden=true;};
  audio.addEventListener('play',updatePlayButton);audio.addEventListener('pause',updatePlayButton);audio.addEventListener('loadedmetadata',()=>{$('duration').textContent=fmt(audio.duration)});audio.addEventListener('timeupdate',()=>{$('currentTime').textContent=fmt(audio.currentTime);$('seekBar').value=audio.duration?audio.currentTime/audio.duration*100:0});$('seekBar').oninput=()=>{if(audio.duration)audio.currentTime=audio.duration*Number($('seekBar').value)/100};audio.addEventListener('ended',updatePlayButton);
  $('year').textContent=new Date().getFullYear();
  openDB().then(async()=>{records=await dbAll();render();}).catch(()=>{render();$('formMessage').textContent='Le stockage local de cet appareil ne semble pas disponible.'});
  if('serviceWorker'in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
