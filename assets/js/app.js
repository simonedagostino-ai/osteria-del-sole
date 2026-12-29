/* =========================================================
   LUMIÈRE – application script (buildless, vanilla JS)
   Modules: 1 data · 2 helpers & toasts · 3 nav · 4 reveal
            5 counters · 6 hero (parallax/3D/particles/three)
            7 tilt · 8 experience · 9 menu · 10 gallery
            11 booking · 12 reviews · 13 misc · 14 orari
            15 cocktail 3D (three.js)
   Contents come from window.LUMIERE_CONTENT (loaded by /assets/js/content.js)
   and fall back to the built-in demo data when no backend is configured.
   ========================================================= */
var lumiereBoot = function () {
  'use strict';

  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduceMotion = motionQuery.matches;
  var U = 'https://images.unsplash.com/photo-';
  function img(id, w, h) {
    return U + id + '?w=' + w + (h ? '&h=' + h : '') + '&fit=crop&q=76&auto=format';
  }
  function photo(item, w, h) {
    if (!item) { return ''; }
    if (item.image) { return item.image; }
    var key = item.img || item.id;
    return key ? img(key, w, h) : '';
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- 1. Data ---------- */
  var DEFAULT_CATEGORIES = [
    { id: 'antipasti', label: 'Antipasti' },
    { id: 'primi', label: 'Primi' },
    { id: 'secondi', label: 'Secondi' },
    { id: 'dessert', label: 'Dessert' },
    { id: 'cocktail', label: 'Cocktail' }
  ];

  var DEFAULT_DISHES = [
    { c: 'antipasti', n: 'Tagliere del Sole', p: 19, id: '1600891964599-f61ba0e24092', d: 'Selezione di piccoli assaggi mediterranei: formaggi stagionati, olive, verdure grigliate e focaccia tiepida.', t: ['Da condividere', 'Vegetariano su richiesta'], a: 'Glutine, latte' },
    { c: 'antipasti', n: 'Carpaccio di Manzo', p: 18, id: '1504674900247-0877df9cc836', d: 'Fettine sottili di manzo crudo, scaglie di parmigiano, rucola selvatica e olio al tartufo.', t: ['Crudo', 'Signature'], a: 'Latte' },
    { c: 'antipasti', n: 'Insalata Mediterranea', p: 15, id: '1512621776951-a57141f2eefd', d: 'Verdure croccanti di stagione, ceci, avocado, semi tostati e condimento alle erbe fresche.', t: ['Vegano', 'Leggero'], a: 'Nessuno' },
    { c: 'antipasti', n: 'Grigliata di Mare', p: 22, id: '1476224203421-9ac39bcb3327', d: 'Pesce e molluschi scottati sulla brace, olio agli agrumi, sale marino e prezzemolo.', t: ['Senza glutine', 'Dal mare'], a: 'Molluschi, pesce' },
    { c: 'primi', n: 'Risotto allo Zafferano', p: 24, id: '1547592180-85f173990554', d: 'Riso Carnaroli mantecato allo zafferano, pomodorini confit, midollo e parmigiano 30 mesi.', t: ['Signature', 'Da due persone'], a: 'Latte' },
    { c: 'primi', n: 'Rigatoni al Pomodoro', p: 20, id: '1551183053-bf91a1d81141', d: 'Pasta di grano duro, pomodoro San Marzano, basilico fresco e olio extravergine.', t: ['Vegetariano', 'Classico'], a: 'Glutine' },
    { c: 'primi', n: 'Farfalle Estive', p: 19, id: '1473093295043-cdd812d0e601', d: 'Farfalle fresche con verdure croccanti, pesto di basilico e scaglie di mandorle tostate.', t: ['Vegetariano', 'Freddo'], a: 'Glutine, frutta a guscio' },
    { c: 'primi', n: 'Tagliolini Signature', p: 28, id: '1414235077428-338989a2e8c0', d: 'Pasta fresca all\u2019uovo, burro nocciola, crostacei e riduzione al prezzemolo: il piatto dello chef.', t: ['Signature', 'Pasta fresca'], a: 'Glutine, uova, crostacei' },
    { c: 'secondi', n: 'Filetto al Pepe Nero', p: 36, id: '1544025162-d76694265947', d: 'Filetto di manzo alla griglia, salsa al pepe nero in grani, verdure di stagione.', t: ['Carne', 'Cottura a scelta'], a: 'Latte' },
    { c: 'secondi', n: 'Tagliata con Patatine', p: 34, id: '1600891964092-4316c288032e', d: 'Tagliata di manzo con rucola, grana a scaglie e patatine al forno al rosmarino.', t: ['Carne', 'Da condividere'], a: 'Latte' },
    { c: 'secondi', n: 'Costolette Laccate', p: 32, id: '1432139555190-58524dae6a55', d: 'Costolette laccate alla birra scura, patate novelle e salsa agrodolce alla mela.', t: ['Carne', 'Laccato'], a: 'Glutine' },
    { c: 'secondi', n: 'Pollo Ruspante alle Erbe', p: 26, id: '1555939594-58d7cb561ad1', d: 'Petto di pollo ruspante marinato alle erbe, jus leggero e verdure al vapore.', t: ['Carne bianca', 'Leggero'], a: 'Nessuno' },
    { c: 'dessert', n: 'Soufflé al Cioccolato', p: 14, id: '1563805042-7684c019e1cb', d: 'Soufflé caldo al cioccolato fondente 70% con cuore liquido e gelato alla vaniglia.', t: ['Da preparare 15 min', 'Signature'], a: 'Glutine, uova, latte' },
    { c: 'dessert', n: 'Cheesecake ai Frutti Rossi', p: 12, id: '1565958011703-44f9829ba187', d: 'Base croccante, crema al formaggio vanigliata e coulis di frutti rossi freschi.', t: ['Al cucchiaio', 'Freddo'], a: 'Glutine, latte, uova' },
    { c: 'dessert', n: 'Torta al Cioccolato', p: 13, id: '1578985545062-69928b1d9587', d: 'Strati di pan di Spagna al cacao, ganache fondente e granella al cioccolato.', t: ['Al cucchiaio'], a: 'Glutine, uova, latte' },
    { c: 'dessert', n: 'Crêpes con Fragole', p: 12, id: '1587314168485-3236d6710814', d: 'Crêpes sottili farcite con crema leggera, fragole fresche e zucchero a velo.', t: ['Classico'], a: 'Glutine, uova, latte' },
    { c: 'cocktail', n: 'Negroni della casa', p: 16, id: '1514362545857-3bc16c4c7d1b', d: 'Distillato affumicato al legno, vermouth rosso, bitter alle erbe e scorza d\u2019arancia bruciata.', t: ['Signature', 'Affumicato'], a: 'Solfiti' },
    { c: 'cocktail', n: 'Golden Hour', p: 15, id: '1560512823-829485b8bf24', d: 'Distillato agrumato, passion fruit, sciroppo di miele e nota finale di zenzero.', t: ['Fresco', 'Fruttato'], a: 'Nessuno' },
    { c: 'cocktail', n: 'Negroni Affumicato', p: 15, id: '1536935338788-846bb9981813', d: 'Gin, vermouth rosso e bitter in parti uguali, affumicatura al legno di ciliegio.', t: ['Amaro', 'Classico rivisitato'], a: 'Solfiti' },
    { c: 'cocktail', n: 'Mediterranean Mojito', p: 14, id: '1551538827-9c037cb4f32a', d: 'Rum bianco, lime, menta fresca, soda e un tocco di basilico per una nota mediterranea.', t: ['Fresco', 'Ghiacciato'], a: 'Nessuno' },
    { c: 'cocktail', n: 'Gin Tonic Botanico', p: 15, id: '1513558161293-cdaf765ed2fd', d: 'Gin ai botanici mediterranei, tonica premium, lime e rametto di rosmarino.', t: ['Fresco', 'Low ABV su richiesta'], a: 'Nessuno' }
  ];

  var DEFAULT_EXPERIENCES = [
    { n: 'Fine Dining', kicker: 'Esperienza 01', img: '1414235077428-338989a2e8c0', d: 'Il cuore del progetto Lumière: una cucina contemporanea che lavora di sottrazione, dove ogni ingrediente ha un ruolo preciso. Il percorso degustazione accompagna l\u2019ospite attraverso cinque o sette portate, con abbinamenti vini scelti dal sommelier.', spec: ['5 o 7 portate', 'Sommelier dedicato', 'Menu vegetariano su richiesta'], list: ['Apertura con bocconcini dello chef', 'Percorso degustazione stagionale', 'Abbinamento vini o analcolico', 'Piccola pasticceria finale'] },
    { n: 'Cocktail Lounge', kicker: 'Esperienza 02', img: '1578474846511-04ba529f0b88', d: 'Dopo cena la sala cambia ritmo: luci più basse, musica discreta e un banco bar che diventa il centro della scena. Una carta di signature cocktail costruita per accompagnare la conversazione, non per interromperla.', spec: ['18 cocktail d\u2019autore', 'Banco bar in vista', 'Musica dal vivo il venerdì'], list: ['Signature cocktail e classici rivisitati', 'Angolo lounge con poltrone', 'Selezione di distillati e amari', 'Snack salati dalla cucina'] },
    { n: 'Private Events', kicker: 'Esperienza 03', img: '1592861956120-e524fc739696', d: 'Una sala riservata per cene private, compleanni, anniversari ed eventi aziendali. Il menu si costruisce insieme allo chef, il servizio è dedicato e gli orari si adattano alla serata.', spec: ['Fino a 24 ospiti', 'Menu su misura', 'Servizio dedicato'], list: ['Sala privata separata', 'Menu costruito con lo chef', 'Allestimento personalizzabile', 'Referente di sala per l\u2019intera serata'] }
  ];

  var DEFAULT_GALLERY = [
    { id: '1552566626-52f8b828add9', cap: 'Sala principale, luce calda', cls: 'g-1', alt: 'Sala del ristorante con tavoli apparecchiati e luci calde' },
    { id: '1578474846511-04ba529f0b88', cap: 'Sala a luci basse', cls: 'g-3', alt: 'Angolo lounge scuro illuminato da luci soffuse' },
    { id: '1600891964599-f61ba0e24092', cap: 'Tagliere di assaggi mediterranei', cls: 'g-2', alt: 'Tavolo con piatti di assaggi mediterranei dall\u2019alto' },
    { id: '1432139555190-58524dae6a55', cap: 'Secondo di carne alla griglia', cls: 'g-4', alt: 'Piatto di carne alla griglia con patate' },
    { id: '1536935338788-846bb9981813', cap: 'Cocktail d\u2019autore', cls: 'g-4', alt: 'Cocktail rosso con guarnizione di arancia' },
    { id: '1592861956120-e524fc739696', cap: 'Cena condivisa fra ospiti', cls: 'g-2', alt: 'Ospiti a tavola durante una cena conviviale' },
    { id: '1559339352-11d035aa65de', cap: 'Terrazza al tramonto', cls: 'g-3', alt: 'Terrazza del ristorante al tramonto con vista sull\u2019acqua' },
    { id: '1578985545062-69928b1d9587', cap: 'Pasticceria della casa', cls: 'g-4', alt: 'Torta al cioccolato a più strati' },
    { id: '1514362545857-3bc16c4c7d1b', cap: 'Banco bar', cls: 'g-4', alt: 'Cocktail servito su bancone di legno' },
    { id: '1466978913421-dad2ebd01d17', cap: 'Tavolata vista dall\u2019alto', cls: 'g-5', alt: 'Vista dall\u2019alto di una tavolata con piatti condivisi' },
    { id: '1537047902294-62a40c20a6ae', cap: 'Angolo verde della sala', cls: 'g-4', alt: 'Interno del ristorante con piante e divanetti' },
    { id: '1414235077428-338989a2e8c0', cap: 'Composizione dello chef', cls: 'g-4', alt: 'Chef che compone un piatto gourmet' }
  ];

  var DEFAULT_REVIEWS = [
    { name: 'Giulia R.', role: 'Cliente', stars: 5, av: '1494790108377-be9c29b29330', text: 'Un\u2019atmosfera che ti avvolge dal primo passo. Il risotto allo zafferano è un ricordo che porterò a lungo.' },
    { name: 'Marco B.', role: 'Cliente', stars: 5, av: '1500648767791-00dcc994a43e', text: 'Servizio impeccabile e cocktail d\u2019autore. Il Negroni della casa vale da solo la serata.' },
    { name: 'Elena F.', role: 'Cliente', stars: 4, av: '1438761681033-6461ffad8d80', text: 'Cucina contemporanea curata nei dettagli. Tornerò per esplorare tutta la carta dei dessert.' },
    { name: 'Davide S.', role: 'Cliente', stars: 5, av: '1507003211169-0a1dd7228f2d', text: 'Abbiamo organizzato una cena privata: discrezione, eleganza e piatti memorabili dall\u2019inizio alla fine.' },
    { name: 'Chiara M.', role: 'Cliente', stars: 5, av: '1519085360753-af0119f7cbe7', text: 'Luci soffuse, musica giusta e proposte sorprendenti. Perfetto per un anniversario.' }
  ];

  // Dynamic content overrides the defaults when the backend has data.
  var CATEGORIES, DISHES, EXPERIENCES, GALLERY, REVIEWS;
  function pickList(list, fallback) { return (Array.isArray(list) && list.length) ? list : fallback; }
  function syncData() {
    var c = window.LUMIERE_CONTENT || {};
    CATEGORIES = pickList(c.categories, DEFAULT_CATEGORIES);
    DISHES = pickList(c.dishes, DEFAULT_DISHES);
    EXPERIENCES = pickList(c.experiences, DEFAULT_EXPERIENCES);
    GALLERY = pickList(c.gallery, DEFAULT_GALLERY);
    REVIEWS = pickList(c.reviews, DEFAULT_REVIEWS);
  }
  function contentSettings() { return (window.LUMIERE_CONTENT && window.LUMIERE_CONTENT.settings) || {}; }
  syncData();

  /* ---------- 2. Helpers & toasts ---------- */
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function el(tag, attrs, html) {
    var node = document.createElement(tag);
    if (attrs) { Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); }); }
    if (html != null) { node.innerHTML = html; }
    return node;
  }

  var ICON_INFO = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v4h1"/></svg>';
  var ICON_OK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>';

  function toast(message, kind) {
    var wrap = $('#toasts');
    if (!wrap) { return; }
    var t = el('div', { 'class': 'toast', role: 'status' }, (kind === 'ok' ? ICON_OK : ICON_INFO) + '<span>' + message + '</span>');
    wrap.appendChild(t);
    var remove = function () { t.remove(); };
    var timer = setTimeout(remove, 4200);
    t.addEventListener('click', function () { clearTimeout(timer); remove(); });
  }

  function copyText(text, okMsg) {
    var done = function () { toast(okMsg, 'ok'); };
    var fallback = function () {
      var ta = el('textarea'); ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) { /* noop */ }
      ta.remove(); done();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else { fallback(); }
  }

  /* ---------- 3. Navbar ---------- */
  var nav = $('#nav');
  var burger = $('#burger');
  var navLinks = $$('.nav__link');

  function closeNav() {
    if (!nav) { return; }
    nav.setAttribute('data-open', 'false');
    if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Apri il menu di navigazione'); }
  }
  if (burger) {
    burger.addEventListener('click', function () {
      var open = nav.getAttribute('data-open') === 'true';
      nav.setAttribute('data-open', open ? 'false' : 'true');
      burger.setAttribute('aria-expanded', open ? 'false' : 'true');
      burger.setAttribute('aria-label', open ? 'Apri il menu di navigazione' : 'Chiudi il menu di navigazione');
    });
  }
  navLinks.forEach(function (l) { l.addEventListener('click', closeNav); });

  var lastY = 0;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (nav) { nav.classList.toggle('is-stuck', y > 24); }
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 4. Viewport-driven effects (reveal · counters · nav spy) ----------
     Uses direct geometry checks on a rAF-throttled scroll listener rather than
     IntersectionObserver: an observer callback that is never delivered would
     leave every [data-reveal] block permanently invisible, so visibility is
     driven by measured geometry instead of callback delivery. */
  var sections = $$('main section[id]');
  var revealItems = $$('[data-reveal]');
  var counters = $$('[data-count]');

  function runCounter(node) {
    var target = parseFloat(node.getAttribute('data-count')) || 0;
    var suffix = node.getAttribute('data-suffix') || '';
    if (reduceMotion || !window.requestAnimationFrame) { node.textContent = target + suffix; return; }
    var start = null, dur = 1400;
    function step(ts) {
      if (start === null) { start = ts; }
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      node.textContent = Math.round(target * eased) + suffix;
      if (p < 1) { requestAnimationFrame(step); }
    }
    requestAnimationFrame(step);
  }

  if (reduceMotion) {
    revealItems.forEach(function (n) { n.classList.add('is-in'); });
    counters.forEach(function (n) { n.textContent = (n.getAttribute('data-count') || '') + (n.getAttribute('data-suffix') || ''); });
  }

  function viewportHeight() {
    return window.innerHeight || document.documentElement.clientHeight || 800;
  }

  function paintActiveLink() {
    if (!sections.length) { return; }
    var line = viewportHeight() * 0.45, current = null, i;
    for (i = 0; i < sections.length; i++) {
      var rs = sections[i].getBoundingClientRect();
      if (rs.top <= line && rs.bottom >= line) { current = sections[i]; break; }
    }
    if (!current) {
      for (i = sections.length - 1; i >= 0; i--) {
        if (sections[i].getBoundingClientRect().top <= line) { current = sections[i]; break; }
      }
    }
    if (!current) { return; }
    var id = '#' + current.id;
    navLinks.forEach(function (l) { l.classList.toggle('is-active', l.getAttribute('href') === id); });
  }

  function paintViewportEffects() {
    if (reduceMotion) { return; }
    var vh = viewportHeight(), i, r;
    for (i = revealItems.length - 1; i >= 0; i--) {
      r = revealItems[i].getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) {
        revealItems[i].classList.add('is-in');
        revealItems.splice(i, 1);
      }
    }
    for (i = counters.length - 1; i >= 0; i--) {
      r = counters[i].getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) {
        runCounter(counters[i]);
        counters.splice(i, 1);
      }
    }
  }

  var viewportTick = false;
  function onViewportChange() {
    if (viewportTick) { return; }
    viewportTick = true;
    var run = function () { viewportTick = false; paintViewportEffects(); paintActiveLink(); };
    if (window.requestAnimationFrame) { requestAnimationFrame(run); } else { run(); }
  }

  window.addEventListener('scroll', onViewportChange, { passive: true });
  window.addEventListener('resize', onViewportChange);
  window.addEventListener('load', onViewportChange);
  onViewportChange();
  setTimeout(onViewportChange, 250);
  setTimeout(onViewportChange, 1000);

  /* ---------- 6. Hero effects ---------- */
  var heroFrame = $('#hero-frame');
  var heroVisual = $('#hero-visual');
  var hero = $('#home');
  var parallaxLayers = $$('[data-parallax]');

  // 6a. mouse-driven 3D tilt of the hero photo + parallax of floating cards
  if (hero && heroVisual && !reduceMotion && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    var targetX = 0, targetY = 0, curX = 0, curY = 0, rafId = null;
    function loopHero() {
      curX += (targetX - curX) * 0.09;
      curY += (targetY - curY) * 0.09;
      if (heroFrame) {
        heroFrame.style.transform = 'rotateY(' + (curX * 9).toFixed(2) + 'deg) rotateX(' + (-curY * 9).toFixed(2) + 'deg)';
      }
      var cardA = $('.hero-card--a'), cardB = $('.hero-card--b');
      if (cardA) { cardA.style.transform = 'translate3d(' + (curX * -34).toFixed(1) + 'px,' + (curY * -24).toFixed(1) + 'px,70px)'; }
      if (cardB) { cardB.style.transform = 'translate3d(' + (curX * 40).toFixed(1) + 'px,' + (curY * 28).toFixed(1) + 'px,90px)'; }
      if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
        rafId = requestAnimationFrame(loopHero);
      } else { rafId = null; }
    }
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      targetX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      targetY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (rafId === null) { rafId = requestAnimationFrame(loopHero); }
    });
    hero.addEventListener('mouseleave', function () {
      targetX = 0; targetY = 0;
      if (rafId === null) { rafId = requestAnimationFrame(loopHero); }
    });
  }

  // 6b. scroll parallax
  if (parallaxLayers.length && !reduceMotion) {
    var ticking = false;
    function applyParallax() {
      var y = window.pageYOffset || 0;
      parallaxLayers.forEach(function (layer) {
        var f = parseFloat(layer.getAttribute('data-parallax')) || 0;
        layer.style.transform = 'translate3d(0,' + (y * f).toFixed(1) + 'px,0)';
      });
      if (heroFrame && window.matchMedia('(hover:none)').matches) {
        heroFrame.style.transform = 'translate3d(0,' + (y * -0.05).toFixed(1) + 'px,0)';
      }
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(applyParallax); }
    }, { passive: true });
    applyParallax();
  }

  // 6c. magnetic buttons
  if (!reduceMotion && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('[data-magnetic]').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var r = btn.getBoundingClientRect();
        var mx = (e.clientX - r.left - r.width / 2) / r.width;
        var my = (e.clientY - r.top - r.height / 2) / r.height;
        btn.style.setProperty('--bx', (mx * 10).toFixed(1) + 'px');
        btn.style.setProperty('--by', (my * 8).toFixed(1) + 'px');
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.setProperty('--bx', '0px');
        btn.style.setProperty('--by', '0px');
      });
    });
  }

  // 6d. floating light particles in the hero (CSS-driven, count-limited)
  (function particles() {
    var host = $('#particles');
    if (!host || reduceMotion) { return; }
    var small = window.matchMedia('(max-width:820px)').matches;
    var count = small ? 10 : 18;
    for (var i = 0; i < count; i++) {
      var p = el('span', { 'class': 'spark' });
      var size = 2 + Math.random() * 4;
      p.style.width = size + 'px';
      p.style.height = size + 'px';
      p.style.left = (Math.random() * 100).toFixed(2) + '%';
      p.style.top = (Math.random() * 100).toFixed(2) + '%';
      p.style.opacity = (0.25 + Math.random() * 0.45).toFixed(2);
      p.style.animation = 'floaty ' + (7 + Math.random() * 9).toFixed(1) + 's ease-in-out ' + (Math.random() * 4).toFixed(1) + 's infinite';
      host.appendChild(p);
    }
    var style = document.createElement('style');
    style.textContent = '@keyframes floaty{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(' + (small ? 8 : 18) + 'px,-26px,0)}}';
    document.head.appendChild(style);
  })();

  // 6e. Three.js decorative scene with graceful fallback
  (function threeHero() {
    var canvas = $('#hero-canvas');
    if (!canvas || reduceMotion) { return; }
    /* Scena scelta in Homepage → Animazione 3D: anelli, orbite, particelle o
       nessuna. Un valore inatteso ricade sugli anelli. */
    var style = ['rings', 'orbits', 'particles'].indexOf(contentSettings().hero3d) >= 0
      ? contentSettings().hero3d : (contentSettings().hero3d === 'none' ? 'none' : 'rings');
    if (style === 'none') { canvas.style.display = 'none'; return; }
    var lowPower = window.matchMedia('(max-width:820px)').matches || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
    var timeout = setTimeout(function () { canvas.style.display = 'none'; }, 6000);

    import(/* webpackIgnore: true */ THREE_URL).then(function (THREE) {
      clearTimeout(timeout);
      try { start(THREE); } catch (err) { canvas.style.display = 'none'; }
    }).catch(function () { clearTimeout(timeout); canvas.style.display = 'none'; });

    function start(THREE) {
      var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !lowPower, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
      camera.position.set(0, 0, 9);

      var group = new THREE.Group();
      scene.add(group);

      var metal = new THREE.MeshStandardMaterial({ color: 0xc8a24c, metalness: 1, roughness: 0.28 });
      var metalDark = new THREE.MeshStandardMaterial({ color: 0x8f6b1f, metalness: 0.9, roughness: 0.42 });
      var rings = [];
      var orbiters = [];

      if (style === 'rings') {
        var ringDefs = [
          { r: 2.5, t: 0.075, seg: 128, rot: [0.5, 0.2, 0], pos: [0, 0.1, 0], mat: metal },
          { r: 3.1, t: 0.05, seg: 128, rot: [-0.4, 0.7, 0.3], pos: [0.4, -0.2, -1], mat: metalDark },
          { r: 1.9, t: 0.06, seg: 96, rot: [1.1, -0.3, 0.5], pos: [-0.6, 0.3, 0.6], mat: metal }
        ];
        rings = ringDefs.map(function (def) {
          var geo = new THREE.TorusGeometry(def.r, def.t, lowPower ? 12 : 20, def.seg);
          var mesh = new THREE.Mesh(geo, def.mat);
          mesh.rotation.set(def.rot[0], def.rot[1], def.rot[2]);
          mesh.position.set(def.pos[0], def.pos[1], def.pos[2]);
          group.add(mesh);
          return mesh;
        });
      } else if (style === 'orbits') {
        /* Un nucleo dorato con orbite leggere e piccole sfere in movimento. */
        var core = new THREE.Mesh(new THREE.SphereGeometry(0.62, lowPower ? 18 : 32, lowPower ? 14 : 24), metal);
        group.add(core);
        [1.7, 2.4, 3.05].forEach(function (radius, index) {
          var orbit = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.012, 8, lowPower ? 44 : 96), metalDark);
          orbit.rotation.set(Math.PI / 2 - 0.3 + index * 0.22, index * 0.55, 0);
          group.add(orbit);
          var orb = new THREE.Mesh(new THREE.SphereGeometry(0.19 - index * 0.035, lowPower ? 10 : 18, lowPower ? 8 : 14), index % 2 ? metalDark : metal);
          group.add(orb);
          orbiters.push({ mesh: orb, radius: radius, speed: 0.55 + index * 0.22, offset: index * 2.1 });
        });
      }

      var pCount = style === 'particles' ? (lowPower ? 420 : 1100) : (lowPower ? 260 : 620);
      var positions = new Float32Array(pCount * 3);
      var spread = 9;
      for (var i = 0; i < pCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * spread;
        positions[i * 3 + 1] = (Math.random() - 0.5) * spread;
        positions[i * 3 + 2] = (Math.random() - 0.5) * spread * 0.7;
      }
      var pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      var pts = new THREE.Points(pGeo, new THREE.PointsMaterial({
        color: 0xe7cf95, size: 0.045, transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      scene.add(pts);

      scene.add(new THREE.AmbientLight(0xffffff, 0.25));
      var key = new THREE.PointLight(0xe7cf95, 60, 40); key.position.set(6, 6, 8); scene.add(key);
      var rim = new THREE.PointLight(0x8C6B20, 36, 40); rim.position.set(-7, -4, 4); scene.add(rim);

      function resize() {
        var w = canvas.clientWidth || canvas.offsetWidth, h = canvas.clientHeight || canvas.offsetHeight;
        if (!w || !h) { return; }
        renderer.setSize(w, h, false);
        camera.aspect = w / h; camera.updateProjectionMatrix();
      }
      resize();
      window.addEventListener('resize', resize);

      var visible = true, onScreen = true, running = false, t = 0;
      var pointer = { x: 0, y: 0 }, pCur = { x: 0, y: 0 };
      if (hero) {
        hero.addEventListener('mousemove', function (e) {
          var r = hero.getBoundingClientRect();
          pointer.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
          pointer.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
        });
      }
      function frame() {
        if (!visible || !onScreen) { running = false; return; }
        t += 0.0035;
        pCur.x += (pointer.x - pCur.x) * 0.05;
        pCur.y += (pointer.y - pCur.y) * 0.05;
        if (style !== 'particles') {
          group.rotation.y = t + pCur.x * 0.35;
          group.rotation.x = Math.sin(t * 0.6) * 0.12 + pCur.y * 0.2;
        }
        pts.rotation.y = -t * 0.5 + pCur.x * 0.15;
        pts.rotation.x = pCur.y * 0.1;
        if (rings.length === 3) {
          rings[0].rotation.z += 0.0012;
          rings[1].rotation.z -= 0.0009;
          rings[2].rotation.y += 0.0015;
        }
        orbiters.forEach(function (o) {
          var a = t * 12 * o.speed + o.offset;
          o.mesh.position.set(Math.cos(a) * o.radius, Math.sin(a * 0.9) * 0.45, Math.sin(a) * o.radius);
        });
        renderer.render(scene, camera);
        requestAnimationFrame(frame);
      }
      function tryRun() { if (visible && onScreen && !running) { running = true; requestAnimationFrame(frame); } }
      document.addEventListener('visibilitychange', function () { visible = !document.hidden; tryRun(); });
      if ('IntersectionObserver' in window && hero) {
        new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; tryRun(); }, { threshold: 0.02 }).observe(hero);
      }
      canvas.classList.add('is-on');
      tryRun();
    }
  })();

  /* ---------- 7. Generic 3D tilt ---------- */
  if (!reduceMotion && window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    $$('[data-tilt]').forEach(function (card) {
      var maxT = parseFloat(card.getAttribute('data-tilt-max')) || 8;
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = 'perspective(900px) rotateY(' + (px * maxT).toFixed(2) + 'deg) rotateX(' + (-py * maxT).toFixed(2) + 'deg) translateY(-4px)';
      });
      card.addEventListener('mouseleave', function () { card.style.transform = ''; });
    });
  }
  // touch / keyboard support for the experience cards
  $$('[data-exp]').forEach(function (card) {
    var toggle = function () { card.classList.toggle('is-open'); };
    card.addEventListener('click', function (e) {
      if (e.target.closest('button')) { return; }
      toggle();
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  /* ---------- 8. Experience modals ---------- */
  var expOverlay = $('#exp-overlay');
  function openExp(i) {
    var data = EXPERIENCES[i];
    if (!data || !expOverlay) { return; }
    $('#exp-img').src = photo(data, 900);
    $('#exp-img').alt = 'Ambiente ' + data.n + ' dell\'Osteria del Sole';
    $('#exp-kicker').textContent = data.kicker;
    $('#exp-title').textContent = data.n;
    $('#exp-desc').textContent = data.d;
    $('#exp-spec').innerHTML = (data.spec || []).map(function (s) { return '<span>' + escapeHtml(s) + '</span>'; }).join('');
    $('#exp-list').innerHTML = (data.list || []).map(function (li) { return '<li>' + escapeHtml(li) + '</li>'; }).join('');
    openOverlay(expOverlay);
  }
  $$('[data-exp-more]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.stopPropagation(); openExp(parseInt(b.getAttribute('data-exp-more'), 10)); });
  });

  /* ---------- 9. Menu ---------- */
  var menuTabs = $('#menu-tabs');
  var menuGrid = $('#menu-grid');
  var activeCat = CATEGORIES.length ? CATEGORIES[0].id : 'antipasti';

  function catLabel(id) {
    for (var i = 0; i < CATEGORIES.length; i++) { if (CATEGORIES[i].id === id) { return CATEGORIES[i].label; } }
    return id;
  }

  function renderMenuTabs() {
    if (!menuTabs) { return; }
    menuTabs.innerHTML = '';
    CATEGORIES.forEach(function (c, i) {
      var b = el('button', {
        'class': 'menu-tab', type: 'button', role: 'tab',
        'aria-selected': i === 0 ? 'true' : 'false',
        'aria-controls': 'menu-grid', 'data-cat': c.id
      }, c.label);
      b.addEventListener('click', function () { selectCat(c.id); });
      menuTabs.appendChild(b);
    });
  }
  renderMenuTabs();

  function renderDishes(cat) {
    menuGrid.innerHTML = '';
    DISHES.filter(function (d) { return d.c === cat; }).forEach(function (d, i) {
      var card = el('article', { 'class': 'dish' });
      card.style.animationDelay = (i * 45) + 'ms';
      card.innerHTML =
        '<div class="dish__img">' +
          '<span class="dish__cat">' + escapeHtml(catLabel(d.c)) + '</span>' +
          '<span class="dish__price">€ ' + escapeHtml(d.p) + '</span>' +
          '<img src="' + escapeHtml(photo(d, 700, 480)) + '" alt="' + escapeHtml(d.n) + '" loading="lazy" decoding="async" />' +
        '</div>' +
        '<div class="dish__body">' +
          '<h3>' + escapeHtml(d.n) + '</h3>' +
          '<p>' + escapeHtml(d.d) + '</p>' +
          '<div class="dish__actions">' +
            '<button class="link-btn" type="button">Dettagli piatto' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>';
      /* Se una foto caricata dal ristorante manca o non è leggibile, la card
         mostra lo sfondo neutro invece dell'icona di immagine rotta. */
      var cardImg = card.querySelector('.dish__img img');
      if (cardImg) {
        cardImg.addEventListener('error', function () { cardImg.classList.add('is-missing'); });
        if (cardImg.complete && cardImg.naturalWidth === 0) { cardImg.classList.add('is-missing'); }
      }
      card.querySelector('.link-btn').addEventListener('click', function () { openDish(d); });
      menuGrid.appendChild(card);
    });
  }

  function selectCat(cat) {
    activeCat = cat;
    $$('.menu-tab', menuTabs).forEach(function (t) {
      t.setAttribute('aria-selected', t.getAttribute('data-cat') === cat ? 'true' : 'false');
    });
    renderDishes(cat);
  }
  if (menuTabs && menuGrid) { renderDishes(activeCat); }

  var dishOverlay = $('#dish-overlay');
  function openDish(d) {
    if (!dishOverlay) { return; }
    $('#dish-img').src = photo(d, 1000, 500);
    $('#dish-img').alt = d.n;
    $('#dish-price').textContent = '€ ' + d.p;
    $('#dish-cat').textContent = catLabel(d.c);
    $('#dish-title').textContent = d.n;
    $('#dish-desc').textContent = d.d;
    var spec = (d.t || []).map(function (s) { return '<span>' + escapeHtml(s) + '</span>'; });
    spec.push('<span>Allergeni: ' + escapeHtml(d.a || 'Nessuno dichiarato') + '</span>');
    $('#dish-spec').innerHTML = spec.join('');
    openOverlay(dishOverlay);
  }

  /* ---------- 10. Gallery + lightbox ---------- */
  var galleryHost = $('#gallery');
  var galleryRows = [];
  var galleryTick = 0;
  function galleryFigure(g, i, clone) {
    var cap = g.cap || 'Fotografia Osteria del Sole';
    var alt = g.alt || cap;
    var attrs = clone
      ? { 'class': 'gitem g-item', 'aria-hidden': 'true', 'data-index': i }
      : { 'class': 'gitem g-item', tabindex: '0', role: 'button', 'aria-label': 'Apri la fotografia: ' + cap, 'data-index': i };
    var fig = el('figure', attrs);
    fig.innerHTML =
      '<img src="' + escapeHtml(photo(g, 900, 700)) + '" alt="' + (clone ? '' : escapeHtml(alt)) + '" loading="lazy" decoding="async" />' +
      '<span class="gitem__zoom" aria-hidden="true"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8v6M8 11h6"/></svg></span>' +
      '<figcaption class="g-cap"><span>' + escapeHtml(cap) + '</span>' + (g.sub ? '<em>' + escapeHtml(g.sub) + '</em>' : '') + '</figcaption>';
    fig.addEventListener('click', function () { openLightbox(i); });
    if (!clone) {
      fig.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(i); } });
    }
    return fig;
  }
  function moveGalleryRows() {
    galleryTick = 0;
    if (!galleryRows.length || !galleryHost) { return; }
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var top = galleryHost.getBoundingClientRect().top;
    var travel = Math.max(0, vh - top);
    galleryRows.forEach(function (row, r) {
      var span = Math.max(0, row.scrollWidth - window.innerWidth);
      var shift = Math.min(span, travel * 0.45);
      var offset = Math.min(96, window.innerWidth * 0.075);
      var x = r % 2 === 0 ? shift - span + offset : -shift - offset;
      row.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
    });
  }
  function queueGalleryRows() {
    if (galleryTick) { return; }
    galleryTick = window.requestAnimationFrame ? window.requestAnimationFrame(moveGalleryRows) : setTimeout(moveGalleryRows, 16);
  }
  function renderGallery() {
    if (!galleryHost) { return; }
    galleryHost.innerHTML = '';
    galleryRows = [];
    var half = Math.ceil(GALLERY.length / 2);
    var rows = [
      GALLERY.slice(0, half).map(function (g, k) { return { g: g, i: k }; }),
      GALLERY.slice(half).map(function (g, k) { return { g: g, i: half + k }; })
    ];
    rows.forEach(function (items, r) {
      if (!items.length) { return; }
      var row = el('div', { 'class': 'gallery-row ' + (r ? 'gallery-row--b' : 'gallery-row--a') });
      items.forEach(function (it) { row.appendChild(galleryFigure(it.g, it.i, false)); });
      items.forEach(function (it) { row.appendChild(galleryFigure(it.g, it.i, true)); });
      galleryHost.appendChild(row);
      galleryRows.push(row);
    });
    moveGalleryRows();
  }
  window.addEventListener('scroll', queueGalleryRows, { passive: true });
  window.addEventListener('resize', queueGalleryRows);
  renderGallery();

  var lightbox = $('#lightbox');
  var lbIndex = 0;
  function paintLightbox() {
    if (!GALLERY.length) { return; }
    lbIndex = Math.max(0, Math.min(lbIndex, GALLERY.length - 1));
    var g = GALLERY[lbIndex];
    $('#lb-img').src = photo(g, 1600, 1100);
    $('#lb-img').alt = g.alt || g.cap || 'Fotografia Osteria del Sole';
    $('#lb-cap').textContent = g.cap || '';
    $('#lb-count').textContent = (lbIndex + 1) + ' / ' + GALLERY.length;
  }
  function openLightbox(i) {
    lbIndex = i; paintLightbox(); openOverlay(lightbox, true);
  }
  function stepLightbox(dir) {
    lbIndex = (lbIndex + dir + GALLERY.length) % GALLERY.length;
    paintLightbox();
  }
  if (lightbox) {
    $('#lb-close').addEventListener('click', function () { closeOverlay(lightbox); });
    $('#lb-prev').addEventListener('click', function () { stepLightbox(-1); });
    $('#lb-next').addEventListener('click', function () { stepLightbox(1); });
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox || e.target.classList.contains('lightbox__stage')) { closeOverlay(lightbox); }
    });
    var swX = null;
    lightbox.addEventListener('touchstart', function (e) { swX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener('touchend', function (e) {
      if (swX === null) { return; }
      var dx = e.changedTouches[0].clientX - swX;
      if (Math.abs(dx) > 45) { stepLightbox(dx > 0 ? -1 : 1); }
      swX = null;
    });
  }

  /* ---------- overlay plumbing ---------- */
  var lastFocused = null;
  function openOverlay(node, lockScroll) {
    if (!node) { return; }
    lastFocused = document.activeElement;
    node.classList.add('is-open');
    if (lockScroll !== false) { document.body.classList.add('no-scroll'); }
    var focusTarget = node.querySelector('[data-autofocus]') || node.querySelector('.close-x') || node.querySelector('button, a, input, [tabindex]');
    if (focusTarget) { setTimeout(function () { focusTarget.focus(); }, 40); }
  }
  function closeOverlay(node) {
    if (!node) { return; }
    node.classList.remove('is-open');
    if (!$('.overlay.is-open') && !$('.lightbox.is-open')) { document.body.classList.remove('no-scroll'); }
    if (lastFocused && lastFocused.focus) { lastFocused.focus(); }
  }
  $$('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { closeOverlay(document.getElementById(b.getAttribute('data-close'))); });
  });
  $$('.overlay').forEach(function (o) {
    o.addEventListener('click', function (e) { if (e.target === o) { closeOverlay(o); } });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('is-open')) { closeOverlay(lightbox); return; }
      var open = $('.overlay.is-open'); if (open) { closeOverlay(open); return; }
      closeNav();
    }
    if (lightbox && lightbox.classList.contains('is-open')) {
      if (e.key === 'ArrowLeft') { stepLightbox(-1); }
      if (e.key === 'ArrowRight') { stepLightbox(1); }
    }
  });

  /* ---------- 11. Booking form ---------- */
  var form = $('#booking-form');
  var summary = $('#booking-summary');
  var dateInput = $('#bk-date');
  var peopleSelect = $('#bk-people');
  var timeSelect = $('#bk-time');

  if (peopleSelect) {
    for (var p = 1; p <= 12; p++) { peopleSelect.appendChild(el('option', { value: String(p) }, p + (p === 1 ? ' persona' : ' persone'))); }
    peopleSelect.appendChild(el('option', { value: '13+' }, 'Più di 12 (evento privato)'));
  }
  if (timeSelect) {
    var times = ['12:00', '12:30', '13:00', '13:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00'];
    times.forEach(function (t) { timeSelect.appendChild(el('option', { value: t }, t)); });
  }
  // block past dates
  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  if (dateInput) { dateInput.min = todayISO(); }

  function setError(input, message) {
    var field = input.closest('.field');
    var err = field ? field.querySelector('.err') : null;
    if (!field) { return; }
    if (message) {
      field.classList.add('has-error');
      input.setAttribute('aria-invalid', 'true');
      if (err) { err.textContent = message; }
    } else {
      field.classList.remove('has-error');
      input.removeAttribute('aria-invalid');
      if (err) { err.textContent = ''; }
    }
  }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

  function validateField(input) {
    var name = input.name;
    var v = (input.value || '').trim();
    if (name === 'name') {
      if (!v) { setError(input, 'Inserisci il tuo nome e cognome.'); return false; }
      if (v.length < 2) { setError(input, 'Il nome deve contenere almeno 2 caratteri.'); return false; }
    }
    if (name === 'email') {
      if (!v) { setError(input, 'Inserisci un indirizzo email.'); return false; }
      if (!EMAIL_RE.test(v)) { setError(input, 'Formato email non valido (es. nome@dominio.it).'); return false; }
    }
    if (name === 'phone') {
      var digits = v.replace(/[^\d]/g, '');
      if (!v) { setError(input, 'Inserisci un numero di telefono.'); return false; }
      if (digits.length < 8) { setError(input, 'Il numero è troppo corto: servono almeno 8 cifre.'); return false; }
    }
    if (name === 'people' && !v) { setError(input, 'Seleziona il numero di persone.'); return false; }
    if (name === 'time' && !v) { setError(input, 'Seleziona un orario.'); return false; }
    if (name === 'date') {
      if (!v) { setError(input, 'Scegli una data.'); return false; }
      if (v < todayISO()) { setError(input, 'Non puoi prenotare una data passata: scegli oggi o una data futura.'); return false; }
    }
    setError(input, '');
    return true;
  }

  function fmtDate(iso) {
    if (!iso) { return '–'; }
    var parts = iso.split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    var days = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
    var months = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
    return days[d.getDay()] + ' ' + d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
  }

  /*
   * Prenotazioni e contatti senza server.
   *
   * Il sito non invia email: compone il messaggio con un algoritmo locale
   * (assets/js/email.js) e lo mostra in anteprima. Il cliente lo controlla,
   * lo copia e lo invia dal proprio Gmail. Nessuna API, nessun servizio
   * esterno, nessuna chiave, nessun database.
   */

  function mailReady() {
    return !!(window.LumiereMail && typeof window.LumiereMail.reservationEmail === 'function');
  }

  /* Pulsanti dell'anteprima: copia email, copia oggetto, copia testo e
     apertura di Gmail con destinatario, oggetto e corpo già compilati. */
  function setupMailActions(ids) {
    var mail = window.LumiereMail;
    if (!mail) { return; }
    function node(id) { return id ? document.getElementById(id) : null; }

    function readEmail() {
      var to = node(ids.to);
      var subject = node(ids.subject);
      var body = node(ids.body);
      return {
        to: to ? String(to.value || '').trim() : '',
        subject: subject ? String(subject.value || '').trim() : '',
        body: body ? String(body.value || '') : ''
      };
    }

    function copyText(kind) {
      var data = readEmail();
      var text = kind === 'subject' ? data.subject
        : (kind === 'body' ? data.body : 'Oggetto: ' + data.subject + '\n\n' + data.body);
      var done = kind === 'subject' ? 'Oggetto copiato correttamente!'
        : (kind === 'body' ? 'Testo copiato correttamente!' : 'Email copiata correttamente!');
      return mail.copyText(text).then(function () {
        toast(done, 'ok');
        var hint = node(ids.hint);
        if (hint) { hint.innerHTML = 'Testo negli appunti. <b>Apri Gmail</b>, incolla con <b>Ctrl+V</b> (⌘V su Mac) e premi <b>Invia</b>.'; }
      }).catch(function (err) {
        toast((err && err.message) || 'Copia non riuscita: seleziona il testo e usa Ctrl+C.', 'info');
      });
    }

    var all = node(ids.copy);
    if (all) { all.addEventListener('click', function () { copyText('all'); }); }
    var subject = node(ids.copySubject);
    if (subject) { subject.addEventListener('click', function () { copyText('subject'); }); }
    var body = node(ids.copyBody);
    if (body) { body.addEventListener('click', function () { copyText('body'); }); }

    var gmail = node(ids.gmail);
    if (gmail) {
      gmail.addEventListener('click', function () {
        var data = readEmail();
        /* Copia di riserva: se Gmail non accetta il corpo nell'URL, il testo è
           già negli appunti e basta incollarlo. */
        mail.copyText('Oggetto: ' + data.subject + '\n\n' + data.body).catch(function () {});
        var win = window.open(mail.gmailLink(data.to, data.subject, data.body), '_blank', 'noopener');
        if (!win) {
          toast('Il browser ha bloccato la scheda: apri Gmail manualmente e incolla il testo copiato.', 'info');
        } else {
          toast('Gmail aperto: incolla il testo con Ctrl+V e premi Invia.', 'ok');
        }
      });
    }
  }

  if (form) {
    var inputs = $$('input, select, textarea', form);
    inputs.forEach(function (input) {
      input.addEventListener('blur', function () { if ((input.value || '').trim() || input.hasAttribute('required')) { validateField(input); } });
      input.addEventListener('input', function () {
        if (input.closest('.field') && input.closest('.field').classList.contains('has-error')) { validateField(input); }
      });
      input.addEventListener('change', function () { validateField(input); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstBad = null;
      var required = $$('[required]', form);
      required.forEach(function (input) {
        if (!validateField(input) && !firstBad) { firstBad = input; }
      });
      if (firstBad) {
        firstBad.focus();
        toast('Controlla i campi evidenziati: mancano o non sono validi alcuni dati.', 'info');
        return;
      }

      var data = {
        name: $('#bk-name').value.trim(),
        email: $('#bk-email').value.trim(),
        phone: $('#bk-phone').value.trim(),
        people: $('#bk-people').value,
        adults: $('#bk-adults') ? $('#bk-adults').value.trim() : '',
        children: $('#bk-children') ? $('#bk-children').value.trim() : '',
        childrenAges: $('#bk-children-ages') ? $('#bk-children-ages').value.trim() : '',
        allergies: $('#bk-allergies') ? $('#bk-allergies').value.trim() : '',
        preferences: $('#bk-preferences') ? $('#bk-preferences').value.trim() : '',
        accessibility: $('#bk-accessibility') ? $('#bk-accessibility').value.trim() : '',
        date: $('#bk-date').value,
        time: $('#bk-time').value,
        notes: $('#bk-notes').value.trim()
      };

      var errorBox = $('#booking-error');
      if (data.adults || data.children) {
        var totalPosti = (Number(data.adults) || 0) + (Number(data.children) || 0);
        var persone = Number(String(data.people).replace('+', ''));
        if (totalPosti && persone && totalPosti > persone) {
          var message = 'Adulti e bambini superano il numero di persone: correggi uno dei valori.';
          if (errorBox) { errorBox.textContent = message; }
          toast(message, 'info');
          if ($('#bk-adults')) { $('#bk-adults').focus(); }
          return;
        }
      }
      if (errorBox) { errorBox.textContent = ''; }

      if (!mailReady()) {
        if (errorBox) { errorBox.textContent = 'Il generatore di email non è caricato: ricarica la pagina e riprova.'; }
        return;
      }

      var email = window.LumiereMail.reservationEmail(data, contentSettings());
      $('#bk-to').value = email.to;
      $('#bk-subject').value = email.subject;
      $('#bk-body').value = email.body;

      var allergy = $('#bk-allergy-warning');
      if (allergy) { allergy.hidden = !email.hasAllergies; }

      var extraLines = [];
      if (data.adults) { extraLines.push('Adulti: ' + data.adults); }
      if (data.children) { extraLines.push('Bambini: ' + data.children + (data.childrenAges ? ' (età ' + data.childrenAges + ')' : '')); }
      if (data.allergies) { extraLines.push('Allergie/intolleranze: ' + data.allergies); }
      if (data.preferences) { extraLines.push('Preferenze alimentari: ' + data.preferences); }
      if (data.accessibility) { extraLines.push('Accessibilità: ' + data.accessibility); }

      $('#summary-rows').innerHTML =
        '<div><dt>Nome</dt><dd>' + escapeHtml(data.name) + '</dd></div>' +
        '<div><dt>Email</dt><dd>' + escapeHtml(data.email) + '</dd></div>' +
        '<div><dt>Telefono</dt><dd>' + escapeHtml(data.phone) + '</dd></div>' +
        '<div><dt>Data</dt><dd>' + fmtDate(data.date) + '</dd></div>' +
        '<div><dt>Orario</dt><dd>' + escapeHtml(data.time) + '</dd></div>' +
        '<div><dt>Persone</dt><dd>' + escapeHtml(data.people) + '</dd></div>' +
        (extraLines.length
          ? '<div><dt>Esigenze</dt><dd>' + escapeHtml(extraLines.join(' · ')) + '</dd></div>'
          : '') +
        '<div><dt>Richieste particolari</dt><dd>' + (data.notes ? escapeHtml(data.notes) : '–') + '</dd></div>';

      var submitBtn = $('#bk-submit');
      if (submitBtn) { submitBtn.blur(); }
      form.style.display = 'none';
      summary.classList.add('is-on');
      summary.focus();
      toast('Email pronta: controllala, copiala e inviala da Gmail.', 'ok');
    });

    $('#bk-reset').addEventListener('click', function () {
      $$('.field', form).forEach(function (f) { f.classList.remove('has-error'); });
      $$('input, select, textarea', form).forEach(function (i) { i.removeAttribute('aria-invalid'); });
      toast('Campi svuotati. Puoi ricominciare la compilazione.', 'info');
    });

    setupMailActions({
      to: 'bk-to',
      subject: 'bk-subject',
      body: 'bk-body',
      copy: 'bk-copy',
      copySubject: 'bk-copy-subject',
      copyBody: 'bk-copy-body',
      gmail: 'bk-gmail',
      hint: 'bk-hint'
    });
  }

  /* ---------- Modulo contatti ----------
     Stesso generatore locale delle prenotazioni: il sito compone l'email e il
     visitatore la invia dal proprio Gmail. Nessun dato lascia il browser,
     nessuna API, nessun indirizzo nascosto nel codice. */
  (function contactForm() {
    var form = $('#contact-form');
    if (!form) { return; }

    function fieldError(input, message) {
      setError(input, message);
      return !message;
    }

    function validate() {
      var name = $('#ct-name');
      var email = $('#ct-email');
      var subject = $('#ct-subject');
      var message = $('#ct-message');
      var valid = true;
      var firstBad = null;
      function fail(input, text) {
        if (!fieldError(input, text)) { valid = false; if (!firstBad) { firstBad = input; } }
      }
      if (name.value.trim().length < 2) { fail(name, 'Inserisci il tuo nome (almeno 2 caratteri).'); }
      if (!EMAIL_RE.test(email.value.trim())) { fail(email, 'Inserisci un indirizzo email valido.'); }
      if (subject.value.trim().length < 3) { fail(subject, 'Indica un oggetto di almeno 3 caratteri.'); }
      if (message.value.trim().length < 10) { fail(message, 'Scrivi un messaggio di almeno 10 caratteri.'); }
      if (!valid && firstBad) { firstBad.focus(); }
      return valid;
    }

    ['ct-name', 'ct-email', 'ct-subject', 'ct-message'].forEach(function (id) {
      var input = document.getElementById(id);
      if (!input) { return; }
      input.addEventListener('blur', function () {
        if (input.value.trim()) { validateField(input); }
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var errorBox = $('#contact-error');
      if (errorBox) { errorBox.textContent = ''; }
      if (!validate()) {
        if (errorBox) { errorBox.textContent = 'Controlla i campi evidenziati e riprova.'; }
        return;
      }
      if (!mailReady()) {
        if (errorBox) { errorBox.textContent = 'Il generatore di email non è caricato: ricarica la pagina e riprova.'; }
        return;
      }

      var data = {
        name: $('#ct-name').value.trim(),
        email: $('#ct-email').value.trim(),
        subject: $('#ct-subject').value.trim(),
        message: $('#ct-message').value.trim()
      };
      var email = window.LumiereMail.contactEmail(data, contentSettings());
      $('#ct-to').value = email.to;
      $('#ct-mail-subject').value = email.subject;
      $('#ct-mail-body').value = email.body;

      var result = $('#contact-result');
      form.style.display = 'none';
      if (result) {
        result.hidden = false;
        result.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      toast('Email pronta: copiala e inviala da Gmail.', 'ok');
    });

    var again = $('#ct-new');
    if (again) {
      again.addEventListener('click', function () {
        form.reset();
        $$('.field', form).forEach(function (f) { f.classList.remove('has-error'); });
        $$('input, textarea', form).forEach(function (i) { i.removeAttribute('aria-invalid'); });
        var result = $('#contact-result');
        if (result) { result.hidden = true; }
        form.style.display = '';
        var first = $('#ct-name');
        if (first) { first.focus(); }
        toast('Puoi scrivere un altro messaggio.', 'info');
      });
    }

    setupMailActions({
      to: 'ct-to',
      subject: 'ct-mail-subject',
      body: 'ct-mail-body',
      copy: 'ct-copy',
      copySubject: 'ct-copy-subject',
      copyBody: 'ct-copy-body',
      gmail: 'ct-gmail',
      hint: 'ct-hint'
    });
  })();

  var editBtn = $('#bk-edit');
  if (editBtn) {
    editBtn.addEventListener('click', function () {
      summary.classList.remove('is-on');
      form.style.display = '';
      var first = $('#bk-name'); if (first) { first.focus(); }
    });
  }
  var newBtn = $('#bk-new');
  if (newBtn) {
    newBtn.addEventListener('click', function () {
      form.reset();
      $$('.field', form).forEach(function (f) { f.classList.remove('has-error'); });
      summary.classList.remove('is-on');
      form.style.display = '';
      var allergy = $('#bk-allergy-warning');
      if (allergy) { allergy.hidden = true; }
      var errorBox = $('#booking-error');
      if (errorBox) { errorBox.textContent = ''; }
      var first = $('#bk-name'); if (first) { first.focus(); }
      toast('Modulo pronto per una nuova richiesta di prenotazione.', 'info');
    });
  }

  /* ---------- 12. Reviews carousel ---------- */
  var track = $('#rev-track');
  var dotsHost = $('#rev-dots');
  var revIndex = 0;
  var STAR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.1 6.1 20.2l1.2-6.6L2.5 9l6.6-.9z"/></svg>';

  function starsHtml(n) {
    var out = '';
    for (var i = 0; i < 5; i++) {
      out += '<span style="color:' + (i < n ? 'var(--gold-2)' : 'rgba(244,239,228,.18)') + '">' + STAR + '</span>';
    }
    return out;
  }

  function reviewAvatar(r) {
    return r.avatar || (r.av ? img(r.av, 160, 160) : '');
  }

  /* Il link è facoltativo e può puntare a una scheda Google, a un social o a
     qualsiasi pagina: si apre in una scheda nuova e non segue il sito. */
  function reviewLink(r) {
    if (!r.link || !/^https?:\/\//i.test(r.link)) { return ''; }
    return '<a class="rev-link" href="' + escapeHtml(r.link) + '" target="_blank" rel="noopener noreferrer nofollow">' +
      escapeHtml(r.linkLabel || 'Leggi la recensione') +
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>' +
      '</a>';
  }

  if (track && dotsHost) {
    REVIEWS.forEach(function (r, i) {
      var slide = el('div', { 'class': 'rev-slide' });
      slide.innerHTML =
        '<div class="rev-card">' +
          '<div class="stars" role="img" aria-label="Valutazione ' + Number(r.stars || 5) + ' stelle su 5">' + starsHtml(Number(r.stars || 5)) + '</div>' +
          '<blockquote>' + escapeHtml(r.text || '') + '</blockquote>' +
          '<div class="rev-who">' +
            '<img src="' + escapeHtml(reviewAvatar(r)) + '" alt="' + escapeHtml(r.alt || ('Ritratto di ' + (r.name || 'un ospite'))) + '" loading="lazy" decoding="async" />' +
            '<span><b>' + escapeHtml(r.name || 'Ospite') + '</b>' + (r.role ? '<span>' + escapeHtml(r.role) + '</span>' : '') + '</span>' +
          '</div>' +
          reviewLink(r) +
        '</div>';
      track.appendChild(slide);

      var dot = el('button', { 'class': 'dot', type: 'button', role: 'tab', 'aria-label': 'Vai alla recensione ' + (i + 1), 'aria-selected': i === 0 ? 'true' : 'false' });
      dot.addEventListener('click', function () { goRev(i); });
      dotsHost.appendChild(dot);
    });
  }

  function goRev(i) {
    revIndex = (i + REVIEWS.length) % REVIEWS.length;
    if (track) { track.style.transform = 'translateX(-' + (revIndex * 100) + '%)'; }
    $$('.dot', dotsHost).forEach(function (d, di) { d.setAttribute('aria-selected', di === revIndex ? 'true' : 'false'); });
  }
  var revPrev = $('#rev-prev'), revNext = $('#rev-next');
  if (revPrev) { revPrev.addEventListener('click', function () { goRev(revIndex - 1); }); }
  if (revNext) { revNext.addEventListener('click', function () { goRev(revIndex + 1); }); }

  // keyboard on the reviews section, autoplay (paused on hover/focus and reduced motion)
  var reviewsRoot = $('#reviews-root');
  if (reviewsRoot) {
    reviewsRoot.setAttribute('tabindex', '0');
    reviewsRoot.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { goRev(revIndex - 1); }
      if (e.key === 'ArrowRight') { goRev(revIndex + 1); }
    });
    if (!reduceMotion) {
      var timer = null;
      var startAuto = function () { if (timer === null) { timer = setInterval(function () { goRev(revIndex + 1); }, 6500); } };
      var stopAuto = function () { if (timer !== null) { clearInterval(timer); timer = null; } };
      reviewsRoot.addEventListener('mouseenter', stopAuto);
      reviewsRoot.addEventListener('mouseleave', startAuto);
      reviewsRoot.addEventListener('focusin', stopAuto);
      reviewsRoot.addEventListener('focusout', startAuto);
      document.addEventListener('visibilitychange', function () { document.hidden ? stopAuto() : startAuto(); });
      startAuto();
    }
  }

  /* ---------- 13. Misc interactions ---------- */
  var banner = $('#demo-banner');
  var bannerClose = $('#banner-close');
  if (bannerClose) {
    bannerClose.addEventListener('click', function () {
      banner.style.display = 'none';
      toast('Avviso nascosto. Ricorda: questo resta un sito dimostrativo.', 'info');
    });
  }

  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () { copyText(b.getAttribute('data-copy'), 'Copiato negli appunti.'); });
  });
  var mapCopy = $('#map-copy');
  if (mapCopy) { mapCopy.addEventListener('click', function () { copyText(contentSettings().address || 'Via Roma 12, 20121 Milano (MI)', 'Indirizzo copiato negli appunti.'); }); }
  $$('[data-social]').forEach(function (b) {
    b.addEventListener('click', function () { toast('Profilo ' + b.getAttribute('data-social') + ': nessun collegamento configurato.', 'info'); });
  });
  var footerNote = $('#footer-demo-note');
  if (footerNote) {
    footerNote.addEventListener('click', function () {
      toast('LUMIÈRE è un sito vetrina dimostrativo: contenuti, immagini d\u2019atmosfera, prezzi e recensioni sono inventati per mostrare il progetto.', 'info');
    });
  }
  var toTop = $('#to-top');
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }
  var yearEl = $('#year');
  if (yearEl) { yearEl.textContent = String(new Date().getFullYear()); }

  // smooth scroll with sticky-nav offset for in-page anchors
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#' || id.length < 2) { return; }
      var target = document.getElementById(id.slice(1));
      if (!target) { return; }
      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.pageYOffset - 76;
      window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
      closeNav();
      if (history.replaceState) { history.replaceState(null, '', id); }
    });
  });

  /* ---------- 14. Interactive opening hours ---------- */
  (function openingHours() {
    var daysHost = $('#hours-days');
    var panelHost = $('#hours-panel');
    var statusHost = $('#hours-status');
    var clockHost = $('#hours-clock');
    if (!daysHost || !panelHost || !statusHost) { return; }

    // Default demo schedule indexed like Date#getDay() – 0 = Sunday.
    var DEFAULT_WEEK = {
      0: { short: 'Dom', name: 'Domenica', services: [['Pranzo', '12:00', '16:00'], ['Cena', '18:00', '00:00']] },
      1: { short: 'Lun', name: 'Lunedì', services: [] },
      2: { short: 'Mar', name: 'Martedì', services: [['Cena', '18:00', '00:00']] },
      3: { short: 'Mer', name: 'Mercoledì', services: [['Cena', '18:00', '00:00']] },
      4: { short: 'Gio', name: 'Giovedì', services: [['Cena', '18:00', '00:00']] },
      5: { short: 'Ven', name: 'Venerdì', services: [['Cena', '18:00', '02:00']] },
      6: { short: 'Sab', name: 'Sabato', services: [['Cena', '18:00', '02:00']] }
    };
    var ORDER = [1, 2, 3, 4, 5, 6, 0]; // week starts on Monday

    // Orari gestiti dal pannello: array di 7 giorni { day, name, short, services }.
    function weekFromContent(list) {
      if (!Array.isArray(list) || list.length !== 7) { return null; }
      var names = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
      var shorts = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
      var out = {};
      list.forEach(function (row, index) {
        var day = Number(row && row.day);
        if (!(day >= 0 && day <= 6)) { day = index; }
        out[day] = {
          short: shorts[day],
          name: names[day],
          services: Array.isArray(row.services) ? row.services.filter(function (sv) { return sv && sv[1] && sv[2]; }) : []
        };
      });
      return out;
    }
    var WEEK = weekFromContent(contentSettings().hours) || DEFAULT_WEEK;
    var ICON_CLOSED = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12h8"/></svg>';

    function toMin(t) { var p = t.split(':'); return (parseInt(p[0], 10) * 60) + parseInt(p[1], 10); }
    // a service whose end is not after its start runs past midnight
    function span(sv) { var s = toMin(sv[1]), e = toMin(sv[2]); if (e <= s) { e += 1440; } return { s: s, e: e, crosses: e > 1440 }; }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function fmt(m) { m = ((m % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
    function endLabel(t) { return t === '00:00' ? '24:00' : t; }
    function totalHours(day) { return day.services.reduce(function (a, sv) { var r = span(sv); return a + (r.e - r.s); }, 0) / 60; }
    function mini(day) {
      if (!day.services.length) { return 'Chiuso'; }
      return day.services.map(function (sv) {
        return sv[1].slice(0, 2) + '\u2013' + (sv[2] === '00:00' ? '24' : sv[2].slice(0, 2));
      }).join(' \u00b7 ');
    }

    var today = new Date().getDay();
    var selected = today;

    function paintChips() {
      $$('.day', daysHost).forEach(function (b) {
        var isSel = parseInt(b.getAttribute('data-day'), 10) === selected;
        b.setAttribute('aria-selected', isSel ? 'true' : 'false');
        b.tabIndex = isSel ? 0 : -1;
      });
    }

    function paintPanel() {
      var day = WEEK[selected];
      panelHost.setAttribute('aria-labelledby', 'hours-tab-' + selected);
      var head = '<div class="hours-panel__day"><h4>' + day.name +
        (selected === today ? '<span class="hours-panel__today">oggi</span>' : '') +
        '</h4><span>' + (day.services.length ? 'Totale ' + totalHours(day) + 'h di servizio' : 'Chiuso tutto il giorno') + '</span></div>';
      var body;
      if (!day.services.length) {
        body = '<p class="hours__closed">' + ICON_CLOSED + 'Nessun servizio previsto in questo giorno: il ristorante è chiuso. Seleziona un altro giorno per vedere i turni.</p>';
      } else {
        body = day.services.map(function (sv) {
          var r = span(sv);
          return '<div class="svc"><span><b>' + escapeHtml(sv[0]) + '</b><small>Servizio ' + escapeHtml(String(sv[0]).toLowerCase()) +
            (r.crosses ? ' \u00b7 dopo mezzanotte' : '') + '</small></span><em>' + escapeHtml(sv[1]) + ' \u2013 ' + escapeHtml(endLabel(sv[2])) + '</em></div>';
        }).join('');
        body += '<p class="hours__tip">Ultimo ingresso consigliato 45 minuti prima della chiusura.</p>';
      }
      panelHost.innerHTML = head + body;
    }

    function select(idx, moveFocus) {
      selected = idx;
      paintChips();
      paintPanel();
      if (moveFocus) { var b = $('#hours-tab-' + idx); if (b) { b.focus(); } }
    }

    function paintStatus() {
      var now = new Date();
      var nowMin = (now.getHours() * 60) + now.getMinutes();
      var t = now.getDay();
      var openTill = null;
      // still open on today's services?
      WEEK[t].services.forEach(function (sv) { var r = span(sv); if (nowMin >= r.s && nowMin < r.e) { openTill = r.e; } });
      // or on an overnight service started yesterday?
      if (openTill === null) {
        var y = (t + 6) % 7;
        WEEK[y].services.forEach(function (sv) {
          var r = span(sv);
          if (nowMin + 1440 >= r.s && nowMin + 1440 < r.e) { openTill = r.e - 1440; }
        });
      }
      if (openTill !== null) {
        statusHost.setAttribute('data-state', 'open');
        statusHost.innerHTML = '<i aria-hidden="true"></i>Aperto ora \u00b7 fino alle ' + endLabel(fmt(openTill));
      } else {
        var next = null;
        for (var off = 0; off <= 7 && !next; off++) {
          var idx = (t + off) % 7, list = WEEK[idx].services;
          for (var i = 0; i < list.length; i++) {
            if ((off * 1440) + span(list[i]).s > nowMin) { next = { off: off, idx: idx, start: span(list[i]).s }; break; }
          }
        }
        var when = 'chiuso';
        if (next) {
          when = next.off === 0 ? 'apre oggi alle ' + fmt(next.start)
            : next.off === 1 ? 'apre domani alle ' + fmt(next.start)
              : 'apre ' + WEEK[next.idx].name.toLowerCase() + ' alle ' + fmt(next.start);
        }
        statusHost.setAttribute('data-state', 'closed');
        statusHost.innerHTML = '<i aria-hidden="true"></i>Chiuso ora \u00b7 ' + when;
      }
      if (clockHost) { clockHost.textContent = 'Ora del dispositivo: ' + pad(now.getHours()) + ':' + pad(now.getMinutes()); }
    }

    // build the day tabs
    function buildDayTabs() {
      daysHost.innerHTML = '';
      ORDER.forEach(function (idx) {
        var day = WEEK[idx];
        var btn = el('button', {
          type: 'button',
          'class': 'day' + (day.services.length ? '' : ' is-shut'),
          role: 'tab',
          id: 'hours-tab-' + idx,
          'data-day': String(idx),
          'aria-selected': 'false',
          'aria-controls': 'hours-panel',
          tabindex: '-1'
        });
        btn.innerHTML = (idx === today ? '<span class="day__today">Oggi</span>' : '') +
          '<span class="day__name">' + day.short + '</span>' +
          '<span class="day__mini">' + mini(day) + '</span>';
        btn.addEventListener('click', function () { select(idx, false); });
        daysHost.appendChild(btn);
      });
    }
    buildDayTabs();

    // Aggiornamento live degli orari dal pannello di gestione.
    window.LUMIERE_SET_HOURS = function (list) {
      var next = weekFromContent(list);
      if (!next) { return; }
      WEEK = next;
      today = new Date().getDay();
      selected = today;
      buildDayTabs();
      select(today, false);
      paintStatus();
    };

    select(today, false);
    paintStatus();

    // roving-tabindex keyboard navigation
    daysHost.addEventListener('keydown', function (e) {
      var pos = ORDER.indexOf(selected);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); select(ORDER[(pos + 1) % ORDER.length], true); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); select(ORDER[(pos - 1 + ORDER.length) % ORDER.length], true); }
      else if (e.key === 'Home') { e.preventDefault(); select(ORDER[0], true); }
      else if (e.key === 'End') { e.preventDefault(); select(ORDER[ORDER.length - 1], true); }
    });

    // keep the open/closed badge honest as time passes (paused when the tab is hidden)
    var hoursTimer = setInterval(paintStatus, 60000);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        clearInterval(hoursTimer);
        hoursTimer = null;
      } else if (hoursTimer === null) {
        paintStatus();
        hoursTimer = setInterval(paintStatus, 60000);
      }
    });
  })();

  /* ---------- 14b. Contenuti online (impostazioni, media, refresh) ---------- */
  function renderExperienceMedia() {
    $$('[data-exp]').forEach(function (card, i) {
      var e = EXPERIENCES[i];
      if (!e) { return; }
      var im = card.querySelector('.card3d__img img');
      if (im) {
        var url = photo(e, 900);
        if (url && im.getAttribute('src') !== url) { im.src = url; }
        im.alt = e.alt || ('Ambiente ' + (e.n || '') + ' del ristorante');
      }
    });
  }

  /* Le scritte modificabili salvate nel pannello. Il testo arriva dal file dei
     contenuti: viene prima escapato e solo *così* diventa l'accento oro. */
  function richText(value) {
    return escapeHtml(String(value)).replace(/\*([^*]+)\*/g, '<em class="gold-text italic">$1</em>');
  }

  function applyTexts() {
    var texts = (window.LUMIERE_CONTENT && window.LUMIERE_CONTENT.texts) || {};
    $$('[data-text]').forEach(function (node) {
      var value = texts[node.getAttribute('data-text')];
      if (typeof value === 'string' && value.trim()) { node.innerHTML = richText(value); }
    });
  }

  function applySettings() {
    applyTexts();
    var s = contentSettings();
    if (!s || !Object.keys(s).length) { renderExperienceMedia(); return; }

    var heroImg = $('#hero-img');
    if (heroImg && s.heroImage) {
      if (heroImg.getAttribute('src') !== s.heroImage) { heroImg.src = s.heroImage; }
      if (s.heroAlt) { heroImg.alt = s.heroAlt; }
    }
    if (s.name) {
      document.title = s.name + ' · ' + (s.tagline || 'Ristorante');
      $$('.brand__name').forEach(function (n) { n.textContent = s.name; });
    }
    if (s.tagline) { $$('.brand__sub').forEach(function (n) { n.textContent = s.tagline; }); }

    var contacts = { address: '#val-address', phone: '#val-phone', email: '#val-email' };
    Object.keys(contacts).forEach(function (k) {
      if (!s[k]) { return; }
      var node = $(contacts[k]);
      if (node) { node.textContent = s[k]; }
    });
    var footer = { address: '#footer-address', phone: '#footer-phone', email: '#footer-email' };
    Object.keys(footer).forEach(function (k) {
      if (!s[k]) { return; }
      var node = $(footer[k]);
      if (node) { node.textContent = s[k]; }
    });
    $$('[data-copy]').forEach(function (b) {
      var label = (b.getAttribute('aria-label') || '').toLowerCase();
      var key = label.indexOf('indirizzo') >= 0 ? 'address' : label.indexOf('telefono') >= 0 ? 'phone' : label.indexOf('email') >= 0 ? 'email' : null;
      if (key && s[key]) { b.setAttribute('data-copy', s[key]); }
    });
    if (s.hoursSummary) { var fh = $('#footer-hours'); if (fh) { fh.textContent = s.hoursSummary; } }
    if (s.hoursNote) { var hn = $('#hours-note-text'); if (hn) { hn.textContent = s.hoursNote; } }

    renderExperienceMedia();
  }

  /* Re-render dei contenuti publici quando il backend cambia (pannello o PWA). */
  function refreshContent(next) {
    window.LUMIERE_CONTENT = next || {};
    syncData();
    applySettings();
    renderMenuTabs();
    var known = CATEGORIES.some(function (c) { return c.id === activeCat; });
    if (!known) { activeCat = CATEGORIES.length ? CATEGORIES[0].id : ''; }
    if (menuGrid) { renderDishes(activeCat); }
    if (menuTabs) {
      $$('.menu-tab', menuTabs).forEach(function (t) {
        t.setAttribute('aria-selected', t.getAttribute('data-cat') === activeCat ? 'true' : 'false');
      });
    }
    renderGallery();
    if (typeof window.LUMIERE_SET_HOURS === 'function') { window.LUMIERE_SET_HOURS(contentSettings().hours); }
    if (typeof window.LUMIERE_SET_DRINKS === 'function') { window.LUMIERE_SET_DRINKS(); }
  }
  window.LUMIERE_REFRESH = refreshContent;
  applySettings();

  /* ---------- 15. Cocktail 3D viewer ----------
     A procedural cocktail (glass + liquid + ice + garnish) built with three.js.
     The tab list and the detail text are plain DOM and work on their own: if the
     library or WebGL is unavailable, the stage falls back to a still photo and
     the section keeps switching the written description. */
  (function cocktailRoom() {
    var stage = $('#drink-stage');
    var canvas = $('#drink-canvas');
    var listHost = $('#drink-list');
    var detail = $('#drink-detail');
    var tagEl = $('#drink-tag');
    var spinBtn = $('#drink-spin');
    if (!stage || !canvas || !listHost || !detail) { return; }

    var BASE_DRINKS = [
      {
        id: 'signature', name: 'Spritz del Sole', p: 16, grad: '28%', glassLabel: 'Coupe ghiacciato',
        glass: 'coupe', color: 0x9c4514, ice: 'none',
        garnish: { type: 'wheel', color: 0xd9791f, rind: 0x8a3a0e },
        garnishLabel: 'Scorza d\u2019arancia bruciata',
        ings: ['Distillato affumicato', 'Vermouth rosso', 'Bitter alle erbe', 'Scorza d\u2019arancia'],
        note: 'Apre sul legno tostato e chiude con gli agrumi bruciati: il drink pi\u00f9 scuro della carta.'
      },
      {
        id: 'golden', name: 'Golden Hour', p: 15, grad: '14%', glassLabel: 'Highball con ghiaccio',
        glass: 'highball', color: 0xe0a02b, ice: 'cubes',
        garnish: { type: 'wheel', color: 0xf0b731, rind: 0xc07a12 },
        garnishLabel: 'Fetta d\u2019arancia e zenzero',
        ings: ['Distillato agrumato', 'Passion fruit', 'Sciroppo di miele', 'Zenzero'],
        note: 'Tropicale e luminoso, con una nota piccante di zenzero sul finale.'
      },
      {
        id: 'negroni', name: 'Negroni Affumicato', p: 15, grad: '24%', glassLabel: 'Tumbler basso',
        glass: 'rocks', color: 0xb0351a, ice: 'big',
        garnish: { type: 'peel', color: 0xe0812a },
        garnishLabel: 'Nastro d\u2019arancia fiammato',
        ings: ['Gin', 'Vermouth rosso', 'Bitter', 'Affumicatura al ciliegio'],
        note: 'Parti uguali, ghiaccio pieno e un velo di fumo: amaro, caldo, deciso.'
      },
      {
        id: 'mojito', name: 'Mediterranean Mojito', p: 14, grad: '12%', glassLabel: 'Highball con ghiaccio',
        glass: 'highball', color: 0xc2ddb2, ice: 'cubes',
        garnish: { type: 'mint', leaf: 0x3d6b32, leaf2: 0x548a3e },
        garnishLabel: 'Mazzetto di menta e basilico',
        ings: ['Rum bianco', 'Lime', 'Menta fresca', 'Soda e basilico'],
        note: 'Fresco e ghiacciato, con la menta che apre e il basilico che chiude.'
      }
    ];

    var active = 0;

    /* Modelli 3D disponibili: il pannello sceglie vetro, ghiaccio, colore e
       guarnizione di ogni cocktail; "automatico" lascia il preset legato alla
       forma del bicchiere. */
    var MODEL = window.LUMIERE_DRINK3D || null;
    var GLASS_LABELS = (MODEL && MODEL.GLASS_LABELS) || { coupe: 'Coupe', highball: 'Highball', rocks: 'Tumbler basso', flute: 'Fl\u00fbte', martini: 'Martini' };
    var GARNISH_LABELS = (MODEL && MODEL.GARNISH_LABELS) || { wheel: 'Fetta d\u2019arancia', peel: 'Nastro d\u2019arancia', mint: 'Menta fresca', none: 'Senza guarnizione' };
    var GARNISH_PRESETS = {
      wheel: { label: 'Fetta d\u2019arancia', preset: { type: 'wheel', color: 0xe08a2a, rind: 0x8a3a0e } },
      peel: { label: 'Nastro d\u2019arancia', preset: { type: 'peel', color: 0xe0812a } },
      mint: { label: 'Menta fresca', preset: { type: 'mint', leaf: 0x3d6b32, leaf2: 0x548a3e } }
    };

    function hex(n) {
      var value = typeof n === 'number' ? n : parseInt(String(n == null ? '' : n).replace('#', ''), 16);
      return ('000000' + (isFinite(value) ? value : 0x888888).toString(16)).slice(-6);
    }
    function swatch(d) { return '#' + hex(d.color); }

    // La lista 3D segue la carta gestita dal pannello: nome, prezzo,
    // ingredienti e nota vengono dai contenuti online; vetro, ghiaccio, colore
    // e guarnizione sono quelli scelti per ogni cocktail. Nel Bar 3D entrano
    // SOLO i cocktail e solo quelli che il ristoratore non ha escluso con
    // «Mostra nel Bar 3D»: piatti e bevande di altre categorie restano in carta.
    function contentDrinks() {
      var all = (window.LUMIERE_CONTENT && window.LUMIERE_CONTENT.dishes) || [];
      if (!all.length) { return BASE_DRINKS; }
      var drinks = all.filter(function (d) { return d.c === 'cocktail' && d.bar3d !== false; });
      return drinks.map(function (d, i) {
        var base = BASE_DRINKS[i % BASE_DRINKS.length];
        var copy = {};
        Object.keys(base).forEach(function (k) { copy[k] = base[k]; });
        copy.id = d.id || base.id;
        copy.name = d.n || base.name;
        copy.p = d.p != null ? d.p : base.p;
        copy.image = d.image || '';
        copy.ings = (Array.isArray(d.ings) && d.ings.length) ? d.ings : base.ings;
        copy.note = d.note || base.note;
        copy.grad = d.abv || '';
        if (d.color) { copy.color = d.color; }
        if (d.glass && GLASS_LABELS[d.glass]) {
          copy.glass = d.glass;
          copy.glassLabel = GLASS_LABELS[d.glass];
        }
        copy.ice = d.ice || ((MODEL && MODEL.DEFAULT_ICE) ? MODEL.DEFAULT_ICE[copy.glass] : '') || base.ice;
        if (d.garnish === 'none') {
          copy.garnish = { type: 'none' };
          copy.garnishLabel = GARNISH_LABELS.none;
        } else if (d.garnish && GARNISH_PRESETS[d.garnish]) {
          copy.garnish = GARNISH_PRESETS[d.garnish].preset;
          copy.garnishLabel = GARNISH_PRESETS[d.garnish].label;
        }
        return copy;
      });
    }
    var DRINKS = contentDrinks();

    /* Bar 3D vuoto: nessun cocktail (o tutti esclusi dal ristoratore).
       La sezione resta nella pagina, ma senza scena e con un messaggio. */
    function paintEmptyBar() {
      var empty = !DRINKS.length;
      stage.classList.toggle('is-empty', empty);
      if (!empty) { return; }
      listHost.innerHTML = '';
      detail.innerHTML = '<p class="drink__empty">Nessun cocktail nel Bar 3D. Aggiungi un cocktail dalla sezione <b>Piatti</b> del pannello e lascia attiva l’opzione «Mostra nel Bar 3D»: solo i cocktail possono comparire qui.</p>';
      if (tagEl) { tagEl.textContent = 'Bar 3D vuoto'; }
    }

    /* --- tab list (independent from WebGL) --- */
    function buildDrinkList() {
      listHost.innerHTML = '';
      DRINKS.forEach(function (d, i) {
        var b = el('button', {
          type: 'button', role: 'tab', 'class': 'drink__item',
          id: 'drink-tab-' + d.id, 'aria-controls': 'drink-detail',
          'aria-selected': i === 0 ? 'true' : 'false', tabindex: i === 0 ? '0' : '-1'
        });
        b.innerHTML = '<span class="drink__dot" style="background:' + swatch(d) + ';color:' + swatch(d) + '"></span>' +
          '<span><b>' + escapeHtml(d.name) + '</b><i>' + escapeHtml(d.ings[0] || 'Ricetta della casa') + ' \u00b7 € ' + escapeHtml(d.p) + '</i></span>';
        b.addEventListener('click', function () { select(i, false); });
        listHost.appendChild(b);
      });
    }
    buildDrinkList();
    paintEmptyBar();

    function renderDetail(d) {
      if (!d) { return; }
      detail.setAttribute('aria-labelledby', 'drink-tab-' + d.id);
      detail.innerHTML =
        (d.image ? '<figure class="drink__photo"><img src="' + escapeHtml(d.image) + '" alt="' + escapeHtml(d.name) + ' nella foto della carta" loading="lazy" decoding="async" /><figcaption>Foto della carta</figcaption></figure>' : '') +
        '<h3>' + escapeHtml(d.name) + '</h3>' +
        '<p class="drink__garnish">' + escapeHtml(d.garnishLabel) + '</p>' +
        '<div class="drink__ings">' + d.ings.map(function (x) { return '<span>' + escapeHtml(x) + '</span>'; }).join('') + '</div>' +
        '<p class="drink__taste">' + escapeHtml(d.note) + '</p>' +
        '<div class="drink__stats">' +
          '<div class="drink__stat"><em>€ ' + escapeHtml(d.p) + '</em><small>In carta</small></div>' +
          '<div class="drink__stat"><em>' + escapeHtml(d.grad || '\u2013') + '</em><small>Gradazione</small></div>' +
          '<div class="drink__stat"><em>' + escapeHtml(d.glassLabel) + '</em><small>Servizio</small></div>' +
        '</div>' +
        '<div class="form-actions"><button class="btn btn--ghost btn--sm" type="button" id="drink-menu-btn">Apri la scheda nella carta</button></div>';
      /* Una foto mancante non deve lasciare un riquadro rotto nel Bar 3D. */
      var photoImg = detail.querySelector('.drink__photo img');
      if (photoImg) {
        photoImg.addEventListener('error', function () {
          var fig = photoImg.closest('.drink__photo');
          if (fig) { fig.hidden = true; }
        });
      }
      var mb = $('#drink-menu-btn', detail);
      if (mb) {
        mb.addEventListener('click', function () {
          for (var k = 0; k < DISHES.length; k++) {
            if (DISHES[k].n === d.name) { openDish(DISHES[k]); return; }
          }
          toast('Questo aperitivo non ha ancora una scheda completa nella carta.');
        });
      }
    }

    var applyDrink = null;   // assigned by the 3D module once three.js is ready
    function select(i, focus) {
      if (!DRINKS.length) { return; }
      active = i;
      var btns = $$('.drink__item', listHost);
      btns.forEach(function (b, k) {
        b.setAttribute('aria-selected', k === i ? 'true' : 'false');
        b.setAttribute('tabindex', k === i ? '0' : '-1');
      });
      if (focus && btns[i]) { btns[i].focus(); }
      var drink = DRINKS[i];
      if (drink) {
        var fallbackImg = $('#drink-fallback');
        if (fallbackImg && drink.image) { fallbackImg.src = drink.image; }
      }
      renderDetail(drink);
      if (applyDrink) { applyDrink(drink); }
    }

    // Refresh live della lista cocktail dal pannello.
    window.LUMIERE_SET_DRINKS = function () {
      DRINKS = contentDrinks();
      active = 0;
      buildDrinkList();
      paintEmptyBar();
      if (DRINKS.length) { ensureThree(); select(0, false); }
    };

    listHost.addEventListener('keydown', function (e) {
      var n = DRINKS.length, i = active;
      if (!n) { return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); select((i + 1) % n, true); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); select((i - 1 + n) % n, true); }
      else if (e.key === 'Home') { e.preventDefault(); select(0, true); }
      else if (e.key === 'End') { e.preventDefault(); select(n - 1, true); }
    });

    /* --- graceful degradation --- */
    function goFlat() {
      stage.classList.add('is-flat');
      if (tagEl) { tagEl.textContent = 'Anteprima fotografica'; }
    }

    var hasWebGL = (function () {
      try {
        var c = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
      } catch (err) { return false; }
    })();
    if (!hasWebGL) { goFlat(); }

    var lowPower = window.matchMedia('(max-width:820px)').matches || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
    var threeLoading = false;

    /* three.js si carica solo quando c'è almeno un cocktail da mostrare: se la
       carta non ne ha, il Bar resta leggero. */
    function ensureThree() {
      if (!hasWebGL || threeLoading || !DRINKS.length) { return; }
      threeLoading = true;
      var loadTimer = setTimeout(goFlat, 7000);
      import(/* webpackIgnore: true */ THREE_URL).then(function (THREE) {
        clearTimeout(loadTimer);
        try { start(THREE); } catch (err) { goFlat(); }
      }).catch(function () { clearTimeout(loadTimer); goFlat(); });
    }
    if (DRINKS.length) { ensureThree(); }

    function start(THREE) {
      /* ---- renderer / scene / camera ---- */
      var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !lowPower, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.2 : 1.7));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      var scene = new THREE.Scene();
      var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
      camera.position.set(0, 0.8, 9.4);
      camera.lookAt(0, 0, 0);

      /* ---- studio environment: a small canvas gradient used as an env map ---- */
      (function studioEnv() {
        try {
          var c = document.createElement('canvas');
          c.width = 256; c.height = 128;
          var x = c.getContext('2d');
          var grd = x.createLinearGradient(0, 0, 0, 128);
          grd.addColorStop(0, '#4a3d22'); grd.addColorStop(0.45, '#16161c'); grd.addColorStop(1, '#050508');
          x.fillStyle = grd; x.fillRect(0, 0, 256, 128);
          x.globalAlpha = 0.9;
          x.filter = 'blur(12px)';
          x.fillStyle = '#f6e3b0'; x.beginPath(); x.ellipse(66, 30, 46, 20, 0, 0, 6.3); x.fill();
          x.fillStyle = '#93a8ff'; x.beginPath(); x.ellipse(198, 46, 42, 18, 0, 0, 6.3); x.fill();
          x.filter = 'none';
          var tex = new THREE.CanvasTexture(c);
          tex.mapping = THREE.EquirectangularReflectionMapping;
          tex.colorSpace = THREE.SRGBColorSpace;
          var pmrem = new THREE.PMREMGenerator(renderer);
          scene.environment = pmrem.fromEquirectangular(tex).texture;
          pmrem.dispose();
          tex.dispose();
        } catch (err) { /* no env map: materials still render, just flatter */ }
      })();

      /* ---- lights ---- */
      scene.add(new THREE.AmbientLight(0xffffff, 0.5));
      var keyLight = new THREE.DirectionalLight(0xfff0d2, 2.4);
      keyLight.position.set(4, 7.5, 6);
      scene.add(keyLight);
      var backLight = new THREE.DirectionalLight(0x9fb4ff, 1.3);
      backLight.position.set(-6, 2.5, -5);
      scene.add(backLight);
      var warmLight = new THREE.PointLight(0xffc061, 26, 26);
      warmLight.position.set(2.6, 4.6, 3.4);
      scene.add(warmLight);

      /* ---- soft contact shadow on the "counter" ---- */
      var shadowTex = (function () {
        var c = document.createElement('canvas'); c.width = c.height = 128;
        var x = c.getContext('2d');
        var grd = x.createRadialGradient(64, 64, 3, 64, 64, 62);
        grd.addColorStop(0, 'rgba(0,0,0,.85)');
        grd.addColorStop(0.55, 'rgba(0,0,0,.30)');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = grd; x.fillRect(0, 0, 128, 128);
        var t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      })();
      var shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(5, 5),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.75, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      scene.add(shadow);

      /* ---- modello condiviso: vetro, liquido, ghiaccio e guarnizione ----
         Il costruttore vive in assets/js/drink-model.js perché è lo stesso
         usato dall'anteprima del pannello: quello che il ristoratore sceglie
         è esattamente quello che il cliente vede nel Bar 3D. */
      var DRINK3D = window.LUMIERE_DRINK3D;

      var model = null, built = null, liquidGroup = null, pour = 0;

      function disposeModel() {
        if (built) { built.dispose(); built = null; }
        if (model) { scene.remove(model); model = null; }
        liquidGroup = null;
      }

      function buildModel(d) {
        disposeModel();
        if (!DRINK3D) { return; }
        built = DRINK3D.build(THREE, d, { lowPower: lowPower });
        var g = built.group;
        var s = 3.1 / built.span;
        g.scale.setScalar(s);
        g.position.y = -(built.rimY * s) / 2;

        model = g;
        liquidGroup = built.liquidGroup;
        scene.add(g);
        shadow.position.y = -(built.rimY * s) / 2 + 0.004;
        shadow.scale.setScalar(Math.max(0.62, built.footR * s * 0.9));
        liquidGroup.scale.y = 1;
        pour = 0;
      }

      /* ---- interaction state ---- */
      var running = false, lastT = 0, dragging = false;
      var lastX = 0, lastY = 0;
      var spinning = !reduceMotion;
      var ry = 0, rx = 0.08, tRy = 0, tRx = 0.08;
      var lastW = 0, lastH = 0;

      function setSpin(on, silent) {
        spinning = on;
        if (spinBtn) {
          spinBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
          spinBtn.setAttribute('aria-label', on ? 'Ferma la rotazione automatica' : 'Avvia la rotazione automatica');
        }
        if (!silent) { wake(); }
      }

      function inView() {
        var r = stage.getBoundingClientRect();
        var vh = window.innerHeight || 800;
        return r.bottom > -80 && r.top < vh + 80;
      }

      function resize() {
        var w = Math.round(stage.clientWidth), h = Math.round(stage.clientHeight);
        if (!w || !h || (w === lastW && h === lastH)) { return; }
        lastW = w; lastH = h;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }

      function easeOut(p) { return 1 - Math.pow(1 - p, 3); }

      /* One synchronous draw, so the first frame is on screen before (and even
         without) an animation frame: the loop is only needed for motion. */
      function draw() {
        if (!model || !liquidGroup) { return; }
        resize();
        model.rotation.y = ry;
        model.rotation.x = rx;
        renderer.render(scene, camera);
        canvas.classList.add('is-on');
      }

      function frame(now) {
        if (document.hidden || !inView()) { running = false; lastT = 0; return; }
        var dt = lastT ? Math.min(64, now - lastT) : 16;
        lastT = now;
        var k = reduceMotion ? 1 : Math.min(1, (dt / 16) * 0.12);

        if (spinning && !dragging) { tRy += dt * 0.00022; }
        ry += (tRy - ry) * k;
        rx += (tRx - rx) * k;

        if (reduceMotion) {
          pour = 1;
          liquidGroup.scale.y = 1;
        } else {
          pour = Math.min(1, pour + dt / 620);
          liquidGroup.scale.y = 0.22 + 0.78 * easeOut(pour);
        }

        draw();

        var settled = !spinning && !dragging && Math.abs(tRy - ry) < 0.0008 && Math.abs(tRx - rx) < 0.0008 && pour >= 1;
        if (settled) { running = false; lastT = 0; } else { requestAnimationFrame(frame); }
      }

      function wake() {
        if (running || document.hidden) { return; }
        running = true;
        lastT = 0;
        requestAnimationFrame(frame);
      }

      /* drag to rotate (pointer events cover mouse, touch and pen) */
      stage.addEventListener('pointerdown', function (e) {
        if (e.target.closest && e.target.closest('.drink__tools')) { return; }
        dragging = true;
        lastX = e.clientX; lastY = e.clientY;
        stage.classList.add('is-grabbing', 'is-touched');
        if (stage.setPointerCapture) { try { stage.setPointerCapture(e.pointerId); } catch (err) {} }
        wake();
      });
      stage.addEventListener('pointermove', function (e) {
        if (!dragging) { return; }
        var dx = e.clientX - lastX, dy = e.clientY - lastY;
        lastX = e.clientX; lastY = e.clientY;
        tRy += dx * 0.008;
        tRx = Math.max(-0.4, Math.min(0.55, tRx + dy * 0.006));
        wake();
      });
      function endDrag() {
        if (!dragging) { return; }
        dragging = false;
        stage.classList.remove('is-grabbing');
        wake();
      }
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);
      window.addEventListener('pointerup', endDrag);

      var ccw = $('#drink-ccw'), cw = $('#drink-cw'), reset = $('#drink-reset');
      if (ccw) { ccw.addEventListener('click', function () { tRy -= 0.55; wake(); }); }
      if (cw) { cw.addEventListener('click', function () { tRy += 0.55; wake(); }); }
      if (reset) { reset.addEventListener('click', function () { tRy = 0; tRx = 0.08; wake(); }); }
      if (spinBtn) { spinBtn.addEventListener('click', function () { setSpin(!spinning); }); }

      window.addEventListener('scroll', function () { if (!running && inView()) { wake(); } }, { passive: true });
      window.addEventListener('resize', function () { resize(); wake(); });
      document.addEventListener('visibilitychange', function () { draw(); if (!document.hidden && inView()) { wake(); } });

      // wire the tab list to the 3D scene
      applyDrink = function (d) { buildModel(d); draw(); wake(); };
      buildModel(DRINKS[active]);
      setSpin(!reduceMotion, true);
      draw();
      wake();
    }

    select(0, false);
  })();

  // keep reduced-motion preference in sync at runtime
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', function () { reduceMotion = motionQuery.matches; });
  }
};

