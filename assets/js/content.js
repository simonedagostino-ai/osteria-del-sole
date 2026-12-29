/* =========================================================
   LUMIÈRE — public content loader
   API-first: reads from /api/content (D1 via Pages Functions).
   Fallback: if the API is unavailable, reads /assets/data/content.json
   (the static file updated via GitHub by the /gestione panel).
   Strategy: stale-while-revalidate with localStorage, immediate
   fallback to the demo content embedded in app.js, live revalidation while open.
   Nothing secret lives here: reading is public; writing needs the owner's
   authentication token inside the panel, never in this file.
   ========================================================= */
(function () {
  'use strict';

  var CONFIG = window.LUMIERE_CONFIG || {};
  var API_URL = '/api/content';
  var DATA_URL = String(CONFIG.contentUrl || '/assets/data/content.json');
  var USE_API = false;
  var POLL_MS = Math.max(30000, Number(CONFIG.contentPollMs) || 120000);
  var CACHE_KEY = 'osteria:content:v1';
  var CACHE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
  var configured = true;
  var lastSource = DATA_URL;

  var DAY_NAMES = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
  var DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
  var FALLBACK_IMAGE = '/images/tavolo.jpg';
  var FALLBACK_AVATAR = '/images/avatar-1.jpg';
  var HERO_3D = ['rings', 'orbits', 'particles', 'none'];
  var GLASS_NAMES = ['coupe', 'highball', 'rocks', 'flute', 'martini'];
  var GARNISH_TYPES = ['wheel', 'peel', 'mint', 'none'];
  var ICE_TYPES = ['none', 'cubes', 'big'];

  var lastVersion = null;
  var lastChecked = 0;
  var timer = null;
  var inFlight = null;

  function toNumber(value, fallback) {
    var n = Number(value);
    return isFinite(n) ? n : fallback;
  }

  function cleanList(value) {
    return Array.isArray(value) ? value.filter(function (x) { return x != null && String(x).trim() !== ''; }) : [];
  }

  function safeHttpLink(value) {
    var link = String(value == null ? '' : value).trim();
    return /^https?:\/\/[^\s]+$/i.test(link) ? link : '';
  }

  function safeHex(value) {
    var text = String(value == null ? '' : value).trim();
    return /^#[0-9a-f]{6}$/i.test(text) ? text.toLowerCase() : '';
  }

  function escapeText(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function normalizeHours(raw) {
    if (!Array.isArray(raw) || !raw.length) { return null; }
    var out = [];
    raw.forEach(function (row, index) {
      if (!row) { return; }
      var day = toNumber(row.day, index);
      if (day < 0 || day > 6) { day = index % 7; }
      var services = Array.isArray(row.services) ? row.services : [];
      out.push({
        day: day,
        name: DAY_NAMES[day],
        short: DAY_SHORT[day],
        services: services
          .filter(function (sv) { return Array.isArray(sv) && sv[1] && sv[2]; })
          .map(function (sv) { return [String(sv[0] || 'Servizio'), String(sv[1]), String(sv[2])]; })
      });
    });
    return out.length === 7 ? out : null;
  }

  function hoursSummary(hours) {
    if (!Array.isArray(hours)) { return ''; }
    var open = hours.filter(function (d) { return d.services && d.services.length; });
    if (!open.length) { return 'Chiuso'; }
    if (open.length === 7) { return 'Aperto tutti i giorni'; }
    var first = open[0];
    var last = open[open.length - 1];
    return first.short + '–' + last.short + ' · orari aggiornati dal ristorante';
  }

  function hoursText(hours) {
    if (!Array.isArray(hours)) { return ''; }
    var order = [1, 2, 3, 4, 5, 6, 0];
    return order.map(function (dayNumber) {
      var row = null;
      for (var i = 0; i < hours.length; i++) { if (hours[i].day === dayNumber) { row = hours[i]; break; } }
      if (!row) { return ''; }
      if (!row.services.length) { return row.name + ': chiuso'; }
      var spans = row.services.map(function (sv) {
        return escapeText(sv[0]) + ' ' + sv[1] + '–' + (sv[2] === '00:00' ? '24:00' : sv[2]);
      }).join(' · ');
      return row.name + ': ' + spans;
    }).filter(Boolean).join('<br>');
  }

  function normalize(payload) {
    if (!payload || typeof payload !== 'object') { return null; }
    var rawSettings = payload.settings || {};
    var hours = normalizeHours(rawSettings.hours);
    var settings = {
      name: rawSettings.name || '',
      tagline: rawSettings.tagline || '',
      description: rawSettings.description || '',
      heroImage: rawSettings.hero_image_url || '',
      heroAlt: rawSettings.hero_image_alt || '',
      address: rawSettings.address || '',
      phone: rawSettings.phone || '',
      email: rawSettings.email || '',
      reservationEmail: rawSettings.reservation_email || '',
      hours: hours || undefined,
      hoursSummary: rawSettings.hours_summary || hoursSummary(hours),
      hoursNote: rawSettings.hours_note || '',
      hero3d: HERO_3D.indexOf(rawSettings.hero_3d) >= 0 ? rawSettings.hero_3d : 'rings'
    };

    var categories = (payload.categories || []).map(function (c) {
      return { id: String(c.slug || c.id), label: c.label || 'Categoria' };
    }).filter(function (c) { return !!c.id; });

    var slugById = {};
    (payload.categories || []).forEach(function (c) {
      if (c && c.id != null) { slugById[String(c.id)] = String(c.slug || c.id); }
    });

    var dishes = (payload.dishes || []).map(function (d) {
      var rawCategory = d.category_slug != null ? d.category_slug
        : (d.category != null ? d.category : d.category_id);
      var categoryKey = String(rawCategory == null ? '' : rawCategory);
      var categorySlug = slugById[categoryKey] || categoryKey;
      var isCocktail = categorySlug === 'cocktail';
      return {
        id: d.id,
        c: categorySlug,
        n: d.name || 'Piatto',
        d: d.description || '',
        p: toNumber(d.price, 0),
        image: d.image_url || FALLBACK_IMAGE,
        t: cleanList(d.tags),
        a: cleanList(d.allergens).join(', ') || 'Nessuno dichiarato',
        ings: cleanList(d.ingredients),
        note: d.note || '',
        glass: isCocktail && GLASS_NAMES.indexOf(d.model_glass) >= 0 ? d.model_glass : '',
        garnish: isCocktail && GARNISH_TYPES.indexOf(d.model_garnish) >= 0 ? d.model_garnish : '',
        color: isCocktail ? safeHex(d.model_color) : '',
        ice: isCocktail && ICE_TYPES.indexOf(d.model_ice) >= 0 ? d.model_ice : '',
        abv: /^\d{1,3}%$/.test(String(d.abv == null ? '' : d.abv).trim()) ? String(d.abv).trim() : '',
        bar3d: isCocktail && !(d.bar_3d === 0 || d.bar_3d === '0' || d.bar_3d === false)
      };
    });

    var gallery = (payload.gallery || []).map(function (g) {
      return {
        id: g.id,
        image: g.image_url || FALLBACK_IMAGE,
        cap: g.caption || '',
        sub: g.sub || '',
        alt: g.alt || g.caption || 'Fotografia del ristorante',
        cls: g.layout || 'g-3'
      };
    });

    var experiences = (payload.experiences || []).map(function (e) {
      return {
        id: e.id,
        n: e.title || '',
        kicker: e.kicker || '',
        d: e.description || '',
        image: e.image_url || FALLBACK_IMAGE,
        alt: e.alt || ('Ambiente ' + (e.title || '') + ' del ristorante'),
        spec: cleanList(e.specs),
        list: cleanList(e.bullets)
      };
    });

    var reviews = (payload.reviews || []).map(function (r) {
      var stars = Math.round(toNumber(r.stars, 5));
      return {
        id: r.id,
        name: r.name || 'Ospite',
        role: r.role || '',
        stars: Math.max(1, Math.min(5, isFinite(stars) ? stars : 5)),
        avatar: r.avatar_url || r.avatar || FALLBACK_AVATAR,
        alt: r.alt || ('Ritratto di ' + (r.name || 'un ospite')),
        text: r.text || '',
        link: safeHttpLink(r.link),
        linkLabel: r.link_label || ''
      };
    }).filter(function (r) { return !!String(r.text).trim(); });

    var texts = {};
    var rawTexts = payload.texts && typeof payload.texts === 'object' ? payload.texts : {};
    Object.keys(rawTexts).forEach(function (key) {
      if (typeof rawTexts[key] === 'string') { texts[key] = rawTexts[key]; }
    });

    return {
      version: String(payload.version || ''),
      fetchedAt: new Date().toISOString(),
      settings: settings,
      texts: texts,
      categories: categories,
      dishes: dishes,
      gallery: gallery,
      experiences: experiences,
      reviews: reviews
    };
  }

  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) { return null; }
      var data = JSON.parse(raw);
      if (!data || !data.content || !data.savedAt) { return null; }
      if (data.source !== DATA_URL && data.source !== API_URL) { return null; }
      if (Date.now() - data.savedAt > CACHE_MAX_AGE) { return null; }
      return data.content;
    } catch (err) { return null; }
  }

  function writeCache(content) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ source: lastSource, savedAt: Date.now(), content: content }));
    } catch (err) { }
  }

  function syncChatbot(content) {
    var cfg = window.CHATBOT_CONFIG;
    if (!cfg || !content) { return; }
    var s = content.settings || {};
    cfg.business = cfg.business || {};
    if (s.name) { cfg.business.name = s.name; }
    if (s.tagline) { cfg.business.tagline = s.tagline; }
    if (s.phone) { cfg.business.phone = s.phone; }
    if (s.email) { cfg.business.email = s.email; }
    if (s.address) { cfg.business.address = s.address; }

    function setAnswer(id, answer) {
      if (!Array.isArray(cfg.rules)) { return; }
      for (var i = 0; i < cfg.rules.length; i++) {
        if (cfg.rules[i].id === id) { cfg.rules[i].answer = answer; return; }
      }
    }
    if (s.hours) {
      setAnswer('hours', '<strong>Orari aggiornati dal ristorante:</strong><br>' + hoursText(s.hours) +
        '<br><br>Gli orari possono variare nei giorni festivi: per conferme è sempre consigliabile contattare la sala.');
    }
    if (s.address) {
      setAnswer('location', '<strong>Indirizzo:</strong> ' + escapeText(s.address) +
        '<br>Può aprire la sezione <a href="#contatti">Contatti</a> per copiare l\'indirizzo e consultare la mappa.');
    }
    if (s.phone || s.email) {
      setAnswer('contacts', '<strong>Contatti della sala:</strong><br>' +
        (s.phone ? '• Telefono: ' + escapeText(s.phone) + '<br>' : '') +
        (s.email ? '• Email: ' + escapeText(s.email) + '<br>' : '') +
        'Può usare anche il <a href="#prenota">modulo di richiesta tavolo</a>.');
    }
    if (Array.isArray(content.dishes) && content.dishes.length) {
      var labels = (content.categories || []).map(function (c) { return escapeText(c.label); }).join(', ');
      setAnswer('menu', 'La carta aggiornata comprende: ' + (labels || 'le categorie del menu') +
        '. Può consultare la sezione <a href="#menu">Menu</a> per prezzi, descrizioni e allergeni, e <a href="#bar">Bar 3D</a> per gli aperitivi.');
    }
  }

  function apply(content, isFresh) {
    window.LUMIERE_CONTENT = content || {};
    syncChatbot(window.LUMIERE_CONTENT);
    try {
      document.dispatchEvent(new CustomEvent('lumiere:content', { detail: window.LUMIERE_CONTENT }));
    } catch (err) { }
    if (isFresh && typeof window.LUMIERE_REFRESH === 'function') {
      try { window.LUMIERE_REFRESH(window.LUMIERE_CONTENT); } catch (err) {
        if (window.console) { console.warn('[LUMIÈRE] content refresh failed', err); }
      }
    }
  }

  function fetchContent(timeoutMs) {
    if (!configured) { return Promise.resolve(null); }
    if (inFlight) { return inFlight; }
    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timeout = null;
    var options = {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' }
    };
    if (controller) { options.signal = controller.signal; }
    if (timeoutMs) {
      timeout = setTimeout(function () { if (controller) { controller.abort(); } }, timeoutMs);
    }

    function fetchFromUrl(url, cacheBust) {
      return fetch(url + (cacheBust ? '?t=' + Date.now() : ''), options)
        .then(function (response) {
          if (!response.ok) { throw new Error('HTTP ' + response.status); }
          return response.json();
        })
        .then(function (payload) {
          if (!payload) { return null; }
          var content = normalize(payload);
          if (!content) { throw new Error('Risposta del backend non valida'); }
          lastSource = url;
          return content;
        });
    }

    inFlight = (USE_API
      ? fetchFromUrl(API_URL, false).catch(function () { return fetchFromUrl(DATA_URL, true); })
      : fetchFromUrl(DATA_URL, true)
    ).finally(function () {
      if (timeout) { clearTimeout(timeout); }
      inFlight = null;
    });
    return inFlight;
  }

  function checkForUpdates(force) {
    if (!configured) { return Promise.resolve(); }
    if (document.hidden && !force) { return Promise.resolve(); }
    var now = Date.now();
    if (!force && now - lastChecked < 15000) { return Promise.resolve(); }
    lastChecked = now;
    return fetchContent(8000).then(function (content) {
      if (!content) { return; }
      if (content.version && content.version === lastVersion) { return; }
      lastVersion = content.version;
      writeCache(content);
      apply(content, true);
    }).catch(function (err) {
      if (window.console && CONFIG.debug) { console.warn('[LUMIÈRE] content sync failed', err); }
    });
  }

  function startPolling() {
    if (timer) { return; }
    timer = setInterval(function () { checkForUpdates(false); }, POLL_MS);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { checkForUpdates(false); }
    });
    window.addEventListener('online', function () { checkForUpdates(true); });
  }

  var cached = readCache();
  if (cached) { apply(cached, false); }

  var readiness = fetchContent(3500).then(function (content) {
    if (content) {
      lastVersion = content.version;
      writeCache(content);
      apply(content, false);
    }
    return window.LUMIERE_CONTENT || {};
  }).catch(function (err) {
    if (window.console) { console.warn('[LUMIÈRE] contenuti online non raggiungibili, uso la copia in cache o la demo', err); }
    return window.LUMIERE_CONTENT || {};
  });

  window.LUMIERE_CONTENT_READY = readiness.then(function (content) {
    startPolling();
    syncChatbot(window.LUMIERE_CONTENT);
    return content;
  });

  window.LUMIERE_CONTENT_STATE = {
    isConfigured: configured,
    refresh: function () { return checkForUpdates(true); }
  };
})();
