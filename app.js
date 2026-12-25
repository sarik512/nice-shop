{
const ADMIN = 'axi_niice', PAGE = 24;
const CATS = {tops:'Худи и свитеры',wear:'Платья и комплекты',bottoms:'Брюки и джинсы',outer:'Куртки',cozy:'Пижамы и обувь',bags:'Сумки и рюкзаки',acc:'Аксессуары',beauty:'Корейская косметика',candles:'Свечи и ароматы',home:'Для дома',flowers:'Букеты',kids:'Детям и игрушки',box:'Секретные боксы'};
const ORDER = ['XS','S','S-M','M','M-L','L','XL','2XL','3XL','4XL','5XL'];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const sum = n => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0сум';
const ITEMS = window.ITEMS, byId = new Map(ITEMS.map(p => [p.id, p]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('ns-' + k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem('ns-' + k, JSON.stringify(v)) } catch {} };
const plural = (n, a, b, c) => n % 10 == 1 && n % 100 != 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const X = '<button class="x" data-close aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg></button>';
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z"/></svg>';

let fav = new Set(load('fav', []).filter(id => byId.has(id)));
let cart = load('cart', []).filter(l => byId.has(l.id));
const st = {cat:'', speed:'', size:'', sort:'new', q:'', fav:false, n:PAGE};

// Сроки: 31 декабря считаем от сегодняшней даты покупателя
const now = new Date(), nyDays = now.getMonth() == 11 ? 31 - now.getDate() : 0;
const fast = p => p.days && p.days[1] <= 3;
const addDays = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
const dm = (d, m = true) => d.toLocaleDateString('ru-RU', m ? {day:'numeric', month:'long'} : {day:'numeric'});
function arrive(p) {
  if (!p.days) return 'Срок уточним';
  const [a, b] = p.days.map(addDays);
  return a.getMonth() == b.getMonth() ? `${dm(a, false)}–${dm(b)}` : `${dm(a)} – ${dm(b)}`;
}
const SPEED = {'':['Любой срок', () => true], fast:['За 1–3 дня', fast], ny:['Успеет к Новому году', p => p.days && p.days[1] <= nyDays], order:['Под заказ', p => !fast(p)]};
if (nyDays < 3) delete SPEED.ny;

const priceText = p => (p.opts.some(o => o[1] && o[1] != p.price) ? 'от ' : '') + sum(p.price);
const norm = s => s.toLowerCase().replace(/ё/g, 'е');
for (const p of ITEMS) p.find = norm(p.name + ' ' + CATS[p.cat] + ' ' + p.text);

function result(skipCat) {
  const words = norm(st.q).split(/\s+/).filter(Boolean).map(w => w.length > 4 ? w.slice(0, -1) : w);
  const r = ITEMS.filter(p => (skipCat || !st.cat || p.cat == st.cat) && SPEED[st.speed][1](p) && (!st.size || p.sizes.includes(st.size)) && (!st.fav || fav.has(p.id)) && words.every(w => p.find.includes(w)));
  const f = {new:(a, b) => b.post - a.post, low:(a, b) => a.price - b.price, high:(a, b) => b.price - a.price, fast:(a, b) => (a.days?.[1] ?? 99) - (b.days?.[1] ?? 99) || b.post - a.post}[st.sort];
  return r.sort(f);
}
const like = p => `<button class="like" data-like="${p.id}" aria-pressed="${fav.has(p.id)}" aria-label="В избранное: ${esc(p.name)}">${HEART}</button>`;
const card = p => `<article class="card"><a href="#p/${p.id}"><span class="pic"><img src="img/${p.post}_t.webp" alt="" loading="lazy" width="480" height="533">${p.last ? '<span class="tag">Остался 1</span>' : fast(p) ? '<span class="tag">1–3 дня</span>' : ''}</span><span class="price">${priceText(p)}</span><span class="name">${esc(p.name)}</span><span class="when">${arrive(p)}</span></a>${like(p)}</article>`;

function draw() {
  const list = result(), pool = result(true);
  $('cats').innerHTML = [['', 'Все'], ...Object.entries(CATS)].filter(([k]) => !k || k == st.cat || pool.some(p => p.cat == k)).map(([k, v]) => `<button data-cat="${k}" aria-pressed="${st.cat == k}">${v}</button>`).join('');
  $('seg').innerHTML = Object.entries(SPEED).map(([k, v]) => `<button data-speed="${k}" aria-pressed="${st.speed == k}">${v[0]}</button>`).join('');
  $('found').innerHTML = `${list.length} ${plural(list.length, 'товар', 'товара', 'товаров')}${st.fav ? ' в избранном' : ''}` + (st.cat || st.speed || st.size || st.q || st.fav ? ' <button data-reset>Сбросить</button>' : '');
  $('grid').innerHTML = list.slice(0, st.n).map(card).join('') || `<p class="empty">${st.fav && !fav.size ? 'Здесь появятся вещи, которые ты отметишь сердечком.' : `Такого в каталоге нет. Пришли фото в Telegram, поищем: <a href="https://t.me/${ADMIN}" target="_blank" rel="noopener">@${ADMIN}</a>`}</p>`;
  const left = list.length - st.n;
  $('more').hidden = left <= 0; $('more').textContent = `Показать ещё ${Math.min(left, PAGE)}`;
  $('favBtn').setAttribute('aria-pressed', st.fav);
  badge();
}
function badge() {
  const n = cart.reduce((a, l) => a + l.n, 0);
  for (const [id, v] of [['favN', fav.size], ['cartN', n]]) { $(id).textContent = v; $(id).hidden = !v; }
}
const set = o => { Object.assign(st, {n:PAGE}, o); draw(); };
let tt; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 2200); };