/* Sezione Chef: la foto resta in vista e si muove con lo scorrimento. */
(function initChefScroll() {
  var photo = document.getElementById('chef-photo');
  var section = document.getElementById('chef');
  if (!photo || !section) { return; }
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { photo.style.transform = 'none'; return; }
  var tick = 0;
  function update() {
    tick = 0;
    var r = section.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight;
    if (r.bottom < -100 || r.top > vh + 100) { return; }
    var progress = (vh - r.top) / (vh + r.height);
    var y = (progress - 0.5) * 54;
    photo.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0) scale(1.08)';
  }
  function queue() {
    if (tick) { return; }
    tick = window.requestAnimationFrame ? window.requestAnimationFrame(update) : setTimeout(update, 16);
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
})();

/* Scena 3D dei piatti: il modulo arriva solo quando la sezione si avvicina. */
(function initDishScene() {
  var canvas = document.getElementById('scene3d');
  if (!canvas) { return; }
  var started = false;
  function go() {
    if (started) { return; }
    started = true;
    import('/assets/js/scene-3d.js?v=2').catch(function () { /* resta il resto del sito */ });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) { return; }
      io.disconnect();
      go();
    }, { rootMargin: '450px 0px' });
    io.observe(canvas);
  } else {
    window.addEventListener('load', go, { once: true });
  }
})();

