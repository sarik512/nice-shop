{
const ADMIN = 'axi_niice', PAGE = 24;
const CATS = {tops:'Худи и свитеры',wear:'Платья и комплекты',bottoms:'Брюки и джинсы',outer:'Куртки',cozy:'Пижамы и обувь',bags:'Сумки и рюкзаки',acc:'Аксессуары',beauty:'Корейская косметика',candles:'Свечи и ароматы',home:'Для дома',flowers:'Букеты',kids:'Детям и игрушки',box:'Секретные боксы'};
const ORDER = ['XS','S','S-M','M','M-L','L','XL','2XL','3XL','4XL','5XL'];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const money = n => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0';
const sum = n => money(n) + tr('сум'), sumRu = n => money(n) + 'сум';
const ITEMS = window.ITEMS, byId = new Map(ITEMS.map(p => [p.id, p]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('ns-' + k)) ?? d } catch { return d } };
const save = (k, v) => { try { localStorage.setItem('ns-' + k, JSON.stringify(v)) } catch {} };
const plural = (n, a, b, c) => n % 10 == 1 && n % 100 != 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const LANG = window.UZ && load('lang', 'ru') == 'uz' ? 'uz' : 'ru';
const tr = (s, v) => { let r = LANG == 'uz' && UZ[s] || s; for (const k in v) r = r.replace(`{${k}}`, v[k]); return r; };
const count = n => LANG == 'uz' ? `${n} ta mahsulot` : `${n} ${plural(n, 'товар', 'товара', 'товаров')}`;
const hooks = {item:[], cart:[], change:[], store:[]}; // сюда подключается account.js, когда сайт открыт через сервер
for (const k in CATS) CATS[k] = tr(CATS[k]);
if (LANG == 'uz') {
  document.documentElement.lang = 'uz';
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node; node = walk.nextNode();) { const s = node.nodeValue.trim(); if (UZ[s]) node.nodeValue = node.nodeValue.replace(s, UZ[s]); }
  for (const el of document.querySelectorAll('[placeholder],[aria-label],[alt]')) for (const a of ['placeholder', 'aria-label', 'alt']) if (UZ[el.getAttribute(a)]) el.setAttribute(a, UZ[el.getAttribute(a)]);
}
$('lang').textContent = LANG == 'uz' ? 'RU' : 'UZ';
$('lang').onclick = () => { save('lang', LANG == 'uz' ? 'ru' : 'uz'); location.reload(); };
const X = '<button class="x" data-close aria-label="Закрыть"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg></button>';
const LOUPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M8 10.5h5M10.5 8v5"/></svg>';
const BAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/></svg>';
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z"/></svg>';
// Отзывы покупателей из канала t.me/niceshop_otziv: [пост, раздел, что купили, высота фото]. Имена и аватарки на снимках обрезаны.
const OTZIV = [['124', 'acc', 'Обвесы', 514], ['123', 'box', 'Секретный бокс', 300], ['122', 'candles', 'Свеча', 442], ['125', '', 'Заказ', 180], ['118', '', 'Подарок сестре', 92], ['117', 'cozy', 'Кроссовки', 542], ['108', 'tops', 'Кофты', 308], ['107', 'bags', 'Рюкзак', 464], ['106', 'bags', 'Сумка', 414], ['105', 'bags', 'Шоппер', 423], ['103', 'cozy', 'Туфли', 460], ['102', 'bags', 'Сумка', 418], ['101', 'bags', 'Сумка', 282], ['100', 'cozy', 'Туфли', 486]];
// Магазины: откуда взят товар. Видно по имени фото: h — канал ручной работы, u — Uzum, остальное — наш канал и админка.
const SHOPS = {nice:'Nice Shop', hand:'Hand Made Products', yoho:'YoHo Store'};
const storeUrl = k => k == 'nice' ? '#store' : '#store/' + k;
const ava = (k, s) => k == 'nice' ? `<img src="brand/avatar.png" alt="" width="${s}" height="${s}">` : `<span class="ava" style="--s:${s}px" aria-hidden="true">${SHOPS[k][0]}</span>`;

let fav = new Set(load('fav', []).filter(id => byId.has(id)));
let cart = load('cart', []).filter(l => byId.has(l.id) && byId.get(l.id).stock !== 0);
const st = {cat:'', speed:'', size:'', sort:'new', q:'', fav:false, hand:false, shop:'', min:0, max:0, n:PAGE};

// Сроки: 31 декабря считаем от сегодняшней даты покупателя
const now = new Date(), nyDays = now.getMonth() == 11 ? 31 - now.getDate() : 0;
const fast = p => p.days && p.days[1] <= 3;
const addDays = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']; // браузер не знает узбекские месяцы
const dm = (d, m = true) => LANG == 'uz' ? d.getDate() + (m ? '-' + UZ_MONTHS[d.getMonth()] : '') : d.toLocaleDateString('ru-RU', m ? {day:'numeric', month:'long'} : {day:'numeric'});
function arrive(p) {
  if (!p.days) return tr('Срок уточним');
  const [a, b] = p.days.map(addDays);
  return a.getMonth() == b.getMonth() ? `${dm(a, false)}–${dm(b)}` : `${dm(a)} – ${dm(b)}`;
}
const SPEED = {'':[tr('Любой срок'), () => true], fast:[tr('За 1–3 дня'), fast], ny:[tr('Успеет к Новому году'), p => p.days && p.days[1] <= nyDays], order:[tr('Под заказ'), p => !fast(p)]};
if (nyDays < 3) delete SPEED.ny;

const priceText = p => !p.price ? tr('Цена по запросу') : p.opts.some(o => o[1] && o[1] != p.price) ? tr('от {n}', {n:sum(p.price)}) : sum(p.price);
const priceHtml = p => (p.old ? `<s>${sum(p.old)}</s> ` : '') + priceText(p);
const out = p => p.stock === 0;
const timeLeft = ms => { const s = Math.max(0, ms / 1000 | 0), d = s / 86400 | 0; return (d ? d + tr(' д ') : '') + [s / 3600 % 24, s / 60 % 60, s % 60].map(x => String(x | 0).padStart(2, '0')).join(':'); };
const saleTag = p => `<span class="tag sale" data-until="${p.until}" data-pct="${p.pct}">−${p.pct}% · ${timeLeft(p.until - Date.now())}</span>`;
const tag = p => out(p) ? `<span class="tag">${tr('Нет в наличии')}</span>` : p.old ? saleTag(p) : p.last ? `<span class="tag">${tr('Остался 1')}</span>` : fast(p) ? `<span class="tag">${tr('1–3 дня')}</span>` : '';
const norm = s => s.toLowerCase().replace(/ё/g, 'е');
const words = s => norm(s).split(/\s+/).filter(Boolean).map(w => w.length > 4 ? w.slice(0, -1) : w);
for (const p of ITEMS) {
  p.ru = p.name;
  p.shop = {h:'hand', u:'yoho'}[p.pics[0]?.[0]] || 'nice';
  if (LANG == 'uz') p.name = p.uz || UZ[p.ru] || p.ru;
  p.engrave ??= /деревян/i.test(p.ru + p.text);
  // «Ручная работа»: свечи, букеты, картины, дерево и всё, где так написано
  p.hand ??= p.cat == 'candles' || p.cat == 'flowers' || /картина/i.test(p.ru) || /деревян|ручн(ой|ая) работ|вручную|своими руками|хендмейд|hand[ -]?made/i.test(p.ru + ' ' + p.text);
  p.find = norm(p.ru + ' ' + p.name + ' ' + CATS[p.cat] + ' ' + p.text + (p.hand ? ' ручная работа ' + tr('Ручная работа') : ''));
}

