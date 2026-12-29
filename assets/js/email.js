/* =========================================================
   LUMIÈRE — email pronte nel browser

   I moduli pubblici (contatti e prenotazioni) non inviano nulla a un
   server: compongono un'email con un algoritmo locale, la mostrano in
   anteprima e la preparano per Gmail. L'invio lo fa sempre il cliente
   dalla propria casella, premendo «Invia».

   Nessuna AI, nessuna API, nessun database, nessun servizio di invio.
   ========================================================= */
(function (root) {
  'use strict';

  var DEFAULT_RECIPIENT = 'info@osteriadelsole.it';
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;

  var MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
    'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var WEEKDAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

  function clean(value, max) {
    var text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    var limit = max || 400;
    if (text.length > limit) { text = text.slice(0, limit).trim() + '…'; }
    return text;
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function parseISO(iso) {
    var parts = String(iso || '').split('-');
    if (parts.length !== 3) { return null; }
    var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(date.getTime())) { return null; }
    if (date.getFullYear() !== Number(parts[0]) || date.getMonth() !== Number(parts[1]) - 1 || date.getDate() !== Number(parts[2])) {
      return null;
    }
    return date;
  }

  function formatDateLong(iso) {
    var date = parseISO(iso);
    if (!date) { return String(iso || '').trim(); }
    return WEEKDAYS[date.getDay()] + ' ' + date.getDate() + ' ' + MONTHS[date.getMonth()] + ' ' + date.getFullYear();
  }

  function formatDateShort(iso) {
    var date = parseISO(iso);
    if (!date) { return String(iso || '').trim(); }
    return pad(date.getDate()) + '/' + pad(date.getMonth() + 1) + '/' + date.getFullYear();
  }

  /* Il destinatario viene dai contenuti del sito (pannello), con il recapito
     del ristorante come riserva: non è mai una scelta del visitatore. */
  function recipient(settings) {
    var value = clean((settings || {}).reservationEmail || (settings || {}).reservation_email || '', 160);
    return EMAIL_RE.test(value) ? value : DEFAULT_RECIPIENT;
  }

  /* ---------- prenotazione ---------- */
  function reservationEmail(data, settings) {
    var value = data || {};
    var booking = {
      name: clean(value.name, 80),
      date: clean(value.date, 10),
      time: clean(value.time, 5),
      phone: clean(value.phone, 40),
      email: clean(value.email, 160),
      people: String(value.people == null ? '' : value.people).trim(),
      adults: String(value.adults == null ? '' : value.adults).trim(),
      children: String(value.children == null ? '' : value.children).trim(),
      childrenAges: clean(value.childrenAges, 80),
      allergies: clean(value.allergies, 300),
      preferences: clean(value.preferences, 300),
      accessibility: clean(value.accessibility, 200),
      notes: clean(value.notes, 800)
    };

    var peopleLabel = booking.people === '1' ? 'una persona' : booking.people + ' persone';
    var lines = [];
    lines.push('Gentile staff,');
    lines.push('');
    lines.push('desideriamo richiedere una prenotazione per ' + peopleLabel + '.');
    lines.push('');
    lines.push('Dettagli:');
    if (booking.name) { lines.push('- Nome: ' + booking.name); }
    if (booking.date) { lines.push('- Data: ' + formatDateLong(booking.date)); }
    if (booking.time) { lines.push('- Orario: ' + booking.time); }
    if (booking.people) { lines.push('- Persone: ' + booking.people); }
    if (booking.adults) { lines.push('- Adulti: ' + booking.adults); }
    if (booking.children) {
      lines.push('- Bambini: ' + booking.children + (booking.childrenAges ? ' (età ' + booking.childrenAges + ')' : ''));
    }

    var food = [];
    if (booking.allergies) { food.push('- Allergie e intolleranze: ' + booking.allergies); }
    if (booking.preferences) { food.push('- Preferenze alimentari: ' + booking.preferences); }
    if (food.length) {
      lines.push('');
      lines.push('Esigenze alimentari:');
      food.forEach(function (row) { lines.push(row); });
      if (booking.allergies) {
        lines.push('');
        lines.push('Le allergie e le intolleranze indicate vanno verificate dalla sala e dalla cucina prima di proporre i piatti: nessun piatto è dichiarato sicuro in questa richiesta.');
      }
    }

    if (booking.accessibility) {
      lines.push('');
      lines.push('Accessibilità:');
      lines.push(booking.accessibility);
    }

    if (booking.notes) {
      lines.push('');
      lines.push('Richieste particolari e note:');
      lines.push(booking.notes);
    }

    if (booking.phone || booking.email) {
      lines.push('');
      lines.push('Recapiti del cliente:');
      if (booking.phone) { lines.push('- Telefono: ' + booking.phone); }
      if (booking.email) { lines.push('- Email: ' + booking.email); }
    }

    lines.push('');
    lines.push('Restiamo in attesa di una vostra conferma.');
    lines.push('');
    lines.push('Cordiali saluti,');
    lines.push(booking.name || '');

    var warnings = [];
    if (booking.allergies) {
      warnings.push('Allergie o intolleranze segnalate: l’email chiede la verifica al personale e non dichiara nessun piatto come sicuro.');
    }
    if (booking.children && !booking.childrenAges) {
      warnings.push('Suggerimento: indica l’età dei bambini, così la sala può preparare il tavolo.');
    }

    return {
      to: recipient(settings),
      subject: 'Richiesta di prenotazione – ' + (booking.name || 'cliente') + ' – ' + formatDateShort(booking.date),
      body: lines.join('\n').replace(/\n+$/, ''),
      booking: booking,
      hasAllergies: !!booking.allergies,
      warnings: warnings
    };
  }

  /* ---------- contatti ---------- */
  function contactEmail(data, settings) {
    var value = data || {};
    var contact = {
      name: clean(value.name, 80),
      email: clean(value.email, 160),
      subject: clean(value.subject, 120),
      message: String(value.message == null ? '' : value.message).replace(/\r\n/g, '\n').trim().slice(0, 1200)
    };

    var lines = [];
    lines.push('Gentile staff,');
    lines.push('');
    lines.push('scrivo dal sito dell\'Osteria del Sole per il seguente motivo: ' + (contact.subject || 'informazioni') + '.');
    lines.push('');
    lines.push('Messaggio:');
    lines.push(contact.message);
    lines.push('');
    lines.push('I miei recapiti:');
    if (contact.name) { lines.push('- Nome: ' + contact.name); }
    if (contact.email) { lines.push('- Email: ' + contact.email); }
    lines.push('');
    lines.push('Resto in attesa di una vostra risposta.');
    lines.push('');
    lines.push('Cordiali saluti,');
    lines.push(contact.name || '');

    return {
      to: recipient(settings),
      subject: 'Messaggio dal sito Osteria del Sole – ' + (contact.subject || 'informazioni'),
      body: lines.join('\n').replace(/\n+$/, ''),
      contact: contact,
      hasAllergies: false,
      warnings: []
    };
  }

  /* ---------- Gmail e appunti ---------- */
  function gmailLink(to, subject, body) {
    var url = 'https://mail.google.com/mail/?view=cm&fs=1&tf=1';
    if (to) { url += '&to=' + encodeURIComponent(to); }
    if (subject) { url += '&su=' + encodeURIComponent(subject); }
    if (body) { url += '&body=' + encodeURIComponent(body); }
    return url;
  }

  function mailtoLink(to, subject, body) {
    var url = 'mailto:' + encodeURIComponent(to || '');
    var query = [];
    if (subject) { query.push('subject=' + encodeURIComponent(subject)); }
    if (body) { query.push('body=' + encodeURIComponent(body)); }
    return url + (query.length ? '?' + query.join('&') : '');
  }

  function legacyCopy(value) {
    var area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-2000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, area.value.length);
    var copied = false;
    try { copied = document.execCommand('copy'); } catch (err) { copied = false; }
    area.remove();
    if (!copied) { throw new Error('Il browser non ha permesso la copia: seleziona il testo e usa Ctrl+C.'); }
    return true;
  }

  function copyText(text) {
    var value = String(text == null ? '' : text);
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(value).catch(function () { return legacyCopy(value); });
    }
    return new Promise(function (resolve, reject) {
      try { resolve(legacyCopy(value)); } catch (err) { reject(err); }
    });
  }

  root.LumiereMail = {
    DEFAULT_RECIPIENT: DEFAULT_RECIPIENT,
    recipient: recipient,
    reservationEmail: reservationEmail,
    contactEmail: contactEmail,
    gmailLink: gmailLink,
    mailtoLink: mailtoLink,
    copyText: copyText,
    formatDateLong: formatDateLong,
    formatDateShort: formatDateShort
  };
})(typeof window !== 'undefined' ? window : globalThis);
