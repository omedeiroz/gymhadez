{
// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const part = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(part).join('') : v === false || v == null ? '' : esc(v);
const html = (t, ...v) => new Raw(t.reduce((a, s, i) => a + part(v[i - 1]) + s));
const num = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };
const fmt = (v, d = 1) => v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: d });
const raw = v => v == null ? '' : String(v).replace('.', ',');
const day = t => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
const clock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
const norm = s => String(s).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const P = {
  play: 'M7 4l13 8-13 8z', list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01', chart: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  check: 'M5 13l5 5L20 7', back: 'M15 5l-7 7 7 7', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', x: 'M6 6l12 12M18 6L6 18', more: 'M5 12h.01M12 12h.01M19 12h.01'
};
const ico = n => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const plate = (inner = '') => html`<svg class="plate" viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="148" fill="#17171a"/><circle cx="150" cy="150" r="138" fill="#2a2a2f"/><circle cx="150" cy="150" r="118" fill="#17171a"/><circle cx="150" cy="150" r="112" fill="none" stroke="#ffc917" stroke-width="5"/><path d="M44 110A113 113 0 01110 44" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/><circle cx="150" cy="150" r="66" fill="#d9d4cf"/><circle cx="150" cy="150" r="56" fill="#f1eeeb"/>${inner}</svg>`;

// ---------- estado ----------
const PREVIEW = !/(^localhost$|^127\.|github\.io$)/.test(location.hostname);
let user = Auth.current(), d = user ? Store.load(user.id) : null;
let view = d?.active ? 'treino' : 'home', arg = null, authMode = Auth.hasUsers() ? 'entrar' : 'criar', mini = false, warned = false;
const save = () => { if (user && !Store.save(user.id, d) && !warned) { warned = true; toast('O armazenamento está bloqueado: os dados somem ao fechar.'); } };
const ficha = id => d.fichas.find(f => f.id === id);
const weight = () => [...d.weights].sort((a, b) => a.t - b.t).at(-1)?.kg ?? null;
const sessions = () => [...d.sessions].sort((a, b) => b.start - a.start);
const volume = s => s.ex.reduce((a, x) => a + x.sets.reduce((b, y) => b + (+y.kg || 0) * (+y.reps || 0), 0), 0);
const nsets = s => s.ex.reduce((a, x) => a + x.sets.length, 0);
const lastOf = name => { for (const s of sessions()) { const x = s.ex.find(x => norm(x.name) === norm(name) && x.sets.length); if (x) return x; } return null; };
const nextFicha = () => { const l = sessions().find(s => ficha(s.fid)); return l ? d.fichas[(d.fichas.findIndex(f => f.id === l.fid) + 1) % d.fichas.length] : d.fichas[0]; };

// ---------- avisos e diálogos ----------
let toastT;
function toast(msg, btn, fn) {
  const t = $('#toast'); clearTimeout(toastT); t.textContent = msg;
  if (btn) { const b = document.createElement('button'); b.textContent = btn; b.onclick = () => { t.textContent = ''; fn(); }; t.append(b); }
  toastT = setTimeout(() => t.textContent = '', btn ? 9000 : 3500);
}
const sheet = $('#sheet');
const open = h => { sheet.innerHTML = h; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; };
const close = () => sheet.open && sheet.close();
let onYes;
function ask(title, text, yes, fn) {
  onYes = fn;
  open(html`<div class="stack"><h2>${title}</h2><p>${text}</p><button class="red" data-a="yes">${yes}</button><button data-a="close">Cancelar</button></div>`);
}