function result(skipCat) {
  const want = words(st.q);
  const r = ITEMS.filter(p => (skipCat || !st.cat || p.cat == st.cat) && SPEED[st.speed][1](p) && (!st.size || p.sizes.includes(st.size)) && (!st.fav || fav.has(p.id)) && (!st.hand || p.hand) && (!st.shop || p.shop == st.shop) && (!st.min || p.price >= st.min) && (!st.max || p.price && p.price <= st.max) && want.every(w => p.find.includes(w)));
  const f = {new:(a, b) => b.post - a.post, low:(a, b) => a.price - b.price, high:(a, b) => b.price - a.price, fast:(a, b) => (a.days?.[1] ?? 99) - (b.days?.[1] ?? 99) || b.post - a.post}[st.sort];
  return r.sort((a, b) => !a.price - !b.price || f(a, b));  // «цена по запросу» всегда в конце
}
const like = p => `<button class="like" data-like="${p.id}" aria-pressed="${fav.has(p.id)}" aria-label="${tr('В избранное')}: ${esc(p.name)}">${HEART}</button>`;
const card = p => `<article class="card${out(p) ? ' out' : ''}"><a href="#p/${p.id}"><span class="pic"><img src="img/${p.post}_t.webp" alt="" loading="lazy" width="480" height="533">${tag(p)}</span><span class="price">${priceHtml(p)}</span><span class="name">${esc(p.name)}</span></a>${like(p)}<button type="button" class="buy" data-buy="${p.id}" aria-label="${p.price ? tr('В корзину') : tr('Узнать цену')}: ${esc(p.name)}, ${arrive(p)}">${BAG}${out(p) ? tr('Нет в наличии') : !p.price ? tr('Узнать цену') : p.days ? tr('к {d}', {d:dm(addDays(p.days[1]))}) : tr('В корзину')}</button></article>`;
const needsChoice = p => p.opts.length > 0 || p.sizes.length > 1 || p.ask || p.engrave || out(p) || p.cat == 'box' || !p.price;

function draw() {
  const list = result(), pool = result(true);
  $('cats').innerHTML = [['', tr('Все')], ...Object.entries(CATS)].filter(([k]) => !k || k == st.cat || pool.some(p => p.cat == k)).map(([k, v]) => `<button data-cat="${k}" aria-pressed="${st.cat == k}">${v}</button>`).join('');
  $('seg').innerHTML = Object.entries(SPEED).map(([k, v]) => `<button data-speed="${k}" aria-pressed="${st.speed == k}">${v[0]}</button>`).join('');
  $('found').innerHTML = `${count(list.length)}${st.fav ? tr(' в избранном') : ''}` + (st.speed || st.size || st.min || st.max || st.cat && !shown.startsWith('c/') ? ` <button data-reset>${tr('Сбросить')}</button>` : '');
  $('grid').innerHTML = list.slice(0, st.n).map(card).join('') || `<p class="empty">${st.fav && !fav.size ? tr('Здесь появятся вещи, которые ты отметишь сердечком.') : `${tr('Такого в каталоге нет. Пришли фото в Telegram, поищем:')} <a href="https://t.me/${ADMIN}" target="_blank" rel="noopener">@${ADMIN}</a>`}</p>`;
  const left = list.length - st.n;
  $('more').hidden = left <= 0; $('more').textContent = tr('Показать ещё {n}', {n:Math.min(left, PAGE)});
  $('favBtn').setAttribute('aria-pressed', st.fav);
  badge();
}
function badge() {
  const n = cart.reduce((a, l) => a + l.n, 0);
  for (const [id, v] of [['favN', fav.size], ['cartN', n], ['favN2', fav.size], ['cartN2', n]]) { $(id).textContent = v; $(id).hidden = !v; }
}
const set = o => { Object.assign(st, {n:PAGE}, o); draw(); };
let tt; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 2200); };