// Карточка товара
let cur;
function openItem(id) {
  const p = cur = byId.get(id); if (!p) return;
  const radios = (name, title, a) => `<fieldset><legend>${title}</legend><div class="opts">${a.map(v => `<label><input type="radio" name="${name}" value="${esc(v)}"${a.length == 1 ? ' checked' : ''}><span>${esc(v)}</span></label>`).join('')}</div></fieldset>`;
  $('item').innerHTML = `${X}<div class="gal"><img id="shot" src="img/${p.pics[0]}.webp" alt="${esc(p.name)}">${p.pics.length > 1 ? `<div class="th">${p.pics.map((s, i) => `<button data-shot="${s}" aria-pressed="${!i}" aria-label="Фото ${i + 1}"><img src="img/${s}.webp" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div>
  <form class="inf" id="buy"><h2 id="iName">${esc(p.name)}</h2><div class="big" id="iPrice">${priceText(p)}</div>
  <p class="arr ${fast(p) ? 'f' : ''}">${p.days ? `Привезём ${arrive(p)}, если заказать сегодня` : 'Срок доставки уточним при заказе'}</p>
  ${p.opts.length ? radios('opt', 'Вариант', p.opts.map(o => o[0])) : ''}${p.sizes.length ? radios('size', 'Размер', p.sizes) : ''}
  ${p.ask || p.cat == 'box' ? `<label><span class="lab">${p.cat == 'box' ? 'Твой размер и любимый цвет' : 'Пожелания по аромату и цвету'}</span><input class="fld" name="note" maxlength="120"></label>` : ''}
  <p class="err" id="err" role="alert" hidden></p>
  <div class="act"><button class="btn">В корзину</button></div>
  <p class="src">${esc(p.text)}</p><a href="https://t.me/nice_shop34/${p.post}" target="_blank" rel="noopener">Пост в канале</a></form>`;
  if (!$('item').open) $('item').showModal();
  $('item').scrollTop = 0;
}
$('item').addEventListener('change', e => {
  $('err').hidden = true;
  if (e.target.name == 'opt') { const o = cur.opts.find(o => o[0] == e.target.value); $('iPrice').textContent = sum(o[1] || cur.price); }
});
$('item').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), opt = f.get('opt') || '', size = f.get('size') || '', note = (f.get('note') || '').trim();
  const miss = [cur.opts.length && !opt && 'вариант', cur.sizes.length && !size && 'размер'].filter(Boolean);
  if (miss.length) { $('err').textContent = `Выбери ${miss.join(' и ')}`; $('err').hidden = false; return; }
  add({id:cur.id, opt, size, note}); $('item').close();
});
function add(l) {
  const same = cart.find(c => c.id == l.id && c.opt == l.opt && c.size == l.size && c.note == l.note);
  same ? same.n++ : cart.push({...l, n:1});
  save('cart', cart); badge(); toast('Добавлено в корзину');
}

