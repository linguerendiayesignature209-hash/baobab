
/* ===== SQL SUPABASE : à exécuter une fois dans SQL Editor =====
create table public.vision_board_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  category text not null,
  cover_image text,
  position int default 0,
  updated_at timestamptz default now()
);
create table public.vision_board_steps (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid references public.vision_board_goals on delete cascade not null,
  user_id uuid references auth.users not null,
  label text not null,
  completed boolean default false,
  position int default 0,
  updated_at timestamptz default now()
);
create index on public.vision_board_goals (user_id);
create index on public.vision_board_steps (goal_id);
create index on public.vision_board_steps (user_id);
alter table public.vision_board_goals enable row level security;
alter table public.vision_board_steps enable row level security;
create policy "goals_own" on public.vision_board_goals for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "steps_own" on public.vision_board_steps for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id and exists (
    select 1 from public.vision_board_goals g where g.id = goal_id and g.user_id = auth.uid()));
===== FIN SQL ===== */

window.BaobabVisionBoard = (() => {
  const KEY = 'baobab_elan_vision_board_2027', PIN = KEY + '_pin';
  const CATS = ['Famille','Santé','Entreprise','Finances','Spiritualité','Créativité','Carrière'];
  const OLD = { 'Spirituel & Famille': 'Famille', 'Carrière & Entreprise': 'Entreprise', 'Santé & Énergie': 'Santé' };
  const EX = [['Prendre soin de ma famille', CATS[0], ['Choisir un moment par semaine avec les enfants', 'Ranger le téléphone pendant ce moment', 'Le faire quatre semaines de suite']],
    ['Développer mon activité', CATS[2], ['Écrire mon offre en une phrase', 'La présenter à 5 personnes', 'Noter ma première commande']],
    ['Mettre de l’argent de côté', CATS[3], ['Fixer un petit montant par semaine', 'Le mettre à part dès réception', 'Faire le point à la fin du mois']]];
  const svg = (bg, art) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 220"><rect width="400" height="220" fill="${bg}"/><circle cx="320" cy="60" r="34" fill="#F2D36B"/><path d="M0 185Q110 145 220 180T400 170V220H0Z" fill="#ffffff22"/><g fill="none" stroke="#FFF8E7" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">${art}</g></svg>`);
  const ART = [
    svg('#4B2378', '<path d="M90 180V110l70-50 70 50v70M140 180v-40h40v40"/><path d="M280 160c-25-18-32-30-32-40a16 16 0 0 1 32-6 16 16 0 0 1 32 6c0 10-7 22-32 40Z"/>'),
    svg('#1F4E66', '<rect x="100" y="90" width="170" height="90" rx="12"/><path d="M155 90V68h60v22M100 128h170"/>'),
    svg('#1F5C45', '<ellipse cx="140" cy="100" rx="45" ry="16"/><path d="M95 100v60c0 22 90 22 90 0v-60M95 130c0 22 90 22 90 0M225 175l40-45 25 20 45-60m-30 0h30v30"/>'),
    svg('#8A3B2E', '<path d="M50 120h70l25-55 40 105 28-65 17 15h90"/>'),
    svg('#6A2C70', '<path d="M110 175l20-55 100-70 30 40-95 75ZM205 68l30 40M280 150v30M265 165h30M70 70v30M55 85h30"/>')];
  const WORDS = ['Un petit pas fait aujourd’hui vaut mieux qu’un grand pas remis à demain.','Le baobab grandit sans bruit. Toi aussi.','Ce que tu arroses avec constance finit par porter.','Avance à ton rythme, mais reste fidèle à ta direction.','Tu as le droit de recommencer autant de fois qu’il le faut.','Des racines profondes, puis des branches hautes.','Choisis une seule étape et termine-la.','Ta paix compte autant que tes résultats.','Ce qui est écrit clairement devient plus facile à commencer.','Célèbre le chemin parcouru avant de regarder ce qui reste.','La discipline est une douceur que tu offres à la femme ou à l’homme de demain.','Dire non à une distraction, c’est dire oui à ton élan.','Même à l’ombre, les racines travaillent.','Aujourd’hui, fais simple et fais vrai.'];
  let root, S, filter = 'Tous', locked = false, word = 0, fails = 0, wait = 0, pop = null, client = null;

  const $ = s => root.querySelector(s);
  const now = () => new Date().toISOString();
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const okId = v => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v) ? v : uuid();
  const okImg = v => /^(https?:\/\/|data:image\/(jpeg|png|webp);base64,)/i.test(v || '') ? v : '';

  // Nettoie toute donnée lue (stockage, import, cloud)
  function clean(d) {
    if (!d || !Array.isArray(d.goals)) throw Error('format');
    return { theme: d.theme === 'dark' ? 'dark' : 'light',
      deletedGoals: [].concat(d.deletedGoals || []), deletedSteps: [].concat(d.deletedSteps || []),
      goals: d.goals.map(g => ({ id: okId(g.id), title: String(g.title || 'Sans titre'), category: CATS.includes(g.category) ? g.category : OLD[g.category] || CATS[0], action: String(g.action || ''), cover: okImg(g.cover), updated_at: g.updated_at || now(),
        steps: (g.steps || []).map(s => ({ id: okId(s.id), label: String(s.label || ''), completed: !!s.completed, updated_at: s.updated_at || now() })) })) };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
    catch { toast('Mémoire pleine : retire une image ou télécharge une copie.'); return false; }
  }
  function toast(t) {
    const el = $('.bvb-toast'); el.textContent = t; el.hidden = false;
    clearTimeout(el.t); el.t = setTimeout(() => el.hidden = true, 3500);
  }
  const pct = steps => steps.length ? Math.round(steps.filter(s => s.completed).length * 100 / steps.length) : 0;

  // Fenêtre unique pour saisies et confirmations
  function ask(title, html = '', ok = 'Enregistrer') {
    const d = $('dialog');
    d.innerHTML = `<form method="dialog"><h2>${title}</h2>${html}<div class="bvb-row"><button class="bvb-main" value="ok">${ok}</button><button value="no" formnovalidate>Annuler</button></div></form>`;
    d.returnValue = ''; d.showModal();
    return new Promise(res => d.onclose = () => res(d.returnValue === 'ok' ? Object.fromEntries([...d.querySelectorAll('[name]')].map(i => [i.name, i.type === 'file' ? i.files[0] : i.value.trim()])) : null));
  }
  const pinField = (n, l) => `<label>${l}<input name="${n}" type="password" inputmode="numeric" pattern="[0-9]{4,6}" maxlength="6" autocomplete="off" required></label>`;

  async function hash(pin, salt) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  const pinData = () => { try { return JSON.parse(localStorage.getItem(PIN)); } catch { return null; } };
  async function checkPin(pin) {
    if (Date.now() < wait) { toast('Trop d’essais. Patiente 30 secondes.'); return false; }
    const p = pinData();
    if (await hash(pin, p.salt) === p.hash) { fails = 0; return true; }
    if (++fails >= 5) { wait = Date.now() + 30000; fails = 0; }
    toast('Code incorrect.'); return false;
  }
  async function managePin() {
    if (!crypto.subtle) return toast('Le code PIN nécessite une adresse sécurisée (https).');
    const has = pinData();
    const v = await ask(has ? 'Modifier le code' : 'Protéger mon tableau', (has ? pinField('old', 'Code actuel') : '') + pinField('a', 'Nouveau code (4 à 6 chiffres)') + pinField('b', 'Confirmer'));
    if (!v || (has && !await checkPin(v.old))) return;
    if (v.a !== v.b) return toast('Les deux codes sont différents.');
    const salt = uuid();
    localStorage.setItem(PIN, JSON.stringify({ salt, hash: await hash(v.a, salt) }));
    render(); toast('Code enregistré.');
  }

  async function shrink(file) {
    const img = await createImageBitmap(file), r = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = img.width * r; c.height = img.height * r;
    const x = c.getContext('2d'); x.fillStyle = '#FAF7F2'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .72);
  }
  const isGal = u => /choix-\d\d\.jpg$/.test(u);
  const pick = (e => {
    const b = e.target.closest('[data-gal]'); if (!b) return;
    const form = b.closest('form');
    form.querySelectorAll('[data-gal]').forEach(x => { x.style.borderColor = x === b ? '#C9A227' : 'transparent'; x.setAttribute('aria-pressed', x === b); });
    form.querySelector('[name=gal]').value = b.dataset.gal;
  });
  async function editGoal(g) {
    const v = await ask(g ? 'Modifier l’objectif' : 'Nouvel objectif',
      `<label>Mon objectif<input name="title" maxlength="90" required value="${esc(g?.title || '')}"></label>
       <label>Mon action du jour<input name="action" maxlength="120" placeholder="Ex. : appeler un client" value="${esc(g?.action || '')}"></label>
       <label>Domaine<select name="category">${CATS.map(c => `<option ${c === (g?.category || filter) ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
       <label>Image depuis le téléphone<input name="file" type="file" accept="image/*"></label>
       <label>Ou adresse de l’image (https)<input name="url" type="url" value="${esc(g?.cover?.startsWith('http') && !isGal(g.cover) ? g.cover : '')}"></label>
       <details><summary>Ou choisir une image proposée</summary><input type="hidden" name="gal"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px">${Array.from({ length: 14 }, (_, i) => `<button type="button" data-gal="choix-${String(i + 1).padStart(2, '0')}.jpg" aria-label="Image ${i + 1}" aria-pressed="false" style="padding:0;border-radius:12px;overflow:hidden;aspect-ratio:1;border:3px solid transparent"><img src="choix-${String(i + 1).padStart(2, '0')}.jpg" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover"></button>`).join('')}</div></details>
       ${g?.cover ? '<label>Image actuelle<select name="keep"><option value="1">La garder</option><option value="">La retirer</option></select></label>' : ''}`);
    if (!v) return;
    let cover = g?.cover || '';
    if (v.keep === '' || (cover.startsWith('http') && !isGal(cover) && !v.url)) cover = '';
    if (v.url) cover = okImg(v.url);
    if (v.gal) cover = new URL(v.gal, location.href).href;
    if (v.file) try { cover = await shrink(v.file); } catch { toast('Image illisible. Essaie un JPG ou un PNG.'); }
    const data = { action: v.action || '', title: v.title || 'Sans titre', category: v.category, cover, updated_at: now() };
    const before = JSON.stringify(S);
    if (g) Object.assign(g, data); else S.goals.push({ id: uuid(), steps: [], ...data });
    if (!save()) S = JSON.parse(before);
    filter = 'Tous'; render();
  }

  function rings(p) {
    return `<svg class="bvb-rings" viewBox="0 0 200 200" role="img" aria-label="Progression globale ${p} %">${[92, 78, 64].map((r, i) => {
      const len = 2 * Math.PI * r, part = Math.max(0, Math.min(1, p / 100 * 3 - (2 - i)));
      return `<circle cx="100" cy="100" r="${r}" stroke="#ffffff22"/><circle cx="100" cy="100" r="${r}" stroke="#C9A227" stroke-opacity="${part ? 1 : 0}" stroke-dasharray="${len * part} ${len}"/>`;
    }).join('')}<text x="100" y="112" text-anchor="middle">${p} %</text></svg>`;
  }
  function card(g) {
    const p = pct(g.steps), done = g.steps.length && p === 100;
    return `<article class="bvb-card ${done ? 'bvb-done' : ''} ${pop === g.id ? 'bvb-pop' : ''}" data-g="${g.id}">
      <div class="bvb-cover${g.cover ? ' bvb-photo' : ''}">${g.cover ? `<img src="${esc(g.cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<img src="${ART[[0, 3, 1, 2, 0, 4, 1][CATS.indexOf(g.category)] || 0]}" alt="">`}</div>
      <div class="bvb-body"><img src="etape${p >= 100 ? 4 : p >= 60 ? 3 : p >= 30 ? 2 : 1}.jpg" alt="Mon baobab" style="float:right;width:56px;height:68px;object-fit:cover;border-radius:28px 28px 8px 8px;margin-left:10px"><h3>${esc(g.title)}</h3><div class="bvb-cat">${esc(g.category)}</div>${g.action ? `<p><b>Mon action du jour :</b> ${esc(g.action)}</p>` : ''}
      <div class="bvb-bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>
      <p>${done ? '✦ Objectif accompli. Savoure.' : g.steps.length ? p + ' % accompli' : 'Ajoute ta première étape.'}</p>
      ${g.steps.map(s => `<div class="bvb-step" data-s="${s.id}"><label><input type="checkbox" ${s.completed ? 'checked' : ''}><span>${esc(s.label)}</span></label><button class="bvb-x" data-a="delStep" aria-label="Supprimer l’étape ${esc(s.label)}">✕</button></div>`).join('')}
      <div class="bvb-add"><input placeholder="Nouvelle étape" aria-label="Nouvelle étape" maxlength="120"><button data-a="addStep">Ajouter</button></div>
      <div class="bvb-row"><button data-a="edit">Modifier</button><button data-a="del">Supprimer</button></div></div></article>`;
  }

  function render() {
    root.classList.toggle('bvb-dark', S.theme === 'dark');
    const has = !!pinData(), list = S.goals.filter(g => filter === 'Tous' || g.category === filter);
    $('[data-a=theme]').textContent = S.theme === 'dark' ? 'Mode ivoire' : 'Mode sombre';
    $('[data-a=pin]').textContent = has ? 'Modifier le code' : 'Créer un code';
    $('[data-a=pin]').hidden = locked; $('[data-a=lock]').hidden = !has || locked;
    $('.bvb-gauge').innerHTML = locked ? '' : rings(pct(S.goals.flatMap(g => g.steps)));
    $('.bvb-data').hidden = locked;
    $('.bvb-board').innerHTML = locked
      ? `<div class="bvb-empty"><h2>Ton tableau est verrouillé</h2><p>Tes rêves restent à l’abri des regards.</p><button class="bvb-main" data-a="unlock">Déverrouiller</button></div>`
      : `<nav class="bvb-filters" aria-label="Domaines">${['Tous', ...CATS].map(c => `<button data-a="filter" data-c="${esc(c)}" aria-pressed="${c === filter}">${esc(c)}</button>`).join('')}</nav>
         <button class="bvb-main" data-a="new">+ Ajouter une image</button>
         <div class="bvb-grid">${list.map(card).join('')}</div>
         ${list.length ? '' : `<div class="bvb-empty"><img src="baobab-hero.jpg" alt="" style="width:150px;height:150px;object-fit:cover;border-radius:50%;border:3px solid #C9A227"><h2>Une page à toi</h2><p>Que veux-tu voir grandir en 2027 ?</p>${S.goals.length ? '' : '<p>Commence avec un exemple :</p>' + EX.map((x, i) => `<p><button data-a="ex" data-i="${i}">＋ ${esc(x[0])}</button></p>`).join('')}</div>`}`;
    pop = null;
  }

  async function act(e) {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, card = b.closest('[data-g]'), g = card && S.goals.find(x => x.id === card.dataset.g);
    if (a === 'theme') { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); }
    else if (a === 'next') { word = (word + 1) % WORDS.length; $('.bvb-word p').textContent = WORDS[word]; return; }
    else if (a === 'copy') { try { await navigator.clipboard.writeText(WORDS[word]); toast('Mot copié.'); } catch { toast('Copie impossible : appuie longuement sur le texte.'); } return; }
    else if (a === 'pin') return managePin();
    else if (a === 'lock') locked = true;
    else if (a === 'unlock') {
      const v = await ask('Mon code', pinField('p', 'Code PIN'), 'Déverrouiller');
      if (!v || !await checkPin(v.p)) return; locked = false;
    }
    else if (locked) return;
    else if (a === 'filter') filter = b.dataset.c;
    else if (a === 'new') return editGoal();
    else if (a === 'ex') {
      const [title, category, steps] = EX[b.dataset.i];
      S.goals.push({ id: uuid(), title, category, cover: '', updated_at: now(), steps: steps.map(label => ({ id: uuid(), label, completed: false, updated_at: now() })) });
      filter = 'Tous'; save();
    }
    else if (a === 'edit') return editGoal(g);
    else if (a === 'del') {
      if (!await ask('Supprimer cet objectif ?', '<p>Ses étapes seront aussi supprimées.</p>', 'Supprimer')) return;
      S.deletedGoals.push(g.id); S.goals = S.goals.filter(x => x !== g); save();
    }
    else if (a === 'addStep') {
      const label = card.querySelector('.bvb-add input').value.trim(); if (!label) return;
      g.steps.push({ id: uuid(), label, completed: false, updated_at: now() }); save(); render();
      return $(`[data-g="${g.id}"] .bvb-add input`)?.focus();
    }
    else if (a === 'delStep') {
      const id = b.closest('[data-s]').dataset.s;
      S.deletedSteps.push(id); g.steps = g.steps.filter(s => s.id !== id); save();
    }
    else if (a === 'export') {
      const l = document.createElement('a');
      l.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }));
      l.download = 'vision-board-2027.json'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 1000); return;
    }
    else if (a === 'reset') {
      if (!await ask('Tout réinitialiser ?', '<p>Tous les objectifs de cet appareil seront effacés. Télécharge une copie d’abord si tu veux les garder.</p>', 'Tout effacer')) return;
      S = clean({ goals: [], theme: S.theme }); save();
    }
    render();
  }

  async function change(e) {
    const t = e.target;
    if (t.matches('.bvb-step input')) {
      const g = S.goals.find(x => x.id === t.closest('[data-g]').dataset.g), id = t.closest('[data-s]').dataset.s;
      const s = g.steps.find(x => x.id === id);
      s.completed = t.checked; s.updated_at = now(); save();
      if (pct(g.steps) === 100) { pop = g.id; toast('Bravo, objectif accompli !'); }
      render(); $(`[data-s="${id}"] input`)?.focus({ preventScroll: true });
    }
    if (t.matches('.bvb-import') && t.files[0]) {
      try {
        const d = clean(JSON.parse(await t.files[0].text()));
        if (await ask('Restaurer cette copie ?', `<p>${d.goals.length} objectif(s) remplaceront ton tableau actuel.</p>`, 'Importer')) { const old = S; S = d; if (!save()) S = old; render(); }
      } catch { toast('Ce fichier n’est pas une copie du Vision Board.'); }
      t.value = '';
    }
  }

  /* ===== ADAPTATEUR SUPABASE =====
     Dans l'application : BaobabVisionBoard.useSupabase(supabaseClient)
     puis, utilisateur connecté : await BaobabVisionBoard.pullFromSupabase(user.id)
                                  await BaobabVisionBoard.syncWithSupabase(user.id)
     Toujours « pull » avant « sync ». La version la plus récente gagne.
     Limite V1 : une suppression faite sur un autre appareil n'est pas répercutée. */
  const run = async q => { const { data, error } = await q; if (error) throw error; return data; };
  async function pullFromSupabase(userId) {
    if (!client) throw Error('Supabase non branché');
    const goals = await run(client.from('vision_board_goals').select('*').eq('user_id', userId).order('position'));
    const steps = await run(client.from('vision_board_steps').select('*').eq('user_id', userId).order('position'));
    for (const r of goals) {
      if (S.deletedGoals.includes(r.id)) continue;
      let g = S.goals.find(x => x.id === r.id);
      const data = { title: r.title, category: r.category, cover: r.cover_image, updated_at: r.updated_at };
      if (!g) S.goals.push(g = { id: r.id, steps: [], ...data });
      else if (Date.parse(r.updated_at) > Date.parse(g.updated_at)) Object.assign(g, data);
    }
    for (const r of steps) {
      const g = S.goals.find(x => x.id === r.goal_id);
      if (!g || S.deletedSteps.includes(r.id)) continue;
      const s = g.steps.find(x => x.id === r.id), data = { label: r.label, completed: r.completed, updated_at: r.updated_at };
      if (!s) g.steps.push({ id: r.id, ...data });
      else if (Date.parse(r.updated_at) > Date.parse(s.updated_at)) Object.assign(s, data);
    }
    S = clean(S); save(); render();
  }
  async function syncWithSupabase(userId) {
    if (!client) throw Error('Supabase non branché');
    const goals = S.goals.map((g, position) => ({ id: g.id, user_id: userId, title: g.title, category: g.category, cover_image: g.cover || null, position, updated_at: g.updated_at }));
    const steps = S.goals.flatMap(g => g.steps.map((s, position) => ({ id: s.id, goal_id: g.id, user_id: userId, label: s.label, completed: s.completed, position, updated_at: s.updated_at })));
    if (goals.length) await run(client.from('vision_board_goals').upsert(goals));
    if (steps.length) await run(client.from('vision_board_steps').upsert(steps));
    for (const [table, key] of [['vision_board_steps', 'deletedSteps'], ['vision_board_goals', 'deletedGoals']])
      if (S[key].length) { await run(client.from(table).delete().in('id', S[key]).eq('user_id', userId)); S[key] = []; }
    save();
  }

  function mount(el) {
    root = el; root.className = 'bvb-root';
    root.innerHTML = `<header class="bvb-hero"><div class="bvb-wrap"><div class="bvb-top"><button data-a="theme"></button><button data-a="pin"></button><button data-a="lock">Verrouiller</button></div>
      <div class="bvb-head"><div><h1>Ma vision 2027</h1><p>Grandir en profondeur. S’élever avec force.</p></div><div class="bvb-gauge"></div></div></div></header>
      <main class="bvb-wrap"><section class="bvb-word"><h2>Le petit mot du jour</h2><p aria-live="polite"></p><button data-a="next">Suivant</button> <button data-a="copy">Copier</button></section>
      <div class="bvb-board"></div>
      <footer class="bvb-data"><h2>Mes données</h2><div class="bvb-row"><button data-a="export">Télécharger une copie</button><label class="bvb-file">Restaurer une copie<input class="bvb-import" type="file" accept=".json,application/json"></label><button data-a="reset">Réinitialiser</button></div></footer></main>
      <dialog></dialog><div class="bvb-toast" role="status" hidden></div>`;
    try { S = clean(JSON.parse(localStorage.getItem(KEY)) || { goals: [] }); }
    catch {
      try { localStorage.setItem(KEY + '_secours', localStorage.getItem(KEY)); } catch {}
      S = clean({ goals: [] });
    }
    locked = !!pinData();
    const t = new Date();
    word = Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5) % WORDS.length;
    $('.bvb-word p').textContent = WORDS[word];
    root.addEventListener('click', act);
    root.addEventListener('click', pick);
    root.addEventListener('change', change);
    root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.bvb-add input')) e.target.nextElementSibling.click(); });
    render();
  }

  return { mount, lock() { if (pinData()) { locked = true; render(); } }, useSupabase(c) { client = c; }, syncWithSupabase, pullFromSupabase };
})();


(()=>{let host=null;
function close(){if(host)host.style.display="none";document.body.style.overflow=""}
function open(){if(!host){host=document.createElement("div");host.style.cssText="position:fixed;inset:0;z-index:50;overflow:auto;background:#FAF7F2";const sh=host.attachShadow({mode:"open"});sh.innerHTML='<link rel="stylesheet" href="vision.css"><button class="vb-back">← Retour à mon carnet</button><div></div>';document.body.appendChild(host);sh.querySelector(".vb-back").onclick=()=>history.back();BaobabVisionBoard.mount(sh.querySelector("div"))}
host.style.display="block";document.body.style.overflow="hidden";history.pushState({vb:1},"")}
addEventListener("popstate",close);
document.addEventListener("click",e=>{if(e.target.closest("#vbopen"))open()});})();
