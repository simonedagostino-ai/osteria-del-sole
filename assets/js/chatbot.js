/*
 * StaticChatbot — locale, vanilla JS, no dependencies / API / backend.
 * All widget UI is rendered in a Shadow DOM to isolate it from site CSS.
 */
(function () {
  'use strict';

  const DEFAULTS = {
    business: { name: 'Osteria del Sole', avatar: 'O' },
    appearance: { primaryColor: '#d4a856', botBubbleBg: '#f5f0e8', userBubbleBg: '#1a1a1a', textColor: '#0f172a', borderRadius: 16, position: 'bottom-right', soundEnabled: false },
    texts: { welcomeMessage: 'Ciao! Come posso aiutarti?', placeholderText: 'Scrivi qui la tua domanda...', fallbackMessage: 'Non ho trovato una risposta. Prova uno degli argomenti qui sotto.', onlineBadgeText: 'Assistente informativo' },
    quickTopics: [], rules: [], settings: { fuzzyTolerance: true, minScoreThreshold: 15, typingDelayMs: 380, persistSession: true }
  };

  const merge = (base, custom) => {
    const result = { ...base, ...(custom || {}) };
    for (const key of Object.keys(base)) {
      if (base[key] && typeof base[key] === 'object' && !Array.isArray(base[key])) {
        result[key] = { ...base[key], ...((custom && custom[key]) || {}) };
      }
    }
    return result;
  };

  const normalize = (value) => String(value || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, ' ')
    .replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();

  const stem = (word) => word.length <= 4 ? word : word
    .replace(/(issime|issimi|issima|issimo|azione|azioni|amento|amenti|ando|endo|ante|ente|tura|tore|trice|arono|erono|irono|eranno|iranno|eremmo|iremmo|assero|essero|issero|assimo|essimo|issimo|asse|esse|isse|aste|este|iste|anno|eremo|iremo|erete|irete|ereste|ireste|are|ere|ire|ato|uto|ito|ata|uta|ita|ati|uti|iti|ava|eva|iva|avo|evo|ivo|avi|evi|ivi|ano|ono|e|i|o|a)$/, '');

  function distance(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = next;
    }
    return prev[b.length];
  }

  function closeWord(a, b, fuzzy) {
    if (a === b) return true;
    const sa = stem(a), sb = stem(b);
    if (sa.length >= 3 && sa === sb) return true;
    if (!fuzzy || Math.min(a.length, b.length) <= 3 || Math.abs(a.length - b.length) > 2) return false;
    const aa = a.replace(/k/g, 'c'), bb = b.replace(/k/g, 'c');
    if (aa !== a || bb !== b) return closeWord(aa, bb, false);
    return distance(a, b) <= (Math.min(a.length, b.length) <= 6 ? 1 : 2);
  }

  function scoreRule(input, rule, fuzzy) {
    const normalized = normalize(input);
    const tokens = [...new Set(normalized.split(' ').filter((token) => token.length > 1))];
    let score = 0;
    for (const question of rule.questions || []) {
      const q = normalize(question);
      if (normalized === q) return 120;
      if (q.length > 5 && normalized.includes(q)) score += 60;
    }
    for (const keyword of rule.keywords || []) {
      const word = normalize(keyword);
      if (word.includes(' ')) { if (normalized.includes(word)) score += 35; continue; }
      if (tokens.some((token) => token === word)) score += 25;
      else if (fuzzy && tokens.some((token) => closeWord(token, word, true))) score += 18;
    }
    for (const synonym of rule.synonyms || []) {
      const word = normalize(synonym);
      if (word.includes(' ')) { if (normalized.includes(word)) score += 20; continue; }
      if (tokens.some((token) => token === word)) score += 15;
      else if (fuzzy && tokens.some((token) => closeWord(token, word, true))) score += 10;
    }
    return score;
  }

  function findRule(input, rules, settings) {
    let best = null, bestScore = 0;
    for (const rule of rules) {
      const score = scoreRule(input, rule, settings.fuzzyTolerance !== false);
      if (score > bestScore) { best = rule; bestScore = score; }
    }
    return bestScore >= (settings.minScoreThreshold || 15) ? best : null;
  }

  // Only allow basic formatting and safe telephone/http(s)/fragment links in configured responses.
  function appendSafeHtml(container, raw) {
    const template = document.createElement('template');
    template.innerHTML = String(raw || '');
    const allowedTags = new Set(['STRONG', 'EM', 'BR', 'B', 'I', 'A']);
    const walk = (node, parent) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === Node.TEXT_NODE) { parent.appendChild(document.createTextNode(child.textContent || '')); continue; }
        if (child.nodeType !== Node.ELEMENT_NODE || !allowedTags.has(child.tagName)) { walk(child, parent); continue; }
        const safe = document.createElement(child.tagName.toLowerCase());
        if (child.tagName === 'A') {
          const href = child.getAttribute('href') || '';
          if (/^(https?:|tel:|#)/i.test(href)) {
            safe.setAttribute('href', href);
            if (/^https?:/i.test(href)) { safe.setAttribute('target', '_blank'); safe.setAttribute('rel', 'noopener noreferrer'); }
          }
        }
        walk(child, safe);
        parent.appendChild(safe);
      }
    };
    walk(template.content, container);
  }

  class StaticChatbot {
    constructor() {
      this.config = merge(DEFAULTS, window.CHATBOT_CONFIG);
      this.isOpen = false;
      this.isTyping = false;
      this.storageKey = 'lumiere_static_chatbot_session_v1';
      this.messages = [];
      this.backdropRenderer = null;
      this.backdropScene = null;
      this.backdropCamera = null;
      this.backdropModel = null;
      this.backdropFrame = 0;
      this.backdropSize = { width: 0, height: 0 };
      this.backdropPromise = null;
      this.backdropFailed = false;
      this.backdropObserver = null;
      this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.host = document.createElement('div');
      this.host.id = 'static-chatbot-host';
      document.body.appendChild(this.host);
      this.shadow = this.host.attachShadow({ mode: 'open' });
      this.render();
      this.bind();
      this.restore();
      window.StaticChatbot = { open: () => this.open(), close: () => this.close(), toggle: () => this.toggle(), reset: () => this.reset() };
    }

    render() {
      const c = this.config;
      const css = document.createElement('style');
      css.textContent = `
        :host{all:initial;--primary:${c.appearance.primaryColor};--accent:${c.appearance.accentColor};--bot:${c.appearance.botBubbleBg};--user:${c.appearance.userBubbleBg};--text:${c.appearance.textColor};--radius:${c.appearance.borderRadius}px;z-index:2147483000;position:fixed;right:16px;bottom:16px;font-family:${c.appearance.fontFamily || 'system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'};color:var(--text);box-sizing:border-box}
        *{box-sizing:border-box}.toggle{width:60px;height:60px;border:1px solid var(--accent);border-radius:50%;background:var(--primary);color:#f4efe4;box-shadow:0 5px 22px #0006;display:grid;place-items:center;cursor:pointer;transition:transform .2s,box-shadow .2s}.toggle:hover{transform:translateY(-2px);box-shadow:0 9px 26px #0008}.toggle svg{width:27px;height:27px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.window{position:fixed;right:16px;bottom:88px;width:370px;max-width:calc(100vw - 24px);height:min(540px,calc(100dvh - 110px));background:#131319;border-radius:var(--radius);box-shadow:0 18px 54px #0009;border:1px solid #c8a24c55;display:flex;flex-direction:column;overflow:hidden;opacity:0;visibility:hidden;transform:translateY(12px);transition:.2s;pointer-events:none}.window.open{opacity:1;visibility:visible;transform:none;pointer-events:auto}.head{padding:13px 15px;background:linear-gradient(125deg,#17130c,#302719);color:#f4efe4;display:flex;align-items:center;gap:10px;border-bottom:1px solid #c8a24c66}.avatar{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 25%,#39301c,#17130c);border:1px solid var(--accent);color:#e7cf95;font-family:Georgia,"Times New Roman",serif;font-size:22px;font-weight:500;letter-spacing:0}.title{font-family:Georgia,"Times New Roman",serif;font-weight:500;font-size:16px;letter-spacing:.06em}.status{font-size:11px;opacity:.8;letter-spacing:.025em}.head-actions{margin-left:auto;display:flex;gap:4px}.icon{width:32px;height:32px;border:0;background:transparent;color:#fff;border-radius:8px;cursor:pointer;font-size:20px}.msgs{position:relative;isolation:isolate;flex:1;overflow:auto;padding:14px;background:#0d0d11;display:flex;flex-direction:column;gap:10px}.backdrop{position:absolute;inset:0;width:100%;height:100%;z-index:0;opacity:.18;pointer-events:none}.row{position:relative;z-index:1}.dashboard{display:flex;flex-wrap:wrap;gap:6px;padding:9px 10px;background:#17130c;border-top:1px solid #c8a24c44}.dashboard-title{width:100%;color:#c8b987;font-size:10px;letter-spacing:.08em;text-transform:uppercase}.dashboard button{flex:1 1 calc(33.33% - 6px);min-height:36px;border:1px solid #8f6b1f;border-radius:18px;background:#201b12;color:#f4efe4;padding:6px 8px;font:inherit;font-size:11px;line-height:1.2;cursor:pointer}.dashboard button:hover,.dashboard button:focus-visible{background:#c8a24c;color:#17130c;outline:none}.dashboard button:disabled{opacity:.55;cursor:wait}.row{max-width:88%;font-size:13.5px;line-height:1.5;animation:fade .18s}.bot{align-self:flex-start}.user{align-self:flex-end}.bubble{padding:10px 13px;border-radius:14px;background:var(--bot);color:#17130c;overflow-wrap:anywhere}.bot .bubble{border:1px solid #c8a24c30}.user .bubble{background:var(--user);color:#17130c}.bubble a{color:#765710;text-decoration:underline}.user .bubble a{color:#17130c}.time{display:block;color:#a69e8c;font-size:10px;margin-top:3px}.user .time{text-align:right}.quick{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.quick button{border:1px solid var(--accent);border-radius:20px;background:#17130c;color:#e7cf95;padding:6px 10px;font:inherit;font-size:12px;cursor:pointer;transition:background .2s,color .2s}.quick button:hover{background:var(--accent);color:#17130c}.typing{display:none;color:#c8b987;font-size:12px;padding:4px 12px}.typing.show{display:block}.input{display:flex;gap:8px;padding:10px;border-top:1px solid #c8a24c44;background:#131319}.input input{min-width:0;flex:1;border:1px solid #8f6b1f;border-radius:22px;padding:9px 13px;background:#0d0d11;color:#f4efe4;font:inherit;font-size:13px;outline:none}.input input::placeholder{color:#b1a992}.input input:focus{border-color:var(--accent);box-shadow:0 0 0 2px #c8a24c33}.send{width:40px;height:40px;border:1px solid var(--accent);border-radius:50%;background:var(--accent);color:#17130c;cursor:pointer;font-size:18px}.send:hover{background:#e7cf95}.note{text-align:center;color:#b1a992;font-size:10px;padding:6px 8px;background:#131319;letter-spacing:.02em}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}@keyframes fade{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}@media(max-width:480px){:host{right:12px;bottom:12px}.toggle{width:54px;height:54px}.window{right:0;bottom:64px;width:calc(100vw - 24px);height:min(600px,calc(100dvh - 90px))}}
        @media(prefers-reduced-motion:reduce){.window{transition:none}.row{animation:none}}
      `;
      this.shadow.append(css);
      const shell = document.createElement('div');
      shell.innerHTML = `<section class="window" role="dialog" aria-label="Assistente informativo ${this.escape(c.business.name)}" aria-modal="false"><header class="head"><div class="avatar" aria-hidden="true"></div><div><div class="title"></div><div class="status"></div></div><div class="head-actions"><button class="icon reset" type="button" aria-label="Cancella la cronologia della conversazione" title="Cancella cronologia">↻</button><button class="icon close" type="button" aria-label="Chiudi l’assistente" title="Chiudi">×</button></div></header><div class="msgs" role="log" aria-live="polite"><canvas class="backdrop" aria-hidden="true"></canvas></div><div class="typing" aria-hidden="true">Sto preparando una risposta…</div><nav class="dashboard" aria-label="Domande rapide"><span class="dashboard-title">Domande frequenti</span></nav><form class="input"><label class="sr-only" for="chat-input">Scriva un messaggio</label><input id="chat-input" type="text" autocomplete="off" placeholder="${this.escape(c.texts.placeholderText)}"><button class="send" type="submit" aria-label="Invia il messaggio">➤</button></form><div class="note">Assistente informativo</div></section><button class="toggle" type="button" aria-label="Apri l’assistente informativo" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></button>`;
      this.shadow.append(shell);
      this.window = this.shadow.querySelector('.window');
      this.toggleButton = this.shadow.querySelector('.toggle');
      this.messagesEl = this.shadow.querySelector('.msgs');
      this.backdropCanvas = this.shadow.querySelector('.backdrop');
      this.dashboard = this.shadow.querySelector('.dashboard');
      this.typingEl = this.shadow.querySelector('.typing');
      this.renderDashboard();
      this.input = this.shadow.querySelector('input');
      this.shell = shell;
      this.shadow.querySelector('.avatar').textContent = c.business.avatar || '💬';
      this.shadow.querySelector('.title').textContent = c.business.name;
      this.shadow.querySelector('.status').textContent = c.texts.onlineBadgeText || 'Online';
    }

    renderDashboard() {
      for (const topic of this.config.quickTopics) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.rule = topic.ruleId;
        button.textContent = topic.label;
        button.setAttribute('aria-label', `Chiedi: ${topic.label}`);
        this.dashboard.append(button);
      }
    }

    initBackdrop() {
      if (this.backdropFailed || this.backdropRenderer || this.backdropPromise) return this.backdropPromise;
      this.backdropPromise = import(/* webpackIgnore: true */ 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js')
        .then((THREE) => {
          if (!this.backdropCanvas || !this.backdropCanvas.isConnected) return;
          try {
            this.backdropRenderer = new THREE.WebGLRenderer({
              canvas: this.backdropCanvas,
              alpha: true,
              antialias: false,
              powerPreference: 'low-power'
            });
            this.backdropRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
            this.backdropScene = new THREE.Scene();
            this.backdropCamera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
            this.backdropCamera.position.set(0, 0.35, 5.8);

            const scene = this.backdropScene;
            const group = new THREE.Group();
            scene.add(group);
            scene.add(new THREE.AmbientLight(0xffe6b3, 1.2));
            const key = new THREE.DirectionalLight(0xffd98a, 2.2);
            key.position.set(-3, 4, 5);
            scene.add(key);
            const fill = new THREE.DirectionalLight(0x89cff0, 0.7);
            fill.position.set(3, -2, 3);
            scene.add(fill);

            const glassMaterial = new THREE.MeshPhysicalMaterial({
              color: 0xe7cf95, metalness: 0.08, roughness: 0.16,
              transmission: 0.72, transparent: true, opacity: 0.34,
              thickness: 0.4, ior: 1.2, side: THREE.DoubleSide
            });
            const goldMaterial = new THREE.MeshStandardMaterial({ color: 0xc8a24c, metalness: 0.75, roughness: 0.28 });
            const liquidMaterial = new THREE.MeshPhysicalMaterial({
              color: 0x9c4514, emissive: 0x5c2208, emissiveIntensity: 0.3,
              roughness: 0.24, metalness: 0.04, transparent: true, opacity: 0.82
            });

            // Coupe silhouette and amber liquid echo the page's Lumière Signature model.
            const bowlBase = 0.82;
            const bowlHeight = 1.05;
            const profile = [
              new THREE.Vector2(0.035, 0), new THREE.Vector2(0.22, 0.08),
              new THREE.Vector2(0.48, 0.22), new THREE.Vector2(0.78, 0.42),
              new THREE.Vector2(1.08, 0.68), new THREE.Vector2(1.3, 0.9),
              new THREE.Vector2(1.38, 1.02), new THREE.Vector2(1.38, 1.05)
            ];
            const bowl = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), glassMaterial);
            bowl.position.y = bowlBase;
            group.add(bowl);
            const rim = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.025, 8, 40), goldMaterial);
            rim.rotation.x = Math.PI / 2;
            rim.position.y = bowlBase + bowlHeight;
            group.add(rim);
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.78, 12), glassMaterial);
            stem.position.y = 0.43;
            group.add(stem);
            const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.09, 28), glassMaterial);
            foot.position.y = 0.045;
            group.add(foot);
            const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.018, 6, 32), goldMaterial);
            footRing.rotation.x = Math.PI / 2;
            footRing.position.y = 0.09;
            group.add(footRing);

            const liquidProfile = [
              new THREE.Vector2(0.03, 0.08), new THREE.Vector2(0.48, 0.08),
              new THREE.Vector2(0.74, 0.25), new THREE.Vector2(0.94, 0.43),
              new THREE.Vector2(1.05, 0.51)
            ];
            const liquid = new THREE.Mesh(new THREE.LatheGeometry(liquidProfile, 32), liquidMaterial);
            liquid.position.y = bowlBase;
            group.add(liquid);
            const surface = new THREE.Mesh(new THREE.CircleGeometry(1.045, 32), liquidMaterial);
            surface.rotation.x = -Math.PI / 2;
            surface.position.y = bowlBase + 0.51;
            group.add(surface);

            const orange = new THREE.Mesh(
              new THREE.CylinderGeometry(0.29, 0.29, 0.055, 24),
              new THREE.MeshStandardMaterial({ color: 0xd9791f, roughness: 0.5 })
            );
            orange.position.set(0.78, bowlBase + bowlHeight + 0.16, 0.03);
            orange.rotation.z = -0.35;
            group.add(orange);
            const peel = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.035, 6, 24), new THREE.MeshStandardMaterial({ color: 0x8a3a0e, roughness: 0.46 }));
            peel.position.copy(orange.position);
            peel.rotation.copy(orange.rotation);
            group.add(peel);

            group.scale.setScalar(0.74);
            group.position.set(0.58, -0.45, 0);
            this.backdropModel = group;
            this.backdropObserver = new ResizeObserver(() => this.resizeBackdrop());
            this.backdropObserver.observe(this.messagesEl);
            this.resizeBackdrop();
            this.drawBackdrop();
            this.resumeBackdrop();
          } catch (error) {
            this.disableBackdrop();
          }
        })
        .catch(() => this.disableBackdrop());
      return this.backdropPromise;
    }

    resizeBackdrop() {
      if (!this.backdropRenderer || !this.backdropCamera) return;
      const width = this.messagesEl.clientWidth;
      const height = this.messagesEl.clientHeight;
      if (!width || !height || (width === this.backdropSize.width && height === this.backdropSize.height)) return;
      this.backdropSize = { width, height };
      this.backdropRenderer.setSize(width, height, false);
      this.backdropCamera.aspect = width / height;
      this.backdropCamera.updateProjectionMatrix();
    }

    drawBackdrop() {
      if (this.backdropRenderer && this.backdropScene && this.backdropCamera) {
        this.resizeBackdrop();
        this.backdropRenderer.render(this.backdropScene, this.backdropCamera);
      }
    }

    resumeBackdrop() {
      if (!this.isOpen || document.hidden || this.motionQuery.matches || !this.backdropRenderer || this.backdropFrame) return;
      const animate = () => {
        if (!this.isOpen || document.hidden || this.motionQuery.matches) { this.backdropFrame = 0; return; }
        this.backdropModel.rotation.y += 0.0025;
        this.drawBackdrop();
        this.backdropFrame = window.requestAnimationFrame(animate);
      };
      this.backdropFrame = window.requestAnimationFrame(animate);
    }

    pauseBackdrop() {
      if (this.backdropFrame) window.cancelAnimationFrame(this.backdropFrame);
      this.backdropFrame = 0;
    }

    disableBackdrop() {
      this.backdropFailed = true;
      if (this.backdropRenderer) this.backdropRenderer.dispose();
      this.backdropRenderer = null;
      if (this.backdropCanvas) this.backdropCanvas.style.display = 'none';
    }

    escape(text) { return String(text || '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
    bind() {
      this.toggleButton.addEventListener('click', () => this.toggle());
      this.shadow.querySelector('.close').addEventListener('click', () => this.close());
      this.shadow.querySelector('.reset').addEventListener('click', () => this.reset());
      this.shell.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); this.submit(); });
      const askTopic = (button) => {
        if (!button || this.isTyping) return;
        const rule = this.config.rules.find((item) => item.id === button.dataset.rule);
        if (rule) {
          this.addMessage('user', button.textContent);
          this.reply(rule.answer);
        }
      };
      this.messagesEl.addEventListener('click', (e) => askTopic(e.target.closest('button[data-rule]')));
      this.dashboard.addEventListener('click', (e) => askTopic(e.target.closest('button[data-rule]')));
      this.shadow.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen) this.close(); });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.pauseBackdrop();
        else if (this.isOpen) this.resumeBackdrop();
      });
      this.motionQuery.addEventListener('change', () => {
        if (this.motionQuery.matches) this.pauseBackdrop();
        else if (this.isOpen) this.resumeBackdrop();
      });
    }
    toggle() { this.isOpen ? this.close() : this.open(); }
    open() {
      this.isOpen = true;
      this.window.classList.add('open');
      this.toggleButton.setAttribute('aria-expanded', 'true');
      this.toggleButton.setAttribute('aria-label', 'Chiudi l’assistente informativo');
      this.input.focus();
      this.toBottom();
      this.initBackdrop().then(() => {
        if (this.backdropRenderer) {
          this.drawBackdrop();
          this.resumeBackdrop();
        }
      });
    }
    close() {
      this.isOpen = false;
      this.pauseBackdrop();
      this.window.classList.remove('open');
      this.toggleButton.setAttribute('aria-expanded', 'false');
      this.toggleButton.setAttribute('aria-label', 'Apri l’assistente informativo');
      this.toggleButton.focus();
    }
    time() { return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }
    addMessage(sender, text, topics, save = true) {
      const row = document.createElement('div'); row.className = `row ${sender}`;
      const bubble = document.createElement('div'); bubble.className = 'bubble'; appendSafeHtml(bubble, text); row.append(bubble);
      const time = document.createElement('span'); time.className = 'time'; time.textContent = this.time(); row.append(time); this.messagesEl.append(row); this.toBottom();
      if (save && this.config.settings.persistSession) { this.messages.push({ sender, text, topics: topics || null }); this.save(); }
    }
    toBottom() { this.messagesEl.scrollTop = this.messagesEl.scrollHeight; }
    save() { try { sessionStorage.setItem(this.storageKey, JSON.stringify(this.messages.slice(-80))); } catch (_) { /* storage can be disabled */ } }
    restore() {
      if (this.config.settings.persistSession) {
        try { const saved = JSON.parse(sessionStorage.getItem(this.storageKey) || '[]'); if (Array.isArray(saved) && saved.length) { this.messages = saved.slice(-80); for (const m of this.messages) this.addMessage(m.sender, m.text, m.topics, false); return; } } catch (_) { /* invalid/unavailable session */ }
      }
      this.addMessage('bot', this.config.texts.welcomeMessage);
    }
    reset() { this.messages = []; this.messagesEl.replaceChildren(); try { sessionStorage.removeItem(this.storageKey); } catch (_) { /* storage can be disabled */ } this.addMessage('bot', this.config.texts.welcomeMessage, this.config.quickTopics); }
    submit() { const text = this.input.value.trim(); if (!text || this.isTyping) return; this.input.value = ''; this.addMessage('user', text); const rule = findRule(text, this.config.rules, this.config.settings); this.reply(rule ? rule.answer : this.config.texts.fallbackMessage); }
    reply(text, topics) {
      this.isTyping = true;
      this.typingEl.classList.add('show');
      this.input.disabled = true;
      this.dashboard.querySelectorAll('button').forEach((button) => { button.disabled = true; });
      this.toBottom();
      const delay = Math.max(0, Number(this.config.settings.typingDelayMs) || 0);
      window.setTimeout(() => {
        this.typingEl.classList.remove('show');
        this.input.disabled = false;
        this.dashboard.querySelectorAll('button').forEach((button) => { button.disabled = false; });
        this.isTyping = false;
        this.addMessage('bot', text, topics);
        if (this.isOpen) this.input.focus();
      }, delay);
    }
  }

  function boot() { if (!document.getElementById('static-chatbot-host')) new StaticChatbot(); }
  // I contenuti gestiti dal pannello vengono applicati prima della costruzione
  // del widget, così orari, contatti e menu restano allineati al backend.
  function start() {
    var ready = window.LUMIERE_CONTENT_READY;
    if (ready && typeof ready.then === 'function') { ready.then(boot, boot); } else { boot(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