// ---------- telas ----------
const V = {
  auth() {
    const novo = authMode === 'criar', reset = authMode === 'senha';
    return html`<header class="hero">${plate()}<div class="txt"><h1>GymHadez</h1><p>Suas fichas, cargas e o descanso no tempo certo.</p></div></header>
    <form class="pad" data-f="auth"><h2>${novo ? 'Criar conta' : reset ? 'Definir nova senha' : 'Entrar'}</h2>
      ${novo && html`<label>Nome<input id="a-name" name="name" autocomplete="given-name" required maxlength="40"></label>`}
      <label>E-mail<input id="a-mail" name="email" type="email" autocomplete="username" required></label>
      <label>${reset ? 'Nova senha' : 'Senha'}<input id="a-pass" name="pass" type="password" autocomplete="${novo || reset ? 'new-password' : 'current-password'}" required minlength="6"></label>
      <p class="err" role="alert"></p>
      <button class="go">${novo ? 'Criar conta' : reset ? 'Salvar e entrar' : 'Entrar'}</button>
      <button type="button" class="link" data-a="mode" data-m="${novo ? 'entrar' : 'criar'}">${novo ? 'Já tenho conta' : 'Criar uma conta nova'}</button>
      ${!novo && !reset && html`<button type="button" class="link" data-a="mode" data-m="senha">Esqueci a senha</button>`}
      <small>${PREVIEW ? 'Esta é uma prévia: o que você salvar aqui não vai para o app instalado.' : 'Por enquanto a conta e os treinos ficam só neste aparelho. Faça backup em Perfil.'}</small>
    </form>`;
  },
  medidas: () => html`<header class="hero">${plate()}<div class="txt"><h1>Oi, ${user.name}</h1><p>Falta só registrar suas medidas.</p></div></header>
    <form class="pad" data-f="medidas"><div class="two"><label>Altura (cm)<input id="m-h" name="height" inputmode="decimal" required placeholder="175"></label><label>Peso (kg)<input id="m-w" name="kg" inputmode="decimal" required placeholder="75,5"></label></div>
    <label>Meta de peso (kg, opcional)<input id="m-g" name="goal" inputmode="decimal"></label><p class="err" role="alert"></p><button class="go">Salvar e continuar</button></form>`,

  home() {
    const now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7);
    const days = [...'STQQSSD'].map((l, i) => { const a = new Date(mon); a.setDate(a.getDate() + i); return { l, on: d.sessions.some(s => new Date(s.start).toDateString() === a.toDateString()), now: a.toDateString() === now.toDateString() }; });
    const n = d.sessions.filter(s => s.start >= +mon).length, f = nextFicha(), rec = sessions().slice(0, 3);
    return html`<header class="hero">${plate(html`<text x="150" y="158" text-anchor="middle" font-size="54" font-weight="850" fill="#17171a">${n}</text><text x="150" y="180" text-anchor="middle" font-size="16" font-weight="700" fill="#17171a">na semana</text>`)}
      <div class="txt"><p>${f ? 'Próximo treino' : `Oi, ${user.name}`}</p><h1>${f ? f.name : 'Monte sua primeira ficha'}</h1>${f && html`<p>${pl(f.ex.length, 'exercício', 'exercícios')}, ${pl(f.ex.reduce((a, x) => a + x.sets, 0), 'série', 'séries')}</p>`}</div>
      ${f ? html`<button class="go" data-a="start" data-id="${f.id}">Iniciar treino</button>` : html`<button class="go" data-a="newFicha">Criar ficha</button>`}</header>
    <div class="pad stack"><h2>Esta semana</h2><div class="week">${days.map(x => html`<div class="${x.on ? 'on' : ''} ${x.now ? 'now' : ''}"><i></i>${x.l}</div>`)}</div></div>
    ${!f && html`<div class="pad"><div class="empty"><h3>Sem ideia por onde começar?</h3><p>Carregue um modelo ABC com três fichas prontas e troque os exercícios pelos seus.</p><button class="dark" data-a="abc">Usar modelo ABC</button></div></div>`}
    ${d.fichas.length > 1 && html`<div class="pad stack"><h2>Treinar outra ficha</h2><ul class="list">${d.fichas.filter(x => x !== f).map(x => html`<li><div class="grow item"><b>${x.name}</b><small>${pl(x.ex.length, 'exercício', 'exercícios')}</small></div><button data-a="start" data-id="${x.id}">Iniciar</button></li>`)}</ul></div>`}
    ${rec.length > 0 && html`<div class="pad stack"><h2>Últimos treinos</h2>${hist(rec)}</div>`}`;
  },

  fichas: () => html`<div class="head"><h1>Fichas</h1></div><div class="pad stack" style="padding-top:0">
    ${d.fichas.length ? html`<ul class="list">${d.fichas.map(f => html`<li><button class="item" data-a="go" data-v="ficha" data-id="${f.id}"><b>${f.name}</b><small>${f.ex.map(x => x.name).join(', ') || 'Sem exercícios ainda'}</small></button></li>`)}</ul>` : html`<div class="empty"><h3>Nenhuma ficha ainda</h3><p>Crie a sua do zero ou parta de um modelo.</p><button class="dark" data-a="abc">Usar modelo ABC</button></div>`}
    <button class="go" data-a="newFicha">Nova ficha</button></div>`,

  ficha() {
    const f = ficha(arg); if (!f) return V.fichas();
    return html`<div class="head"><button class="ico" data-a="go" data-v="fichas" aria-label="Voltar">${ico('back')}</button><h1 style="font-size:26px">${f.name}</h1><button class="ico" data-a="fichaMenu" data-id="${f.id}" aria-label="Opções da ficha">${ico('more')}</button></div>
    <div class="pad stack" style="padding-top:0">${f.ex.length ? html`<ul class="list">${f.ex.map((x, i) => html`<li><button class="item" data-a="editEx" data-i="${i}"><b>${x.name}</b><small>${x.sets} × ${x.reps}${x.kg != null && `, ${fmt(x.kg, 2)} kg`}, descanso ${x.rest} s${x.gear && `. ${x.gear}`}</small></button>
      <button class="ico" data-a="move" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Subir ${x.name}">${ico('up')}</button><button class="ico" data-a="move" data-i="${i}" data-d="1" ${i < f.ex.length - 1 ? '' : 'disabled'} aria-label="Descer ${x.name}">${ico('down')}</button></li>`)}</ul>` : html`<div class="empty"><p>Adicione os exercícios na ordem em que você faz.</p></div>`}
    <button class="dark" data-a="pick">Adicionar exercício</button>${f.ex.length > 0 && html`<button class="go" data-a="start" data-id="${f.id}">Iniciar treino</button>`}</div>`;
  },

  treino() {
    const a = d.active; if (!a) { view = 'home'; return V.home(); }
    return html`<div class="bar"><div class="grow"><b>${a.name}</b><small id="elapsed"></small></div><button class="dark" data-a="finish">Finalizar</button><i id="prog"></i></div>
    ${a.ex.map((x, i) => { const l = lastOf(x.name); return html`<section class="ex"><div class="row"><div class="grow"><h2>${x.name}</h2><p class="mut">Meta ${x.target}${x.gear && `. ${x.gear}`}</p></div><button class="ico" data-a="manualRest" data-x="${i}" aria-label="Descansar ${x.rest} segundos"><b>${x.rest}s</b></button></div>
      ${x.note && html`<p class="note">${x.note}</p>`}${l && html`<small>Última vez: ${l.sets.map(s => `${s.kg != null ? fmt(s.kg, 2) + ' kg × ' : ''}${s.reps ?? '–'}`).join(', ')}</small>`}
      <div class="set h"><span></span><span style="text-align:center">kg</span><span style="text-align:center">reps</span><span></span></div>
      ${x.sets.map((s, j) => html`<div class="set ${s.done ? 'done' : ''}" id="s-${i}-${j}"><span>${j + 1}</span><input id="k-${i}-${j}" data-in="kg" data-x="${i}" data-s="${j}" inputmode="decimal" value="${raw(s.kg)}" aria-label="Carga da série ${j + 1}, ${x.name}"><input id="r-${i}-${j}" data-in="reps" data-x="${i}" data-s="${j}" inputmode="numeric" value="${raw(s.reps)}" aria-label="Repetições da série ${j + 1}, ${x.name}"><button class="ok" data-a="done" data-x="${i}" data-s="${j}" aria-pressed="${!!s.done}" aria-label="Série ${j + 1} feita">${ico('check')}</button></div>`)}
      <div class="row"><button class="sm grow" data-a="addSet" data-x="${i}">Mais uma série</button><button class="sm grow" data-a="delSet" data-x="${i}" ${x.sets.length > 1 ? '' : 'disabled'}>Tirar série</button></div></section>`; })}
    <div class="pad stack"><button data-a="pick">Adicionar exercício neste treino</button><button class="go" data-a="finish">Finalizar treino</button><button class="link" data-a="discard">Descartar treino</button></div>`;
  },

  progresso() {
    const names = [...new Map(d.sessions.flatMap(s => s.ex.filter(x => x.sets.some(y => y.kg)).map(x => [norm(x.name), x.name]))).values()].sort((a, b) => a.localeCompare(b));
    const sel = names.find(n => norm(n) === norm(arg || '')) || names[0];
    const ws = [...d.weights].sort((a, b) => a.t - b.t), ex = sel ? sessions().reverse().flatMap(s => { const k = s.ex.filter(x => norm(x.name) === norm(sel)).flatMap(x => x.sets.map(y => +y.kg || 0)); return k.length ? [{ t: s.start, v: Math.max(...k) }] : []; }) : [];
    const all = sessions();
    return html`<div class="head"><h1>Progresso</h1></div>
    <div class="pad stack" style="padding-top:0"><div class="nums"><div><span class="big">${all.length}</span><small>treinos</small></div><div><span class="big">${fmt(all.reduce((a, s) => a + volume(s), 0) / 1000)} t</span><small>levantadas</small></div><div><span class="big">${weight() == null ? '–' : fmt(weight())}</span><small>kg hoje</small></div></div></div>
    <div class="pad stack"><div class="row"><h2 class="grow">Peso corporal</h2><button class="sm" data-a="logWeight">Registrar peso</button></div>${chart(ws.map(w => ({ t: w.t, v: w.kg })))}${ws.length > 0 && html`<button class="link" data-a="weights">Ver registros</button>`}</div>
    <div class="pad stack"><h2>Carga máxima por exercício</h2>${sel ? html`<label>Exercício<select id="p-ex" data-c="selEx">${names.map(n => html`<option ${n === sel ? 'selected' : ''}>${n}</option>`)}</select></label>${chart(ex)}` : html`<p class="mut">Aparece depois do primeiro treino com carga.</p>`}</div>
    <div class="pad stack"><h2>Histórico</h2>${all.length ? hist(all.slice(0, 100)) : html`<p class="mut">Nenhum treino finalizado ainda.</p>`}</div>`;
  },

  perfil() {
    const p = d.profile, w = weight(), imc = w && p.height ? w / (p.height / 100) ** 2 : null;
    return html`<div class="head"><h1>Perfil</h1></div><div class="pad stack" style="padding-top:0"><div class="nums"><div><span class="big">${fmt(p.height) || '–'}</span><small>cm de altura</small></div><div><span class="big">${fmt(w) || '–'}</span><small>kg${p.goal != null && `, meta ${fmt(p.goal)}`}</small></div><div><span class="big">${fmt(imc) || '–'}</span><small>IMC</small></div></div></div>
    <form class="pad" data-f="perfil"><label>Nome<input id="f-name" name="name" required maxlength="40" value="${user.name}"></label>
      <div class="two"><label>Altura (cm)<input id="f-h" name="height" inputmode="decimal" value="${raw(p.height)}"></label><label>Peso (kg)<input id="f-w" name="kg" inputmode="decimal" value="${raw(w)}"></label><label>Meta (kg)<input id="f-g" name="goal" inputmode="decimal" value="${raw(p.goal)}"></label><label>Descanso (s)<input id="f-r" name="rest" inputmode="numeric" value="${p.rest}"></label></div>
      <small>O descanso vale para os próximos exercícios que você adicionar.</small>
      <label>Som no fim do descanso<select id="f-s" name="sound"><option value="1" ${p.sound ? 'selected' : ''}>Ligado</option><option value="" ${p.sound ? '' : 'selected'}>Desligado</option></select></label><p class="err" role="alert"></p><button class="go">Salvar</button></form>
    <div class="pad stack"><h2>Backup</h2><p class="mut">Seus dados ficam só neste aparelho. Guarde uma cópia no Arquivos ou no iCloud de vez em quando.</p>${PREVIEW ? html`<p>Disponível no app instalado.</p>` : html`<button class="dark" data-a="export">Salvar backup</button><button data-a="import">Restaurar backup</button><input type="file" id="file" accept=".json,application/json" hidden>`}</div>
    <div class="pad stack"><h2>Conta</h2><p class="mut">${user.email}</p><button data-a="logout">Sair</button><button class="link" data-a="delAcc">Excluir conta e dados</button><small>Versão ${APP_VERSION}</small></div>`;
  }
};
const hist = l => html`<ul class="list">${l.map(s => html`<li><button class="item" data-a="sess" data-id="${s.id}"><b>${s.name}</b><small>${day(s.start)}, ${Math.max(1, Math.round((s.end - s.start) / 60000))} min, ${pl(nsets(s), 'série', 'séries')}, ${fmt(volume(s), 0)} kg</small></button></li>`)}</ul>`;
function chart(pts) {
  if (!pts.length) return html`<p class="mut">Nenhum registro ainda.</p>`;
  const W = Math.min(innerWidth, 720) - 32, H = 190, T = 30, B = 30, vs = pts.map(p => p.v), lo = Math.min(...vs), hi = Math.max(...vs), t0 = pts[0].t, t1 = pts.at(-1).t;
  const x = p => t1 === t0 ? W / 2 : 14 + (p.t - t0) / (t1 - t0) * (W - 28), y = p => hi === lo ? H / 2 : T + (hi - p.v) / (hi - lo) * (H - T - B);
  const e = pts.at(-1), q = pts[0], an = p => x(p) < 40 ? 'start' : x(p) > W - 40 ? 'end' : 'middle';
  return html`<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="De ${fmt(q.v)} kg em ${day(q.t)} a ${fmt(e.v)} kg em ${day(e.t)}"><line x1="0" x2="${W}" y1="${H - 22}" y2="${H - 22}" stroke="var(--line)"/>
    <polyline points="${pts.map(p => `${x(p).toFixed(1)},${y(p).toFixed(1)}`).join(' ')}" fill="none" stroke="var(--redtx)" stroke-width="3" stroke-linejoin="round"/>${pts.length < 40 && pts.map(p => html`<circle cx="${x(p)}" cy="${y(p)}" r="4" fill="var(--redtx)"/>`)}
    ${pts.length > 1 && html`<text class="v" x="${x(q)}" y="${y(q) - 12}" text-anchor="${an(q)}">${fmt(q.v)}</text><text x="0" y="${H - 4}">${day(q.t)}</text>`}<text class="v" x="${x(e)}" y="${y(e) - 12}" text-anchor="${an(e)}">${fmt(e.v)} kg</text><text x="${W}" y="${H - 4}" text-anchor="end">${day(e.t)}</text></svg>`;
}
const TABS = [['home', 'play', 'Treinar'], ['fichas', 'list', 'Fichas'], ['progresso', 'chart', 'Progresso'], ['perfil', 'user', 'Perfil']];
function draw(top) {
  const v = !user ? 'auth' : d.profile.height == null && !d.weights.length ? 'medidas' : view;
  $('#view').innerHTML = V[v]();
  const nav = $('#tabs'); nav.hidden = ['auth', 'medidas', 'treino'].includes(v);
  nav.innerHTML = html`${TABS.map(([k, i, l]) => html`<button data-a="go" data-v="${k}" ${view === k || k === 'fichas' && view === 'ficha' ? html`aria-current="page"` : ''}>${ico(i)}${l}</button>`)}`;
  if (top) scrollTo(0, 0);
  d?.active ? Awake.on() : Awake.off();
  tick();
}
const go = (v, a = null) => { view = v; arg = a; draw(true); };

