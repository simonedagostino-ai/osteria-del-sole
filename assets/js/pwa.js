/* =========================================================
   OSTERIA DEL SOLE — PWA runtime
   - registrazione del service worker
   - controllo periodico degli aggiornamenti (60 s + rientro in pagina)
   - attivazione sicura con avviso discreto e ricarica una sola volta
   - invito all'installazione non invasivo (dopo 20 s o 35% di scroll)
   ========================================================= */
(function () {
  'use strict';

  if (!('serviceWorker' in navigator)) { return; }

  var INSTALL_HIDE_KEY = 'osteria:install-hidden-until';
  var UPDATE_CHECK_MS = 60000;
  var registration = null;
  var reloading = false;
  var lastUpdateCheck = 0;

  var installBox = document.getElementById('pwa-install');
  var installAccept = document.getElementById('pwa-install-accept');
  var installDismiss = document.getElementById('pwa-install-dismiss');
  var updateBox = document.getElementById('pwa-update');
  var updateAccept = document.getElementById('pwa-update-accept');
  var updateDismiss = document.getElementById('pwa-update-dismiss');
  var deferredPrompt = null;
  var installTimer = null;

  function isStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  function hiddenUntil() {
    try { return Number(localStorage.getItem(INSTALL_HIDE_KEY)) || 0; } catch (err) { return 0; }
  }

  function hideInstall(days) {
    if (installBox) { installBox.hidden = true; }
    if (days) {
      try { localStorage.setItem(INSTALL_HIDE_KEY, String(Date.now() + days * 86400000)); } catch (err) { /* storage disabled */ }
    }
  }

  function canInviteInstall() {
    return !!deferredPrompt && !isStandalone() && Date.now() > hiddenUntil();
  }

  function showInstall() {
    if (!canInviteInstall() || !installBox) { return; }
    installBox.hidden = false;
    installBox.setAttribute('data-visible', 'true');
  }

  function scheduleInstallInvite() {
    if (!canInviteInstall()) { return; }
    if (installTimer) { clearTimeout(installTimer); }
    installTimer = setTimeout(showInstall, 20000);
    var shown = false;
    window.addEventListener('scroll', function () {
      if (shown) { return; }
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0 && window.pageYOffset / max > 0.35) {
        shown = true;
        showInstall();
      }
    }, { passive: true });
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    // L'invito compare solo dopo 20 s o dopo uno scroll significativo.
    scheduleInstallInvite();
  });

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    hideInstall(365);
  });

  if (installAccept) {
    installAccept.addEventListener('click', function () {
      if (!deferredPrompt) { hideInstall(3); return; }
      var prompt = deferredPrompt;
      deferredPrompt = null;
      hideInstall(30);
      prompt.prompt();
      if (prompt.userChoice && prompt.userChoice.then) {
        prompt.userChoice.then(function (choice) {
          if (choice && choice.outcome === 'accepted') { hideInstall(365); }
        }).catch(function () { /* ignore */ });
      }
    });
  }
  if (installDismiss) {
    installDismiss.addEventListener('click', function () { hideInstall(14); });
  }

  function showUpdate() {
    if (!updateBox) { return; }
    updateBox.hidden = false;
  }

  function hideUpdate() {
    if (updateBox) { updateBox.hidden = true; }
  }

  function activateUpdate() {
    if (!registration || !registration.waiting) {
      window.location.reload();
      return;
    }
    reloading = true;
    registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(function () {
      if (reloading) { window.location.reload(); }
    }, 2500);
  }

  if (updateAccept) { updateAccept.addEventListener('click', activateUpdate); }
  if (updateDismiss) { updateDismiss.addEventListener('click', hideUpdate); }

  navigator.serviceWorker.addEventListener('controllerchange', function () {
    if (reloading) { window.location.reload(); }
  });

  function watchWorker(worker) {
    if (!worker) { return; }
    worker.addEventListener('statechange', function () {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        showUpdate();
      }
    });
  }

  function checkForUpdate(force) {
    if (!registration) { return; }
    var now = Date.now();
    if (!force && now - lastUpdateCheck < 30000) { return; }
    lastUpdateCheck = now;
    registration.update().catch(function () { /* offline: riproverà */ });
  }

  function register() {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function (reg) {
      registration = reg;
      if (reg.waiting && navigator.serviceWorker.controller) { showUpdate(); }
      watchWorker(reg.installing);
      reg.addEventListener('updatefound', function () { watchWorker(reg.installing); });
      setInterval(function () { checkForUpdate(false); }, UPDATE_CHECK_MS);
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden) { checkForUpdate(false); }
      });
      window.addEventListener('online', function () { checkForUpdate(true); });
    }).catch(function (err) {
      if (window.console) { console.warn('[LUMIÈRE] service worker non registrato', err); }
    });
  }

  if (document.readyState === 'complete') { register(); }
  else { window.addEventListener('load', register, { once: true }); }
})();