// Корзина и заказ
const cost = l => { const p = byId.get(l.id); return p.opts.find(o => o[0] == l.opt)?.[1] || p.price; };
const total = () => cart.reduce((a, l) => a + cost(l) * l.n, 0);
const info = l => [l.opt, l.size && 'размер ' + l.size, l.note].filter(Boolean).join(', ');
const form = load('form', {name:'', way:'Яндекс Такси', note:''});
function orderText() {
  return ['Здравствуйте! Хочу заказать:', '', ...cart.map((l, i) => { const p = byId.get(l.id); return `${i + 1}. ${p.name}${info(l) ? ` (${info(l)})` : ''}, ${l.n} шт, ${sum(cost(l) * l.n)}\nhttps://t.me/nice_shop34/${p.post}`; }), '', `Итого: ${sum(total())} без доставки`, `Доставка: ${form.way}`, form.name && `Имя: ${form.name}`, form.note && `Комментарий: ${form.note}`].filter((s, i, a) => s || i < a.length - 2).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function drawCart() {
  const top = $('cart').querySelector('.body')?.scrollTop || 0;
  $('cart').innerHTML = `${X}<h2 id="cName">Корзина</h2>` + (cart.length ? `<div class="body">${cart.map((l, i) => { const p = byId.get(l.id); return `<div class="row"><img src="img/${p.post}_t.webp" alt=""><div>${esc(p.name)}<small>${esc(info(l))}</small><small>${arrive(p)}</small><div class="qty"><b>${sum(cost(l) * l.n)}</b><div><button data-q="${i},-1" aria-label="Меньше">−</button><span>${l.n}</span><button data-q="${i},1" aria-label="Больше">+</button></div></div></div></div>`; }).join('')}
  <label><span class="lab">Доставка</span><select class="fld" id="way">${['Яндекс Такси', 'Почта BTS', 'Самовывоз, Юнусабад'].map(w => `<option${w == form.way ? ' selected' : ''}>${w}</option>`).join('')}</select></label>
  <label><span class="lab">Имя</span><input class="fld" id="name" autocomplete="name" value="${esc(form.name)}"></label>
  <label><span class="lab">Комментарий</span><textarea class="fld" id="note">${esc(form.note)}</textarea></label></div>
  <div class="foot"><div class="sum"><span>Итого</span><span>${sum(total())}</span></div><small>Доставка отдельно. Предоплата 70–100% после подтверждения.</small>
  <a class="btn" id="send" target="_blank" rel="noopener" href="#">Отправить заказ в Telegram</a><button class="copy" id="copy">Скопировать текст заказа</button></div>`
  : '<div class="body"><p>Пока пусто. Добавь что-нибудь из каталога.</p></div>');
  link(); const b = $('cart').querySelector('.body'); b.scrollTop = top;
}
function link() { if ($('send')) $('send').href = `https://t.me/${ADMIN}?text=${encodeURIComponent(orderText())}`; }
$('cart').addEventListener('input', e => { if (e.target.id in form) { form[e.target.id] = e.target.value; save('form', form); link(); } });
$('cart').addEventListener('click', async e => {
  const q = e.target.closest('[data-q]');
  if (q) { const [i, d] = q.dataset.q.split(',').map(Number); if ((cart[i].n += d) < 1) cart.splice(i, 1); save('cart', cart); drawCart(); badge(); }
  if (e.target.id == 'copy') { try { await navigator.clipboard.writeText(orderText()); toast('Текст заказа скопирован'); } catch { toast('Не получилось скопировать, отправь через Telegram'); } }
});

// Навигация: #p/ID открывает товар, такую ссылку можно кидать в канал
function route() { const m = location.hash.match(/^#p\/(\d+)$/); if (m && byId.has(+m[1])) openItem(+m[1]); else if ($('item').open) $('item').close(); }
$('item').addEventListener('close', () => { if (location.hash.startsWith('#p/')) history.replaceState(null, '', location.pathname + location.search); });
addEventListener('hashchange', route);
for (const d of [$('item'), $('cart')]) d.addEventListener('click', e => { if (e.target == d || e.target.closest('[data-close]')) d.close(); });

document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset;
  if ('cat' in d) { const x = $('cats').scrollLeft; set({cat:d.cat}); $('cats').scrollLeft = x; }
  if ('speed' in d) set({speed:d.speed});
  if ('reset' in d) { $('q').value = $('size').value = ''; set({cat:'', speed:'', size:'', q:'', fav:false}); }
  if (d.like) { const id = +d.like; fav.has(id) ? fav.delete(id) : fav.add(id); save('fav', [...fav]); t.setAttribute('aria-pressed', fav.has(id)); badge(); if (st.fav) draw(); }
  if (d.open) { openItem(+d.open); history.replaceState(null, '', '#p/' + d.open); if (d.opt) for (const r of $('item').querySelectorAll('[name=opt]')) if (r.value == d.opt) r.click(); }
  if (d.shot) { $('shot').src = `img/${d.shot}.webp`; for (const b of t.parentNode.children) b.setAttribute('aria-pressed', b == t); }
});
$('more').onclick = () => { st.n += PAGE; draw(); };
$('favBtn').onclick = () => { set({fav:!st.fav}); $('shop').scrollIntoView(); };
$('cartBtn').onclick = () => { drawCart(); $('cart').showModal(); };
$('q').oninput = e => { set({q:e.target.value}); if (scrollY < $('shop').offsetTop - 200) $('shop').scrollIntoView(); };
$('sort').onchange = e => set({sort:e.target.value});
$('size').onchange = e => set({size:e.target.value});

const all = [...new Set(ITEMS.flatMap(p => p.sizes))], rank = s => ORDER.includes(s) ? ORDER.indexOf(s) : 50 + parseInt(s);
$('size').innerHTML = '<option value="">Все размеры</option>' + all.sort((a, b) => rank(a) - rank(b)).map(s => `<option>${s}</option>`).join('');
const HANG = '<svg viewBox="0 0 120 52" aria-hidden="true"><path d="M60 26v-6c0-3 7-4 7-10a7 7 0 0 0-14 0"/><path d="M60 26 8 50h104Z"/></svg>';
$('rail').innerHTML = ITEMS.filter(p => fast(p) && ['tops', 'bottoms', 'outer', 'wear'].includes(p.cat)).slice(0, 14).map((p, i) => `<button class="hang" style="--i:${i}" data-open="${p.id}">${HANG}<img src="img/${p.post}_t.webp" alt="" width="480" height="533"><span><strong>${priceText(p)}</strong>${esc(p.name)}</span></button>`).join('');
$('hero').hidden = !$('rail').children.length;
const bx = ITEMS.filter(p => p.cat == 'box');
$('boxes').hidden = !bx.length;
if (bx.length) $('boxes').innerHTML = `<div><h2>Секретные боксы</h2><p>Выбираешь только сумму, остальное узнаёшь при открытии. Собираем под твой размер одежды и любимый цвет.</p><div class="bx">${bx.flatMap(p => p.opts.map(o => `<button data-open="${p.id}" data-opt="${esc(o[0])}"><span>${esc(p.opts.length > 1 ? p.name : p.name.replace('Секретный бокс ', ''))}</span><span>${sum(o[1] || p.price)}</span></button>`)).join('')}</div></div><img src="img/${bx.find(p => p.opts.length > 1)?.pics[0] || bx[0].pics[0]}.webp" alt="Коробки с подарками" loading="lazy">`;
$('give').hidden = now >= new Date(2027, 0, 5);
// Крутилка образов: три барабана, понравившееся можно закрепить
const SLOTS = [
  {title:'верх', test:p => p.cat == 'tops' || p.cat == 'outer'},
  {title:'низ', test:p => p.cat == 'bottoms' || (p.cat == 'wear' && /юбк/i.test(p.name) && !/комплект/i.test(p.name))},
  {title:'сумку или аксессуар', test:p => p.cat == 'bags' || (p.cat == 'acc' && /кепк|очк|галстук|шапк/i.test(p.name))},
];
const look = {items:[], pin:[], opt:[], size:'', ny:false, busy:false};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fits = (p, s) => !s || !p.sizes.length || p.sizes.some(x => x.split('-').includes(s));
const pool = i => ITEMS.filter(p => SLOTS[i].test(p) && fits(p, look.size) && (!look.ny || (p.days && p.days[1] <= nyDays)));
const pick = (list, not) => { const a = list.length > 1 ? list.filter(p => p != not) : list; return a[Math.random() * a.length | 0]; };
const sizeFor = p => p.sizes.length == 1 ? p.sizes[0] : p.sizes.find(x => x.split('-').includes(look.size)) || '';
const thumb = p => `<img src="img/${p.post}_t.webp" alt="">`;
const postUrl = p => `https://t.me/nice_shop34/${p.post}`;

$('reels').innerHTML = SLOTS.map((s, i) => `<div class="reel"><div class="frame"><button class="win"><span class="strip"></span></button>
  <button class="pin" data-pin="${i}" aria-pressed="false" aria-label="Закрепить ${s.title}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></button></div>
  <div class="arrows"><button data-step="${i},-1" aria-label="Назад, ${s.title}">‹</button><button data-step="${i},1" aria-label="Дальше, ${s.title}">›</button></div>
  <strong></strong><span class="nm"></span><select data-var="${i}" aria-label="Цвет, ${s.title}"></select></div>`).join('');

function showReel(i) {
  const el = $('reels').children[i], p = look.items[i], win = el.querySelector('.win'), color = el.querySelector('select');
  el.querySelector('.strip').innerHTML = p ? thumb(p) : '';
  if (p) win.dataset.open = p.id; else delete win.dataset.open;
  win.setAttribute('aria-label', p ? 'Открыть: ' + p.name : 'Пусто');
  el.querySelector('strong').textContent = p ? priceText(p) : '';
  el.querySelector('.nm').textContent = p ? p.name : 'Нет в этом размере';
  color.hidden = !p?.opts.length;
  color.innerHTML = '<option value="">Цвет?</option>' + (p?.opts || []).map(o => `<option${o[0] == look.opt[i] ? ' selected' : ''}>${esc(o[0])}</option>`).join('');
  el.querySelector('.pin').setAttribute('aria-pressed', !!look.pin[i]);
}
function showTotal() {
  const a = look.items.filter(Boolean), late = Math.max(0, ...a.map(p => p.days?.[1] || 0));
  $('lookTotal').innerHTML = a.length ? `${sum(a.reduce((s, p) => s + p.price, 0))}<small>${late ? `Закажешь сегодня, всё будет у тебя до ${dm(addDays(late))}` : 'Срок уточним'}</small>` : 'Таких вещей сейчас нет';
  $('lookShare').hidden = !a.length;
  if (a.length) $('lookShare').href = `https://t.me/share/url?url=${encodeURIComponent(postUrl(a[0]))}&text=${encodeURIComponent('Как тебе такой образ?\n' + a.map((p, i) => `${p.name}, ${priceText(p)}` + (i ? '\n' + postUrl(p) : '')).join('\n'))}`;
}
const put = (i, p) => { look.items[i] = p; look.opt[i] = ''; showReel(i); showTotal(); };

function roll(i, ms) {
  const list = pool(i), next = pick(list, look.items[i]);
  if (!next) return;
  const strip = $('reels').children[i].querySelector('.strip');
  if (calm()) return new Promise(done => { // анимации выключены: без движения, вещи сменяются на месте не чаще 3 раз в секунду
    let left = Math.round(ms / 350);
    const tick = setInterval(() => { if (--left > 0) strip.innerHTML = thumb(pick(list)); else { clearInterval(tick); put(i, next); done(); } }, 350);
  });
  const frames = [look.items[i] || next, ...Array.from({length:10}, () => pick(list)), next, pick(list)];
  strip.innerHTML = frames.map(thumb).join('');
  const anim = strip.animate([{transform:'translateY(0)'}, {transform:`translateY(-${(frames.length - 2) * 100}%)`}], {duration:ms, easing:'cubic-bezier(.2,.7,.2,1.04)', fill:'forwards'});
  return new Promise(done => {
    let over = false;
    const end = () => { if (over) return; over = true; anim.cancel(); put(i, next); done(); };
    anim.finished.then(end, () => {});
    setTimeout(end, ms + 200); // в фоновой вкладке анимация стоит на месте
  });
}
const lock = v => { look.busy = v; for (const id of ['spin', 'lookSize', 'lookNy', 'lookAdd']) $(id).disabled = v; };
async function spin() {
  if (look.busy) return;
  const free = [0, 1, 2].filter(i => !look.pin[i]);
  if (!free.length) return toast('Всё закреплено, открепи что-нибудь');
  lock(true);
  await Promise.all(free.map((i, n) => roll(i, 900 + n * 450)));
  lock(false);
}
function refit() {
  for (const i of [0, 1, 2]) { const list = pool(i); if (!list.includes(look.items[i])) { look.pin[i] = false; put(i, pick(list) || null); } }
}

$('look').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || look.busy) return;
  if (t.dataset.pin) { const i = +t.dataset.pin; look.pin[i] = !look.pin[i] && !!look.items[i]; t.setAttribute('aria-pressed', look.pin[i]); }
  if (t.dataset.step) { const [i, d] = t.dataset.step.split(',').map(Number), list = pool(i); if (list.length) put(i, list[(list.indexOf(look.items[i]) + d + list.length) % list.length]); }
});
$('look').addEventListener('change', e => { if (e.target.dataset.var) look.opt[+e.target.dataset.var] = e.target.value; });
$('spin').onclick = spin;
$('lookSize').onchange = e => { look.size = e.target.value; refit(); };
$('lookNy').onclick = () => { look.ny = !look.ny; $('lookNy').setAttribute('aria-pressed', look.ny); refit(); };
$('lookAdd').onclick = () => {
  const a = look.items.map((p, i) => ({p, i})).filter(x => x.p);
  if (a.some(({p}) => p.sizes.length > 1 && !sizeFor(p))) { toast('Выбери свой размер'); $('lookSize').focus(); return; }
  const blank = a.find(({p, i}) => p.opts.length && !look.opt[i]);
  if (blank) { toast('Выбери цвет'); $('reels').children[blank.i].querySelector('select').focus(); return; }
  for (const {p, i} of a) add({id:p.id, opt:look.opt[i] || '', size:sizeFor(p), note:''});
  if (a.length) toast('Весь образ в корзине');
};
$('lookSize').innerHTML = '<option value="">Мой размер</option>' + ORDER.filter(s => !s.includes('-') && ITEMS.some(p => p.sizes.length && SLOTS.some(x => x.test(p)) && fits(p, s))).map(s => `<option>${s}</option>`).join('');
$('lookNy').hidden = nyDays < 3;
for (const i of [0, 1, 2]) put(i, pick(pool(i)) || null);
// первый раз крутим сами, когда человек долистал до барабанов
if (!calm()) new IntersectionObserver((seen, io) => { if (seen[0].isIntersecting) { io.disconnect(); spin(); } }, {threshold:.6}).observe($('reels'));

draw(); route();
}