// Страница товара
let cur;
const near = p => ITEMS.filter(x => x.cat == p.cat && x.id != p.id && !out(x)).sort((x, y) => Math.abs(x.price - p.price) - Math.abs(y.price - p.price)).slice(0, 12);
const otz = list => list.map(([post, , what, h]) => `<figure><button type="button" data-otz="${post}" aria-label="${tr('Отзыв покупателя: {s}', {s:tr(what)})}"><img src="img/otziv-${post}.webp" alt="" loading="lazy" width="369" height="${h}"></button><figcaption>${tr(what)}</figcaption></figure>`).join('');
function drawProduct(p) {
  cur = p;
  const radios = (name, title, a, pics) => `<fieldset><legend>${title}</legend><div class="opts">${a.map((v, i) => `<label><input type="radio" name="${name}" value="${esc(v)}"${a.length == 1 ? ' checked' : ''}><span>${pics ? `<img src="img/${pics[i]}.webp" alt="">` : ''}${esc(tr(v))}</span></label>`).join('')}</div></fieldset>`;
  const sim = near(p), seen = [...OTZIV].sort((a, b) => (b[1] == p.cat) - (a[1] == p.cat)).slice(0, 8); // сначала отзывы о похожем
  $('product').innerHTML = `<nav class="crumbs" aria-label="${tr('Путь по сайту')}"><button type="button" class="back" data-back="c/${p.cat}">${tr('← Назад')}</button><a href="#">${tr('Главная')}</a><a href="#c/${p.cat}">${CATS[p.cat]}</a></nav>
  <div class="pd"><div class="gal"><img id="shot" src="img/${p.pics[0]}.webp" alt="${esc(p.name)}"><button type="button" class="zbtn" data-zoom aria-label="${tr('Увеличить фото')}">${LOUPE}</button>${like(p)}${p.pics.length > 1 ? `<div class="th">${p.pics.map((s, i) => `<button type="button" data-shot="${s}" aria-pressed="${!i}" aria-label="${tr('Фото {n}', {n:i + 1})}"><img src="img/${s}.webp" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div>
  <form class="inf" id="buy"><h1 id="iName">${esc(p.name)}</h1><div class="big" id="iPrice">${priceHtml(p)}</div>${p.old ? saleTag(p) : ''}
  <p class="arr ${fast(p) ? 'f' : ''}">${p.days ? tr('Привезём {d}, если заказать сегодня', {d:arrive(p)}) : tr('Срок доставки уточним при заказе')}</p>
  ${p.opts.length ? radios('opt', tr('Вариант'), p.opts.map(o => o[0]), new Set(p.opts.map(o => o[2])).size > 1 && p.opts.map(o => o[2])) : ''}${p.sizes.length ? radios('size', tr('Размер'), p.sizes) : ''}
  ${p.ask || p.cat == 'box' ? `<label><span class="lab">${p.cat == 'box' ? tr('Твой размер и любимый цвет') : tr('Пожелания по аромату и цвету')}</span><input class="fld" name="note" maxlength="120"></label>` : ''}
  ${p.engrave && p.price ? `<label><span class="lab">${tr('Гравировка: имя или надпись, по желанию')}</span><input class="fld" name="engrave" maxlength="40"></label>` : ''}
  <p class="err" id="err" role="alert" hidden></p>
  <div class="act"><b class="act-price">${priceText(p)}</b>${p.price ? `<button class="btn"${out(p) ? ' disabled' : ''}>${out(p) ? tr('Нет в наличии') : tr('В корзину')}</button>` : `<a class="btn" href="https://t.me/${ADMIN}?text=${encodeURIComponent('Здравствуйте! Хочу узнать цену: ' + p.ru)}" target="_blank" rel="noopener">${tr('Узнать цену в Telegram')}</a>`}</div>
  <a class="seller" href="${storeUrl(p.shop)}">${ava(p.shop, 44)}<span class="who"><small>${tr('Продавец')}</small><b>${SHOPS[p.shop]}</b><small>${tr('Перейти в магазин')} · ${count(ITEMS.filter(x => x.shop == p.shop).length)}</small></span></a>
  <ul class="terms"><li><b>${tr('Доставка')}.</b> ${tr('Яндекс Такси, почта BTS по Узбекистану или самовывоз с Юнусабада.')}</li><li><b>${tr('Оплата')}.</b> ${tr('Предоплата 70–100%.')}</li><li><b>${tr('Возврат')}.</b> ${tr('Возврата и обмена нет, кроме брака. Перед заказом сверь размер.')}</li></ul></form></div>
  <section><h2>${tr('Описание')}</h2><p class="src">${esc(p.text)}</p>${p.post < 1e6 ? `<a class="more-link" href="https://t.me/nice_shop34/${p.post}" target="_blank" rel="noopener">${tr('Пост в канале')}</a>` : ''}</section>
  <div class="rev" id="rev" hidden></div>
  ${p.shop == 'nice' ? `<section><h2>${tr('Отзывы о магазине')}</h2><div class="otz-row">${otz(seen)}</div><a class="more-link" href="#store/reviews">${tr('Все отзывы')} ›</a></section>` : ''}
  ${sim.length ? `<section><h2>${tr('Похожие товары')}</h2><div class="grid">${sim.map(card).join('')}</div></section>` : ''}`;
  for (const f of hooks.item) f(p);
}
$('product').addEventListener('change', e => {
  $('err').hidden = true;
  const b = $('product').querySelector('.act [data-cart]'); // выбрал другое — кнопка снова кладёт в корзину
  if (b) { b.textContent = tr('В корзину'); b.type = 'submit'; delete b.dataset.cart; }
  if (e.target.name == 'opt') {
    const o = cur.opts.find(o => o[0] == e.target.value), price = sum(o[1] || cur.price), bar = $('product').querySelector('.act-price');
    $('iPrice').textContent = price; if (bar) bar.textContent = price;
    $('product').querySelector(`[data-shot="${o[2]}"]`)?.click();
  }
});
$('product').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), opt = f.get('opt') || '', size = f.get('size') || '', note = (f.get('note') || '').trim(), engrave = (f.get('engrave') || '').trim();
  if (out(cur) || !cur.price) return;
  const miss = [cur.opts.length && !opt && tr('вариант'), cur.sizes.length && !size && tr('размер')].filter(Boolean);
  if (miss.length) { $('err').textContent = tr('Выбери {x}', {x:miss.join(tr(' и '))}); $('err').hidden = false; toast($('err').textContent); return; }
  if (!add({id:cur.id, opt, size, note, engrave})) return;
  const b = e.target.querySelector('.act .btn');
  b.textContent = tr('Добавлено. Открыть корзину'); b.type = 'button'; b.dataset.cart = '';
});
const inCart = id => cart.reduce((a, l) => a + (l.id == id ? l.n : 0), 0);
const full = id => byId.get(id).stock != null && inCart(id) >= byId.get(id).stock;
function keep() { save('cart', cart); for (const f of hooks.change) f(); }
function add(l) {
  if (full(l.id)) { toast(tr('Больше нет в наличии')); return false; }
  const same = cart.find(c => c.id == l.id && c.opt == l.opt && c.size == l.size && c.note == l.note && (c.engrave || '') == (l.engrave || ''));
  same ? same.n++ : cart.push({...l, n:1});
  keep(); badge(); toast(tr('Добавлено в корзину'));
  return true;
}