// ---------- treino e descanso ----------
const firstNum = s => num(String(s).match(/\d+/)?.[0]);
function toActive(x) {
  const l = lastOf(x.name);
  return { name: x.name, gear: x.gear, note: x.note, rest: x.rest, target: `${x.sets} × ${x.reps}`, sets: Array.from({ length: x.sets }, (_, j) => { const p = l?.sets[Math.min(j, l.sets.length - 1)]; return { kg: p?.kg ?? x.kg ?? null, reps: firstNum(x.reps) ?? p?.reps ?? null, done: 0 }; }) };
}
function startRest(sec) { Sound.unlock(); d.active.rest = { end: Date.now() + sec * 1000, total: sec, rang: false }; mini = false; save(); tick(); }
function stopRest() { if (d?.active) { d.active.rest = null; save(); } tick(); }
function pending() { for (const [i, x] of d.active.ex.entries()) for (const [j, s] of x.sets.entries()) if (!s.done) return { i, j, x, s }; return null; }
function nextSet() { // segue no mesmo exercício; senão, a primeira série que falta
  const k = d.active.cur, x = d.active.ex[k], j = x ? x.sets.findIndex(s => !s.done) : -1;
  return j >= 0 ? { i: k, j, x, s: x.sets[j] } : pending();
}
let shown = '', lastSec;
function tick() {
  const el = $('#rest'), a = user && d?.active;
  if (a && $('#elapsed')) {
    const all = a.ex.flatMap(x => x.sets), dn = all.filter(s => s.done).length;
    $('#elapsed').textContent = `${clock((Date.now() - a.start) / 1000)}, ${dn} de ${all.length} séries`; $('#prog').style.width = `${dn / (all.length || 1) * 100}%`;
  }
  const r = a && view === 'treino' && a.rest;
  if (!r) { el.hidden = true; shown = ''; return; }
  const left = (r.end - Date.now()) / 1000, sec = Math.ceil(left), end = left <= 0;
  if (end && !r.rang) { r.rang = true; save(); if (left > -3) { if (d.profile.sound) Sound.done(); try { navigator.vibrate?.([200, 100, 300]); } catch {} } }
  if (!end && sec <= 3 && sec !== lastSec && d.profile.sound) Sound.beep(660, 0, .09);
  lastSec = sec;
  if (left < -8) { stopRest(); return; }
  const key = `${mini}${end}${r.total}`, n = nextSet();
  if (shown !== key || el.hidden) {
    shown = key; el.hidden = false; el.className = `${mini ? 'mini' : ''} ${end ? 'end' : ''}`;
    const C = 2 * Math.PI * 138;
    el.innerHTML = mini ? html`<button class="big" data-a="restFull" id="rt" aria-label="Abrir descanso"></button><button class="skip" data-a="skip">${end ? 'Fechar' : 'Pular'}</button>`
      : html`<h2>${end ? 'Hora da série' : 'Descanso'}</h2><div class="disc"><svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="148" fill="#17171a"/><circle cx="150" cy="150" r="112" fill="#26262b"/><circle cx="150" cy="150" r="138" fill="none" stroke="#3a3a40" stroke-width="14"/><circle id="ring" cx="150" cy="150" r="138" fill="none" stroke="#ffc917" stroke-width="14" stroke-dasharray="${C}" transform="rotate(-90 150 150)"/></svg><div class="t big" id="rt" style="color:#fff"></div></div>
      <div class="next">${n ? html`<p>Próxima: série ${n.j + 1} de ${n.x.sets.length}</p><b>${n.x.name}</b><p>${[n.s.kg != null && `${fmt(n.s.kg, 2)} kg`, n.s.reps != null && `${n.s.reps} reps`].filter(Boolean).join(' × ')}</p>` : html`<b>Última série feita</b>`}</div>
      <div class="btns">${!end && html`<button data-a="adj" data-n="-15">−15 s</button><button data-a="adj" data-n="15">+15 s</button>`}<button class="go" data-a="skip">${end ? 'Começar série' : 'Pular descanso'}</button>${!end && html`<button data-a="restMini" style="grid-column:1/-1">Ver treino</button>`}</div>`;
  }
  $('#rt').textContent = end ? (mini ? 'Hora da série' : '0:00') : clock(sec);
  const ring = $('#ring'); if (ring) ring.style.strokeDashoffset = 2 * Math.PI * 138 * (1 - Math.max(0, Math.min(1, left / r.total)));
}
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (d?.active) Awake.on(); tick(); } });