/* Scia del cursore: piccole scintille oro che seguono il puntatore. */
(function initGoldTrail() {
  if (typeof window === 'undefined' || !window.requestAnimationFrame) { return; }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine) { return; }
  var canvas = document.createElement('canvas');
  canvas.id = 'gold-trail';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  if (!ctx) { return; }
  var dpr = 1, w = 0, h = 0;
  var sparks = [];
  var last = 0, raf = 0;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);
  function draw() {
    raf = 0;
    ctx.clearRect(0, 0, w, h);
    var alive = false;
    for (var i = 0; i < sparks.length; i++) {
      var sp = sparks[i];
      sp.life -= 0.022;
      if (sp.life <= 0) { continue; }
      alive = true;
      sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.012;
      var a = sp.life * sp.life;
      var s = sp.size * (0.35 + sp.life * 0.85);
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot + sp.life * 2.2);
      ctx.globalAlpha = a;
      ctx.fillStyle = sp.tone < 0.55 ? '#D4AF37' : '#F5D76E';
      ctx.beginPath();
      ctx.moveTo(0, -s); ctx.lineTo(s * 0.42, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.42, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    sparks = sparks.filter(function (sp) { return sp.life > 0; });
    if (alive) { raf = requestAnimationFrame(draw); }
  }
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') { return; }
    var now = performance.now();
    if (now - last < 26) { return; }
    last = now;
    sparks.push({
      x: e.clientX, y: e.clientY,
      vx: (Math.random() - 0.5) * 1.5,
      vy: -Math.random() * 1.2 - 0.25,
      life: 1,
      size: 2.8 + Math.random() * 4.2,
      rot: Math.random() * Math.PI,
      tone: Math.random()
    });
    if (sparks.length > 72) { sparks.shift(); }
    if (!raf) { raf = requestAnimationFrame(draw); }
  }, { passive: true });
})();

/* Il contenuto pubblico arriva dal backend quando configurato. Se il fetch
   non è disponibile si parte subito con i contenuti demo integrati. */
(function startLumiere() {
  var ready = window.LUMIERE_CONTENT_READY;
  var start = function () {
    try { lumiereBoot(); } catch (err) { if (window.console) { console.error('[LUMIÈRE] boot failed', err); } }
  };
  if (ready && typeof ready.then === 'function') { ready.then(start, start); } else { start(); }
})();