// Корзина и заказ
const cost = l => { const p = byId.get(l.id); return p.opts.find(o => o[0] == l.opt)?.[1] || p.price; };
const total = () => cart.reduce((a, l) => a + cost(l) * l.n, 0);
const info = l => [l.opt && tr(l.opt), l.size && tr('размер {s}', {s:tr(l.size)}), l.engrave && tr('гравировка: {s}', {s:l.engrave}), l.note].filter(Boolean).join(', ');
const infoRu = l => [l.opt, l.size && 'размер ' + l.size, l.engrave && 'гравировка: ' + l.engrave, l.note].filter(Boolean).join(', '); // менеджеру пишем по-русски
const form = {name:'', way:'Яндекс Такси', note:'', phone:'', ...load('form', {})};
function orderText() {
  return ['Здравствуйте! Хочу заказать:', '', ...cart.map((l, i) => { const p = byId.get(l.id); return `${i + 1}. ${p.ru}${p.shop != 'nice' ? ` [${SHOPS[p.shop]}]` : ''}${infoRu(l) ? ` (${infoRu(l)})` : ''}, ${l.n} шт, ${sumRu(cost(l) * l.n)}${p.post < 1e6 ? `\nhttps://t.me/nice_shop34/${p.post}` : ''}`; }), '', `Итого: ${sumRu(total())} без доставки`, `Доставка: ${form.way}`, form.name && `Имя: ${form.name}`, form.note && `Комментарий: ${form.note}`].filter((s, i, a) => s || i < a.length - 2).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function drawCart() {
  const top = $('cart').querySelector('.body')?.scrollTop || 0;
  $('cart').innerHTML = `${X}<h2 id="cName">${tr('Корзина')}</h2>` + (cart.length ? `<div class="body">${cart.map((l, i) => { const p = byId.get(l.id); return `<div class="row"><img src="img/${p.post}_t.webp" alt=""><div>${esc(p.name)}<small>${esc(info(l))}</small><small>${arrive(p)}</small><div class="qty"><b>${sum(cost(l) * l.n)}</b><div><button data-q="${i},-1" aria-label="${tr('Меньше')}">−</button><span>${l.n}</span><button data-q="${i},1" aria-label="${tr('Больше')}">+</button></div></div></div></div>`; }).join('')}
  <label><span class="lab">${tr('Доставка')}</span><select class="fld" id="way">${['Яндекс Такси', 'Почта BTS', 'Самовывоз, Юнусабад'].map(w => `<option value="${w}"${w == form.way ? ' selected' : ''}>${tr(w)}</option>`).join('')}</select></label>
  <label><span class="lab">${tr('Имя')}</span><input class="fld" id="name" autocomplete="name" value="${esc(form.name)}"></label>
  <label><span class="lab">${tr('Комментарий')}</span><textarea class="fld" id="note">${esc(form.note)}</textarea></label></div>
  <div class="foot"><div class="sum"><span>${tr('Итого')}</span><span>${sum(total())}</span></div><small>${tr('Доставка отдельно. Предоплата 70–100% после подтверждения.')}</small>
  <a class="btn" id="send" target="_blank" rel="noopener" href="#">${tr('Отправить заказ в Telegram')}</a><button class="copy" id="copy">${tr('Скопировать текст заказа')}</button></div>`
  : `<div class="body"><p>${tr('Пока пусто. Добавь что-нибудь из каталога.')}</p></div>`);
  for (const f of hooks.cart) f($('cart'));
  link(); const b = $('cart').querySelector('.body'); b.scrollTop = top;
}
function link() { if ($('send')) $('send').href = `https://t.me/${ADMIN}?text=${encodeURIComponent(orderText())}`; }
$('cart').addEventListener('input', e => { if (e.target.id in form) { form[e.target.id] = e.target.value; save('form', form); link(); } });
$('cart').addEventListener('click', async e => {
  const q = e.target.closest('[data-q]');
  if (q) { const [i, d] = q.dataset.q.split(',').map(Number); if (d > 0 && full(cart[i].id)) return toast(tr('Больше нет в наличии')); if ((cart[i].n += d) < 1) cart.splice(i, 1); keep(); drawCart(); badge(); }
  if (e.target.id == 'copy') { try { await navigator.clipboard.writeText(orderText()); toast(tr('Текст заказа скопирован')); } catch { toast(tr('Не получилось скопировать, отправь через Telegram')); } }
});

// Навигация: #p/ID — страница товара, #s/запрос — поиск, #store — страница магазина.
// Каждый переход добавляет запись в историю, поэтому «Назад» ведёт на прошлую страницу и на то же место.
let shown = '', home = {}, homeY = 0; // shown: '' главная, 's/запрос', 'c' каталог, 'c/раздел', 'fav', 'hand', 'p/ID', 'store', 'store/reviews', 'store/about'
const TITLE = document.title;
history.scrollRestoration = 'manual';
const memo = new Map(); // запись истории → что было на экране: прокрутка, фильтры, выбор на странице товара
const newEntry = d => ({k:Date.now().toString(36) + Math.random().toString(36).slice(2), d}); // d: сколько страниц сайта позади
if (!history.state?.k) history.replaceState(newEntry(0), '');
let entry = history.state;
function view(v) {
  if (v === shown) return;
  if (!shown) { home = {cat:st.cat, speed:st.speed, size:st.size, min:st.min, max:st.max, n:st.n}; homeY = scrollY; }
  shown = v;
  hideSug();
  const [kind, ...rest] = v.split('/'), arg = rest.join('/'), inCat = kind == 'c' && !!arg, item = kind == 'p' && byId.get(+arg), store = kind == 'store';
  const shop = store && Object.hasOwn(SHOPS, rest[0] ?? '') ? rest[0] : 'nice', tab = store ? rest[shop == 'nice' ? 0 : 1] || '' : '';
  document.body.className = !v ? '' : v == 'c' ? 'listing oncat' : inCat ? 'listing incat' : item ? 'listing onproduct' : tab ? 'listing stab' : 'listing';
  document.title = item ? `${item.name} — Nice Shop` : store ? (shop == 'nice' ? `Nice Shop — ${tr('О магазине')}` : `${SHOPS[shop]} — Nice Shop`) : TITLE;
  $('product').hidden = !item;
  $('storePage').hidden = !store;
  $('catalog').hidden = v != 'c';
  $('res').hidden = !v || v == 'c' || !!item || store;
  $('handPage').hidden = v != 'hand';
  $('q').value = kind == 's' ? arg : '';
  if (item) drawProduct(item);
  else {
    $('resT').textContent = kind == 's' ? tr('Поиск: «{q}»', {q:arg}) : inCat ? CATS[arg] : v == 'fav' ? tr('Избранное') : v == 'hand' ? tr('Ручная работа') : '';
    $('back').href = inCat ? '#c' : '#';
    $('back').textContent = inCat ? tr('← Каталог') : tr('← На главную');
    const clean = {cat:'', speed:'', size:'', q:'', fav:false, hand:false, shop:'', min:0, max:0};
    set(!v ? {...home, q:'', fav:false, hand:false, shop:''} : kind == 's' ? {...clean, q:arg} : inCat ? {...clean, cat:arg} : store ? {...clean, shop} : {...clean, fav:v == 'fav', hand:v == 'hand'});
    $('size').value = st.size; $('min').value = st.min || ''; $('max').value = st.max || '';
    if (store) drawStore(shop, tab);
  }
  for (const t of $('tabs').children) t.classList.toggle('on', t.dataset.tab == (v ? kind : 'home'));
  scrollTo(0, v ? 0 : homeY);
}
function drawStore(shop, tab) {
  const list = ITEMS.filter(p => p.shop == shop), sections = new Set(list.map(p => p.cat)).size, soon = list.filter(p => fast(p) && !out(p)).length;
  $('storeAva').innerHTML = ava(shop, 72);
  $('storeName').textContent = SHOPS[shop];
  $('storeSub').textContent = shop == 'nice' ? tr('Ташкент, заказ через Telegram') : tr('Заказ оформляется через Nice Shop');
  $('storeNums').textContent = [count(list.length), LANG == 'uz' ? `${sections} ta bo‘lim` : `${sections} ${plural(sections, 'раздел', 'раздела', 'разделов')}`, soon && tr('{n} за 1–3 дня', {n:soon})].filter(Boolean).join(' · ');
  $('storeChannel').hidden = shop != 'nice';
  const [goods, reviews, about] = $('storeTabs').children, to = storeUrl(shop) + (tab ? '/' + tab : '');
  goods.setAttribute('href', storeUrl(shop));
  reviews.hidden = shop != 'nice'; // скриншоты отзывов есть только у Nice Shop
  about.setAttribute('href', storeUrl(shop) + '/about');
  for (const a of [goods, reviews, about]) a.setAttribute('aria-current', a.getAttribute('href') == to);
  $('storeReviews').hidden = tab != 'reviews';
  $('storeAbout').hidden = tab != 'about';
  $('storeAbout').querySelector('dl').innerHTML = $('how').querySelector('dl').innerHTML; // те же условия, что в «Как заказать»
  if (tab == 'reviews') for (const f of hooks.store) f();
}
function route(saved) {
  let h = location.hash.slice(1);
  try { h = decodeURIComponent(h); } catch {}
  if ($('zoom').open) $('zoom').close(); // «Назад» в браузере
  const m = h.match(/^p\/(\d+)$/);
  view(m ? (byId.has(+m[1]) ? h : '') : h == 'c' || h == 'fav' || h == 'hand' || /^store(\/(reviews|about)|\/(hand|yoho)(\/about)?)?$/.test(h) || (h.startsWith('c/') && Object.hasOwn(CATS, h.slice(2))) || (h.startsWith('s/') && h.slice(2).trim()) ? h : '');
  if (saved?.v === shown) restore(saved);
}
function remember() {
  const s = {y:scrollY, v:shown, st:{...st}};
  if (shown.startsWith('p/')) Object.assign(s, {form:[...new FormData($('buy'))], shot:$('shot').getAttribute('src').slice(4, -5)});
  memo.set(entry.k, s);
}
function restore(s) {
  if (shown.startsWith('p/')) {
    for (const [name, value] of s.form) {
      const els = [...$('buy').querySelectorAll(`[name="${name}"]`)];
      if (els[0]?.type == 'radio') els.find(el => el.value == value)?.click(); else if (els[0]) els[0].value = value;
    }
    $('product').querySelector(`[data-shot="${s.shot}"]`)?.click();
  } else if (shown != 'c') {
    set(s.st); // фильтры и «Показать ещё», иначе не к чему прокручивать
    $('size').value = st.size; $('min').value = st.min || ''; $('max').value = st.max || ''; $('sort').value = st.sort;
  }
  scrollTo(0, s.y);
}
function visit(h) {
  remember();
  history.pushState(newEntry(entry.d + 1), '', h ? '#' + h : location.pathname + location.search);
  entry = history.state;
  route();
}
function navigate(h) {
  if (h == location.hash.slice(1)) return scrollTo(0, 0);
  const who = s => s.match(/^store\/(hand|yoho)/)?.[1] || '';
  if (h.startsWith('store') && shown.startsWith('store') && who(h) == who(shown)) { history.replaceState(entry, '', '#' + h); return route(); } // вкладки магазина не копят историю
  visit(h);
}
const back = fallback => entry.d ? history.back() : navigate(fallback); // пришли по прямой ссылке — не уходим с сайта
addEventListener('popstate', () => {
  remember();
  const anchor = !history.state?.k; // переход по якорю (#shop): браузер прокрутит сам
  if (anchor) history.replaceState(newEntry(entry.d + 1), '');
  entry = history.state;
  route(anchor ? null : memo.get(entry.k));
});
function openProduct(id, opt) {
  if (!byId.has(id)) return;
  $('q').blur();
  navigate('p/' + id);
  if (opt) for (const r of $('product').querySelectorAll('[name=opt]')) if (r.value == opt) r.click();
}
// Фото крупно: на весь экран; тап, щипок или колесо приближают, свайп и стрелки листают
const zm = {list:[], i:0, s:1, x:0, y:0}, stage = $('zstage'), big = $('zimg'), fingers = new Map();
let down, pinch;
function zoomDraw() {
  const mx = Math.max(0, (big.offsetWidth * zm.s - stage.clientWidth) / 2), my = Math.max(0, (big.offsetHeight * zm.s - stage.clientHeight) / 2);
  zm.x = Math.max(-mx, Math.min(mx, zm.x)); zm.y = Math.max(-my, Math.min(my, zm.y)); // фото нельзя утащить за край
  big.style.transform = `translate(${zm.x}px, ${zm.y}px) scale(${zm.s})`;
  stage.classList.toggle('in', zm.s > 1);
}
function zoomTo(s, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) { // точка под пальцем остаётся на месте
  const px = cx - stage.clientWidth / 2, py = cy - stage.clientHeight / 2, next = Math.max(1, Math.min(4, s)), k = next / zm.s;
  Object.assign(zm, {s:next, x:px - (px - zm.x) * k, y:py - (py - zm.y) * k});
  zoomDraw();
}
function zoomShow(i) {
  zm.i = (i + zm.list.length) % zm.list.length;
  Object.assign(zm, {s:1, x:0, y:0});
  big.src = `img/${zm.list[zm.i]}.webp`;
  big.alt = zm.alt;
  zoomDraw();
  $('zcount').textContent = `${zm.i + 1} / ${zm.list.length}`;
}
function zoomOpen(list, at, alt) {
  Object.assign(zm, {list, alt});
  for (const el of $('zoom').querySelectorAll('.znav, .zcount')) el.hidden = list.length < 2;
  $('zoom').showModal();
  zoomShow(Math.max(0, list.indexOf(at)));
}
const span = () => { const [a, b] = [...fingers.values()]; return {d:Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x:(a.clientX + b.clientX) / 2, y:(a.clientY + b.clientY) / 2}; };
stage.onpointerdown = e => {
  if (e.button > 0) return;
  stage.setPointerCapture(e.pointerId);
  if (!fingers.size) down = {x:e.clientX, y:e.clientY};
  fingers.set(e.pointerId, e);
  if (fingers.size == 2) { pinch = span().d; down.moved = down.multi = true; }
};
stage.onpointermove = e => {
  const was = fingers.get(e.pointerId); if (!was) return;
  fingers.set(e.pointerId, e);
  if (fingers.size == 2) { const two = span(); zoomTo(zm.s * two.d / pinch, two.x, two.y); pinch = two.d; return; }
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
  if (zm.s > 1) { zm.x += e.clientX - was.clientX; zm.y += e.clientY - was.clientY; zoomDraw(); }
};
stage.onpointerup = e => {
  if (!fingers.delete(e.pointerId) || fingers.size) return;
  const dx = e.clientX - down.x, dy = e.clientY - down.y;
  if (!down.multi && zm.s == 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { if (zm.list.length > 1) zoomShow(zm.i + (dx < 0 ? 1 : -1)); return; }
  if (down.moved) return;
  const r = big.getBoundingClientRect(); // тап мимо фото закрывает
  if (zm.s == 1 && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) return $('zoom').close();
  zoomTo(zm.s > 1 ? 1 : 2.5, e.clientX, e.clientY);
};
stage.onpointercancel = e => fingers.delete(e.pointerId);
stage.addEventListener('wheel', e => { e.preventDefault(); zoomTo(zm.s * Math.exp(-e.deltaY / (e.ctrlKey ? 100 : 500)), e.clientX, e.clientY); }, {passive:false});
$('zoom').addEventListener('keydown', e => {
  if (e.key == 'ArrowLeft' || e.key == 'ArrowRight') { e.preventDefault(); if (zm.list.length > 1) zoomShow(zm.i + (e.key == 'ArrowRight' ? 1 : -1)); }
  if (e.key == '+' || e.key == '=') zoomTo(zm.s * 1.4);
  if (e.key == '-') zoomTo(zm.s / 1.4);
});
$('zoom').addEventListener('click', e => { const b = e.target.closest('[data-close], [data-z]'); if (b) b.dataset.z ? zoomShow(zm.i + +b.dataset.z) : $('zoom').close(); });
// после закрытия на странице товара остаётся то фото, на котором остановились
$('zoom').addEventListener('close', () => { fingers.clear(); $('product').querySelector(`[data-shot="${zm.list[zm.i]}"]`)?.click(); });
$('product').addEventListener('click', e => { if (e.target.id == 'shot' || e.target.closest('[data-zoom]')) zoomOpen(cur.pics, $('shot').getAttribute('src').slice(4, -5), cur.name); });
$('cart').addEventListener('click', e => { if (e.target == $('cart') || e.target.closest('[data-close]')) $('cart').close(); });

document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset, href = t.getAttribute('href');
  if (t.classList.contains('brand') || d.tab == 'home') homeY = 0;
  if ('cat' in d) { const x = $('cats').scrollLeft; set({cat:d.cat}); $('cats').scrollLeft = x; }
  if ('speed' in d) set({speed:d.speed});
  if ('fresh' in d) $('sort').value = st.sort = 'new';
  if ('reset' in d) { $('size').value = $('min').value = $('max').value = ''; set({speed:'', size:'', min:0, max:0, ...(shown.startsWith('c/') ? {} : {cat:''})}); }
  if (d.like) { const id = +d.like; fav.has(id) ? fav.delete(id) : fav.add(id); save('fav', [...fav]); t.setAttribute('aria-pressed', fav.has(id)); badge(); if (st.fav) draw(); }
  if (d.open) openProduct(+d.open, d.opt);
  if (d.buy) { const p = byId.get(+d.buy); needsChoice(p) ? openProduct(p.id) : add({id:p.id, opt:'', size:p.sizes[0] || '', note:''}); }
  if (d.shot) { $('shot').src = `img/${d.shot}.webp`; for (const b of t.parentNode.children) b.setAttribute('aria-pressed', b == t); }
  if (d.otz) zoomOpen(OTZIV.map(r => 'otziv-' + r[0]), 'otziv-' + d.otz, tr('Отзыв покупателя'));
  if ('cart' in d) { drawCart(); $('cart').showModal(); }
  if ('back' in d) back(d.back);
  // ссылка на другую страницу сайта (а не якорь на этой же) — переход через историю
  if (href?.startsWith('#') && !(e.ctrlKey || e.metaKey || e.shiftKey) && !(href.length > 1 && $(href.slice(1)))) { e.preventDefault(); navigate(href.slice(1)); }
});
$('more').onclick = () => { st.n += PAGE; draw(); };
$('favBtn').onclick = () => navigate(shown == 'fav' ? '' : 'fav');
$('cartBtn').onclick = $('cartTab').onclick = () => { drawCart(); $('cart').showModal(); };

// Поиск: список с мини-фото под полем, а по Enter или «Найти» — отдельная страница
let active = -1;
function hideSug() { $('sug').hidden = true; active = -1; $('q').setAttribute('aria-expanded', false); $('q').removeAttribute('aria-activedescendant'); }
function suggest() {
  const want = words($('q').value);
  if (!want.length) return hideSug();
  const inName = p => want.every(w => norm(p.name).includes(w));
  const list = ITEMS.filter(p => want.every(w => p.find.includes(w))).sort((a, b) => inName(b) - inName(a) || b.post - a.post);
  $('sug').innerHTML = list.length
    ? list.slice(0, 6).map((p, i) => `<button type="button" role="option" tabindex="-1" id="sug${i}" data-open="${p.id}"><img src="img/${p.post}_t.webp" alt=""><span><b>${esc(p.name)}</b><small>${priceText(p)}${fast(p) ? ' · ' + tr('1–3 дня') : ''}</small></span></button>`).join('') + `<button role="option" tabindex="-1" id="sugAll" class="all">${tr('Все результаты: {n}', {n:list.length})}</button>`
    : `<p>${tr('Такого в каталоге нет.')} <a href="https://t.me/${ADMIN}" target="_blank" rel="noopener">${tr('Спросить в Telegram')}</a></p>`;
  hideSug(); $('sug').hidden = false; $('sug').scrollTop = 0; $('q').setAttribute('aria-expanded', true);
}
$('q').oninput = $('q').onfocus = suggest;
$('q').onkeydown = e => {
  if (e.key == 'Tab' || e.key == 'Escape') return hideSug();
  const o = $('sug').hidden ? [] : [...$('sug').querySelectorAll('[role=option]')];
  if (!o.length) return;
  if (e.key == 'ArrowDown' || e.key == 'ArrowUp') {
    e.preventDefault();
    active = e.key == 'ArrowDown' ? (active + 1) % o.length : (active <= 0 ? o.length : active) - 1;
    o.forEach((x, i) => x.setAttribute('aria-selected', i == active));
    $('q').setAttribute('aria-activedescendant', o[active].id);
    o[active].scrollIntoView({block:'nearest'});
  }
  if (e.key == 'Enter' && active >= 0) { e.preventDefault(); o[active].click(); }
};
$('search').onsubmit = e => {
  e.preventDefault();
  const q = $('q').value.trim();
  if (!q) return $('q').focus();
  hideSug(); $('q').blur();
  navigate('s/' + encodeURIComponent(q));
};
addEventListener('pointerdown', e => { if (!$('search').contains(e.target)) hideSug(); });
$('sort').onchange = e => set({sort:e.target.value});
$('size').onchange = e => set({size:e.target.value});
$('min').oninput = $('max').oninput = e => set({[e.target.id]:+e.target.value || 0});

const all = [...new Set(ITEMS.flatMap(p => p.sizes))], rank = s => ORDER.includes(s) ? ORDER.indexOf(s) : 50 + parseInt(s);
$('size').innerHTML = `<option value="">${tr('Все размеры')}</option>` + all.sort((a, b) => rank(a) - rank(b)).map(s => `<option value="${esc(s)}">${esc(tr(s))}</option>`).join('');
const HANG = '<svg viewBox="0 0 120 52" aria-hidden="true"><path d="M60 26v-6c0-3 7-4 7-10a7 7 0 0 0-14 0"/><path d="M60 26 8 50h104Z"/></svg>';
$('rail').innerHTML = ITEMS.filter(p => fast(p) && !out(p) && ['tops', 'bottoms', 'outer', 'wear'].includes(p.cat)).slice(0, 14).map((p, i) => `<button class="hang" style="--i:${i}" data-open="${p.id}">${HANG}<img src="img/${p.post}_t.webp" alt="" width="480" height="533"><span><strong>${priceText(p)}</strong>${esc(p.name)}</span></button>`).join('');
$('hero').hidden = !$('rail').children.length;
const bx = ITEMS.filter(p => p.cat == 'box');
$('boxes').hidden = !bx.length;
if (bx.length) $('boxes').innerHTML = `<div><h2>${tr('Секретные боксы')}</h2><p>${tr('Выбираешь только сумму, остальное узнаёшь при открытии. Собираем под твой размер одежды и любимый цвет.')}</p><div class="bx">${bx.flatMap(p => p.opts.map(o => `<button data-open="${p.id}" data-opt="${esc(o[0])}"><span>${esc(p.opts.length > 1 ? p.name : p.name.replace(/^Секретный бокс | sirli boksi$/, ''))}</span><span>${sum(o[1] || p.price)}</span></button>`)).join('')}</div></div><img src="img/${bx.find(p => p.opts.length > 1)?.pics[0] || bx[0].pics[0]}.webp" alt="${tr('Коробки с подарками')}" loading="lazy">`;
$('give').hidden = now >= new Date(2027, 0, 5);
const hm = ITEMS.filter(p => p.hand), first = test => hm.find(test);
$('handBanner').hidden = !hm.length;
$('handPics').innerHTML = [first(p => p.cat == 'candles'), first(p => p.cat == 'flowers'), first(p => /картина/i.test(p.ru))].filter(Boolean).map(p => `<button type="button" data-open="${p.id}"><img src="img/${p.post}_t.webp" alt="${esc(p.name)}" loading="lazy"></button>`).join('');
// заказ своего изделия: то же сообщение в Telegram, что и из корзины
const wishLink = () => { $('wishSend').href = `https://t.me/${ADMIN}?text=${encodeURIComponent('Здравствуйте! Хочу заказать изделие ручной работы:\n' + $('wish').value.trim())}`; };
$('wish').oninput = wishLink; wishLink();
$('wishSend').onclick = e => { if ($('wish').value.trim()) return; e.preventDefault(); toast(tr('Напиши, что сделать')); $('wish').focus(); };

// Баннеры с новостями на главной. Чтобы добавить или убрать новость, меняй этот список.
const fresh = ITEMS.filter(p => p.price && !out(p)).sort((a, b) => b.post - a.post);
const gift = cat => ITEMS.find(p => p.cat == cat && fast(p) && !out(p));
const NEWS = [
  SPEED.ny && {tone:'green', title:tr('Успеет к Новому году'), text:tr('Эти вещи уже в Ташкенте. Закажи до 28 декабря.'), btn:tr('Выбрать подарок'), href:'#shop', data:'data-speed="fast" data-cat=""', pics:[gift('candles'), gift('flowers') || gift('home')]},
  now < new Date(2027, 0, 5) && {tone:'tan', title:tr('Розыгрыш до 4 января'), text:tr('Картина 50×70, бокс-сюрприз и Telegram Premium на год.'), btn:tr('Как участвовать'), href:'#give', pics:[byId.get(2000643), bx[1] || bx[0]]},
  {tone:'cream', title:tr('Новинки в магазине'), text:tr('Кольца, кулоны, брелоки и носки на подарок.'), btn:tr('Смотреть'), href:'#shop', data:'data-reset data-fresh', pics:fresh.slice(0, 2)},
  bx.length && {tone:'ink', title:tr('Секретный бокс'), text:tr('Выбираешь только сумму, остальное сюрприз.'), btn:tr('Выбрать бокс'), href:'#boxes', pics:bx.slice(0, 2)},
].filter(Boolean);
const track = $('slides');
track.innerHTML = NEWS.map((n, i) => `<a class="slide ${n.tone}" href="${n.href}" ${n.data || ''}><div><h2>${n.title}</h2><p>${n.text}</p><span class="btn">${n.btn}</span></div><div class="pics">${n.pics.filter(Boolean).map(p => `<img src="img/${p.post}_t.webp" alt=""${i ? ' loading="lazy"' : ''}>`).join('')}</div></a>`).join('');
$('newsDots').innerHTML = NEWS.map((_, i) => `<button type="button" aria-label="${tr('Баннер {n}', {n:i + 1})}"></button>`).join('');
const step = () => track.children[1] ? track.children[1].offsetLeft - track.children[0].offsetLeft : 1;
const at = () => Math.round(track.scrollLeft / (step() || 1));
const go = i => track.scrollTo({left:(i + NEWS.length) % NEWS.length * step(), behavior:calm() ? 'auto' : 'smooth'});
const mark = () => [...$('newsDots').children].forEach((b, i) => b.setAttribute('aria-current', i == at()));
track.onscroll = mark; mark();
$('newsDots').onclick = e => { const i = [...$('newsDots').children].indexOf(e.target); if (i >= 0) go(i); };
$('newsPrev').onclick = () => go(at() - 1);
$('newsNext').onclick = () => go(at() + 1);
// сами листаются раз в 5 секунд, но не пока на них смотрят пальцем или мышью
let hold = 0;
$('news').addEventListener('pointerdown', () => hold = Date.now() + 12000);
setInterval(() => {
  if (!shown && !document.hidden && Date.now() > hold && !$('news').matches(':hover, :focus-within') && !document.querySelector('dialog[open]')) go(at() + 1);
}, 5000);
$('tiles').innerHTML = (hm.length ? `<a class="tile hm" href="#hand"><img src="img/${(first(p => p.cat == 'flowers') || hm[0]).post}_t.webp" alt="" loading="lazy"><b>${tr('Ручная работа')}</b><small>${count(hm.length)}</small></a>` : '') + Object.entries(CATS).map(([k, v]) => { const a = ITEMS.filter(p => p.cat == k); return a.length ? `<a class="tile" href="#c/${k}"><img src="img/${a[0].post}_t.webp" alt="" loading="lazy"><b>${v}</b><small>${count(a.length)}</small></a>` : ''; }).join('');
// отзывы на странице магазина
$('otz').innerHTML = otz(OTZIV);
// Крутилка образов: три барабана, понравившееся можно закрепить
const SLOTS = [
  {title:tr('верх'), test:p => p.cat == 'tops' || p.cat == 'outer'},
  {title:tr('низ'), test:p => p.cat == 'bottoms' || (p.cat == 'wear' && /юбк/i.test(p.ru) && !/комплект/i.test(p.ru))},
  {title:tr('сумку или аксессуар'), test:p => p.cat == 'bags' || (p.cat == 'acc' && /кепк|очк|галстук|шапк/i.test(p.ru))},
];
const look = {items:[], pin:[], opt:[], size:'', ny:false, busy:false};
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fits = (p, s) => !s || !p.sizes.length || p.sizes.some(x => x.split('-').includes(s));
const pool = i => ITEMS.filter(p => SLOTS[i].test(p) && !out(p) && fits(p, look.size) && (!look.ny || (p.days && p.days[1] <= nyDays)));
const pick = (list, not) => { const a = list.length > 1 ? list.filter(p => p != not) : list; return a[Math.random() * a.length | 0]; };
const sizeFor = p => p.sizes.length == 1 ? p.sizes[0] : p.sizes.find(x => x.split('-').includes(look.size)) || '';
const thumb = p => `<img src="img/${p.post}_t.webp" alt="">`;
const postUrl = p => `https://t.me/nice_shop34/${p.post}`;

$('reels').innerHTML = SLOTS.map((s, i) => `<div class="reel"><div class="frame"><button class="win"><span class="strip"></span></button>
  <button class="pin" data-pin="${i}" aria-pressed="false" aria-label="${tr('Закрепить {s}', {s:s.title})}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></button></div>
  <div class="arrows"><button data-step="${i},-1" aria-label="${tr('Назад, {s}', {s:s.title})}">‹</button><button data-step="${i},1" aria-label="${tr('Дальше, {s}', {s:s.title})}">›</button></div>
  <strong></strong><span class="nm"></span><select data-var="${i}" aria-label="${tr('Цвет, {s}', {s:s.title})}"></select></div>`).join('');

function showReel(i) {
  const el = $('reels').children[i], p = look.items[i], win = el.querySelector('.win'), color = el.querySelector('select');
  el.querySelector('.strip').innerHTML = p ? thumb(p) : '';
  if (p) win.dataset.open = p.id; else delete win.dataset.open;
  win.setAttribute('aria-label', p ? tr('Открыть: {s}', {s:p.name}) : tr('Пусто'));
  el.querySelector('strong').textContent = p ? priceText(p) : '';
  el.querySelector('.nm').textContent = p ? p.name : tr('Нет в этом размере');
  color.hidden = !p?.opts.length;
  color.innerHTML = `<option value="">${tr('Цвет?')}</option>` + (p?.opts || []).map(o => `<option value="${esc(o[0])}"${o[0] == look.opt[i] ? ' selected' : ''}>${esc(tr(o[0]))}</option>`).join('');
  el.querySelector('.pin').setAttribute('aria-pressed', !!look.pin[i]);
}
function showTotal() {
  const a = look.items.filter(Boolean), late = Math.max(0, ...a.map(p => p.days?.[1] || 0));
  $('lookTotal').innerHTML = a.length ? `${sum(a.reduce((s, p) => s + p.price, 0))}<small>${late ? tr('Закажешь сегодня, всё будет у тебя до {d}', {d:dm(addDays(late))}) : tr('Срок уточним')}</small>` : tr('Таких вещей сейчас нет');
  $('lookShare').hidden = !a.length;
  if (a.length) $('lookShare').href = `https://t.me/share/url?url=${encodeURIComponent(postUrl(a[0]))}&text=${encodeURIComponent(tr('Как тебе такой образ?') + '\n' + a.map((p, i) => `${p.name}, ${priceText(p)}` + (i ? '\n' + postUrl(p) : '')).join('\n'))}`;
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
  if (!free.length) return toast(tr('Всё закреплено, открепи что-нибудь'));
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
  if (a.some(({p}) => p.sizes.length > 1 && !sizeFor(p))) { toast(tr('Выбери свой размер')); $('lookSize').focus(); return; }
  const blank = a.find(({p, i}) => p.opts.length && !look.opt[i]);
  if (blank) { toast(tr('Выбери цвет')); $('reels').children[blank.i].querySelector('select').focus(); return; }
  for (const {p, i} of a) add({id:p.id, opt:look.opt[i] || '', size:sizeFor(p), note:''});
  if (a.length) toast(tr('Весь образ в корзине'));
};
$('lookSize').innerHTML = `<option value="">${tr('Мой размер')}</option>` + ORDER.filter(s => !s.includes('-') && ITEMS.some(p => p.sizes.length && SLOTS.some(x => x.test(p)) && fits(p, s))).map(s => `<option>${s}</option>`).join('');
$('lookNy').hidden = nyDays < 3;
for (const i of [0, 1, 2]) put(i, pick(pool(i)) || null);
// первый раз крутим сами, когда человек долистал до барабанов
if (!calm()) new IntersectionObserver((seen, io) => { if (seen[0].isIntersecting) { io.disconnect(); spin(); } }, {threshold:.6}).observe($('reels'));

// отсчёт до конца распродажи
setInterval(() => { for (const el of document.querySelectorAll('[data-until]')) { const ms = el.dataset.until - Date.now(); el.textContent = ms > 0 ? `−${el.dataset.pct}% · ${timeLeft(ms)}` : tr('Распродажа закончилась'); } }, 1000);
window.NS = {$, tr, esc, sum, toast, X, LANG, byId, hooks, form, dm, hideSug,
  lines: () => cart.map(({id, opt, size, note, engrave, n}) => ({id, opt, size, note, engrave, n})),
  clear: () => { cart = []; keep(); badge(); },
  drawCart: () => drawCart(), current: () => shown.startsWith('p/') ? cur : null, inStore: () => shown == 'store/reviews'};
draw(); route();
}