// ---------- exercício: escolher e editar ----------
let editing = -1;
const picker = q => { const n = norm(q); return html`${Object.entries(LIB).map(([g, l]) => { const m = l.filter(x => !n || norm(x + ' ' + g).includes(n)); return m.length > 0 && html`<h3>${g}</h3>${m.map(x => html`<button data-a="choose" data-n="${x}">${x}</button>`)}`; })}`; };
function exForm(x, isNew) {
  open(html`<form data-f="ex"><div class="row"><h2 class="grow">${isNew ? 'Novo exercício' : 'Editar exercício'}</h2><button type="button" class="ico" data-a="close" aria-label="Fechar">${ico('x')}</button></div>
    <label>Exercício<input id="e-n" name="name" required maxlength="60" value="${x.name}"></label>
    <div class="two"><label>Séries<input id="e-s" name="sets" inputmode="numeric" required value="${x.sets}"></label><label>Repetições<input id="e-r" name="reps" required maxlength="9" value="${x.reps}"></label><label>Carga (kg)<input id="e-k" name="kg" inputmode="decimal" value="${raw(x.kg)}"></label><label>Descanso (s)<input id="e-d" name="rest" inputmode="numeric" required value="${x.rest}"></label></div>
    <label>Aparelho e regulagem<input id="e-g" name="gear" maxlength="80" placeholder="Máquina 12, banco na posição 4" value="${x.gear}"></label>
    <label>Observação<input id="e-o" name="note" maxlength="160" value="${x.note}"></label><p class="err" role="alert"></p>
    <button class="go">${isNew ? 'Adicionar' : 'Salvar'}</button>${!isNew && html`<button type="button" class="link" data-a="delEx">Remover da ficha</button>`}</form>`);
}
const newEx = name => ({ id: Store.uid(), name, gear: '', note: '', sets: 3, reps: '10', kg: null, rest: d.profile.rest || 60 });
const nameForm = (title, value, id) => open(html`<form data-f="fichaName" data-id="${id}"><h2>${title}</h2><label>Nome da ficha<input id="n-n" name="name" required maxlength="40" value="${value}" placeholder="A · Peito e tríceps"></label><button class="go">Salvar</button><button type="button" data-a="close">Cancelar</button></form>`);

// ---------- ações ----------
const A = {
  go: x => go(x.v, x.id || null), close, yes() { close(); onYes?.(); },
  mode(x) { authMode = x.m; draw(); },
  newFicha: () => nameForm('Nova ficha', '', ''),
  abc() { for (const [name, l] of Object.entries(ABC)) d.fichas.push({ id: Store.uid(), name, ex: l.map(newEx) }); save(); go('fichas'); toast('Três fichas criadas. Ajuste cargas e exercícios.'); },
  fichaMenu: x => open(html`<div class="stack"><h2>${ficha(x.id).name}</h2><button data-a="rename" data-id="${x.id}">Renomear</button><button data-a="dup" data-id="${x.id}">Duplicar</button><button data-a="delFicha" data-id="${x.id}" class="red">Excluir ficha</button><button data-a="close">Cancelar</button></div>`),
  rename: x => nameForm('Renomear ficha', ficha(x.id).name, x.id),
  dup(x) { const f = structuredClone(ficha(x.id)); f.id = Store.uid(); f.name = `${f.name.slice(0, 32)} (cópia)`; f.ex.forEach(e => e.id = Store.uid()); d.fichas.push(f); save(); close(); go('ficha', f.id); },
  delFicha: x => ask('Excluir esta ficha?', 'Os treinos já feitos continuam no histórico.', 'Excluir ficha', () => { d.fichas = d.fichas.filter(f => f.id !== x.id); save(); go('fichas'); }),
  move(x) { const l = ficha(arg).ex, i = +x.i, j = i + +x.d; [l[i], l[j]] = [l[j], l[i]]; save(); draw(); },
  pick: () => open(html`<div class="stack"><div class="row"><h2 class="grow">Escolha o exercício</h2><button class="ico" data-a="close" aria-label="Fechar">${ico('x')}</button></div><label>Buscar ou digitar outro<input id="q" data-in="q" autocomplete="off"></label><div id="custom"></div><div class="chips" id="lib">${picker('')}</div></div>`),
  choose(x) { editing = -1; exForm(newEx(x.n), true); },
  editEx(x) { editing = +x.i; exForm(ficha(arg).ex[editing]); },
  delEx() { const f = ficha(arg), i = editing, [x] = f.ex.splice(i, 1); save(); close(); draw(); toast(`${x.name} removido.`, 'Desfazer', () => { f.ex.splice(i, 0, x); save(); draw(); }); },

  start(x) {
    Sound.unlock(); const f = ficha(x.id);
    if (!f.ex.length) { go('ficha', f.id); toast('Adicione um exercício antes de iniciar.'); return; }
    d.active = { id: Store.uid(), fid: f.id, name: f.name, start: Date.now(), cur: 0, rest: null, ex: f.ex.map(toActive) }; save(); go('treino');
  },
  done(x) {
    const a = d.active, e = a.ex[x.x], s = e.sets[x.s]; s.done = s.done ? 0 : Date.now(); a.cur = +x.x; save();
    const r = $(`#s-${x.x}-${x.s}`); r.classList.toggle('done', !!s.done); $('.ok', r).setAttribute('aria-pressed', !!s.done);
    document.activeElement?.blur?.();
    if (!s.done) tick(); else if (pending()) startRest(e.rest); else { stopRest(); toast('Todas as séries feitas.', 'Finalizar', A.finish); }
  },
  manualRest: x => startRest(d.active.ex[x.x].rest),
  addSet(x) { const e = d.active.ex[x.x], l = e.sets.at(-1); e.sets.push({ kg: l?.kg ?? null, reps: l?.reps ?? null, done: 0 }); save(); draw(); },
  delSet(x) { d.active.ex[x.x].sets.pop(); save(); draw(); },
  adj(x) { const r = d.active.rest; r.end += x.n * 1000; r.total = Math.max(r.total, Math.ceil((r.end - Date.now()) / 1000)); save(); tick(); },
  restMini() { mini = true; tick(); }, restFull() { mini = false; tick(); },
  skip() { const n = nextSet(); stopRest(); if (n) $(`#s-${n.i}-${n.j}`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); },
  discard: () => ask('Descartar este treino?', 'As séries marcadas agora não vão para o histórico.', 'Descartar', () => { d.active = null; save(); go('home'); }),
  finish() {
    const a = d.active, left = a.ex.flatMap(x => x.sets).filter(s => !s.done).length, any = a.ex.some(x => x.sets.some(s => s.done));
    if (!any) return A.discard();
    left ? ask('Finalizar agora?', `${pl(left, 'série não marcada fica', 'séries não marcadas ficam')} de fora do histórico.`, 'Finalizar', finish) : finish();
  },
  sess(x) {
    const s = d.sessions.find(s => s.id === x.id);
    open(html`<div class="stack"><div class="row"><div class="grow"><h2>${s.name}</h2><p class="mut">${new Date(s.start).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><button class="ico" data-a="close" aria-label="Fechar">${ico('x')}</button></div>${summary(s)}
      <ul class="list">${s.ex.map(e => html`<li><div class="item"><b>${e.name}</b><small>${e.sets.map(y => `${y.kg != null ? fmt(y.kg, 2) + ' kg × ' : ''}${y.reps ?? '–'}`).join(', ')}</small></div></li>`)}</ul><button class="link" data-a="delSess" data-id="${s.id}">Excluir treino</button></div>`);
  },
  delSess: x => ask('Excluir este treino?', 'Ele sai do histórico e dos gráficos.', 'Excluir treino', () => { d.sessions = d.sessions.filter(s => s.id !== x.id); save(); draw(); }),
  logWeight: () => open(html`<form data-f="weight"><h2>Registrar peso</h2><label>Peso (kg)<input id="w-k" name="kg" inputmode="decimal" required value="${raw(weight())}"></label><p class="err" role="alert"></p><button class="go">Salvar</button><button type="button" data-a="close">Cancelar</button></form>`),
  weights: () => open(html`<div class="stack"><div class="row"><h2 class="grow">Registros de peso</h2><button class="ico" data-a="close" aria-label="Fechar">${ico('x')}</button></div><ul class="list">${[...d.weights].sort((a, b) => b.t - a.t).map(w => html`<li><div class="item"><b>${fmt(w.kg)} kg</b><small>${new Date(w.t).toLocaleDateString('pt-BR')}</small></div><button class="ico" data-a="delWeight" data-t="${w.t}" aria-label="Excluir registro">${ico('x')}</button></li>`)}</ul></div>`),
  delWeight(x) { d.weights = d.weights.filter(w => w.t !== +x.t); save(); draw(); A.weights(); },
  async export() {
    const n = new Date(), nm = `gymhadez-${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}.json`;
    const file = new File([JSON.stringify({ app: 'gymhadez', dados: { ...d, active: null } }, null, 1)], nm, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const l = document.createElement('a'); l.href = URL.createObjectURL(file); l.download = nm; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 60000);
  },
  import: () => $('#file').click(),
  logout() { if (d.active) return toast('Finalize ou descarte o treino antes de sair.'); Auth.signOut(); user = d = null; authMode = 'entrar'; go('home'); },
  delAcc: () => ask('Excluir conta e dados?', 'Fichas, treinos e medidas serão apagados deste aparelho. Não dá para desfazer.', 'Excluir tudo', () => { Auth.remove(user.id); user = d = null; authMode = Auth.hasUsers() ? 'entrar' : 'criar'; go('home'); })
};
const summary = s => html`<div class="nums"><div><span class="big">${Math.max(1, Math.round((s.end - s.start) / 60000))}</span><small>min</small></div><div><span class="big">${nsets(s)}</span><small>séries</small></div><div><span class="big">${fmt(volume(s), 0)}</span><small>kg no total</small></div></div>`;
function finish() {
  const a = d.active, s = { id: a.id, fid: a.fid, name: a.name, start: a.start, end: Date.now(), ex: a.ex.map(x => ({ name: x.name, sets: x.sets.filter(y => y.done).map(({ kg, reps }) => ({ kg, reps })) })).filter(x => x.sets.length) };
  const top = (l, n) => Math.max(0, ...l.flatMap(q => q.ex.filter(x => norm(x.name) === norm(n)).flatMap(x => x.sets.map(y => +y.kg || 0))));
  const pr = s.ex.map(x => ({ n: x.name, old: top(d.sessions, x.name), now: top([s], x.name) })).filter(x => x.old && x.now > x.old);
  d.sessions.push(s); d.active = null; save(); go('home');
  open(html`<div class="stack"><h2>Treino concluído</h2>${summary(s)}${pr.length > 0 && html`<h3>Recordes de carga</h3><ul class="list">${pr.map(p => html`<li><div class="item"><b>${p.n}</b><small>${fmt(p.old, 2)} kg para ${fmt(p.now, 2)} kg</small></div></li>`)}</ul>`}<button class="go" data-a="close">Fechar</button></div>`);
}
function setWeight(kg) { const t = new Date().toDateString(), h = d.weights.find(w => new Date(w.t).toDateString() === t); h ? h.kg = kg : d.weights.push({ t: Date.now(), kg }); }
const between = (v, a, b, msg) => { const n = num(v); if (n == null || n < a || n > b) throw Error(msg); return n; };
const opt = (v, ...r) => String(v).trim() ? between(v, ...r) : null;
const H = v => { let n = num(v); if (n && n < 3) n = Math.round(n * 100); return between(n, 100, 250, 'Informe a altura em centímetros, como 175.'); }; // aceita 1,75
const KG = ['Informe um peso entre 25 e 350 kg.'], kgOf = v => between(v, 25, 350, KG[0]);
const F = {
  async auth(f) {
    user = await Auth[{ criar: 'signUp', entrar: 'signIn', senha: 'resetPass' }[authMode]](f); d = Store.load(user.id); view = d.active ? 'treino' : 'home'; draw(true);
  },
  medidas(f) { const h = H(f.height), k = kgOf(f.kg), g = opt(f.goal, 25, 350, KG[0]); Object.assign(d.profile, { height: h, goal: g }); setWeight(k); save(); draw(true); },
  perfil(f) {
    const h = opt(f.height, 0, 999, '') == null ? null : H(f.height), g = opt(f.goal, 25, 350, KG[0]), k = opt(f.kg, 25, 350, KG[0]), r = between(f.rest, 5, 900, 'O descanso vai de 5 a 900 segundos.');
    Object.assign(d.profile, { height: h, goal: g, rest: Math.round(r), sound: !!f.sound }); if (k != null && k !== weight()) setWeight(k);
    Auth.rename(f.name.trim()); user = Auth.current() || { ...user, name: f.name.trim() }; save(); draw(); toast('Perfil salvo.');
  },
  weight(f) { setWeight(kgOf(f.kg)); save(); close(); draw(); },
  fichaName(f, el) {
    const id = el.dataset.id, name = f.name.trim(); close();
    if (id) { ficha(id).name = name; save(); draw(); } else { const n = { id: Store.uid(), name, ex: [] }; d.fichas.push(n); save(); go('ficha', n.id); }
  },
  ex(f) {
    const v = { name: f.name.trim(), sets: Math.round(between(f.sets, 1, 20, 'De 1 a 20 séries.')), reps: f.reps.trim(), kg: opt(f.kg, 0, 1000, 'Carga inválida.'), rest: Math.round(between(f.rest, 5, 900, 'O descanso vai de 5 a 900 segundos.')), gear: f.gear.trim(), note: f.note.trim() };
    if (view === 'treino') d.active.ex.push(toActive(v));
    else if (editing < 0) ficha(arg).ex.push({ id: Store.uid(), ...v }); else Object.assign(ficha(arg).ex[editing], v);
    save(); close(); draw();
  }
};

// ---------- eventos ----------
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset); else if (e.target === sheet) close(); });
document.addEventListener('submit', async e => {
  e.preventDefault(); const el = e.target, b = $('.go', el), err = $('.err', el);
  if (err) err.textContent = ''; b.disabled = true;
  try { await F[el.dataset.f](Object.fromEntries(new FormData(el)), el); } catch (x) { if (err) err.textContent = x.message; } finally { b.disabled = false; }
});
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset.in;
  if (k === 'q') { $('#lib').innerHTML = picker(t.value); const c = t.value.trim(); $('#custom').innerHTML = html`${c && html`<button class="dark" style="width:100%" data-a="choose" data-n="${c}">Adicionar “${c}”</button>`}`; }
  else if (k) {
    const sets = d.active.ex[t.dataset.x].sets, i = +t.dataset.s, old = sets[i][k], v = num(t.value); sets[i][k] = v;
    sets.forEach((s, j) => { if (j > i && !s.done && s[k] === old) { s[k] = v; $(`#${k[0]}-${t.dataset.x}-${j}`).value = raw(v); } }); // repete nas próximas séries iguais
    save();
  }
});
document.addEventListener('change', async e => {
  if (e.target.dataset.c === 'selEx') { arg = e.target.value; draw(); }
  if (e.target.id === 'file' && e.target.files[0]) {
    const txt = await e.target.files[0].text(); e.target.value = '';
    try { const b = Store.parseBackup(txt); ask('Restaurar este backup?', `Ele tem ${pl(b.fichas.length, 'ficha', 'fichas')} e ${pl(b.sessions.length, 'treino', 'treinos')} e substitui tudo o que está no app agora.`, 'Restaurar', () => { d = b; save(); draw(); toast('Backup restaurado.'); }); }
    catch { toast('Esse arquivo não é um backup do GymHadez.'); }
  }
});
document.addEventListener('focusin', e => { if (e.target.matches('.set input')) setTimeout(() => e.target.select(), 0); });
draw();

// ---------- instalação e atualização ----------
if (!PREVIEW && 'serviceWorker' in navigator) {
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) location.reload(); had = true; });
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offer = w => toast('Tem uma versão nova do app.', 'Atualizar', () => w.postMessage('atualizar'));
    if (reg.waiting && had) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
}
