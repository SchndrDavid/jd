/* ==========================================================================
   Elektroinstalace JD – poptávkový formulář
   Odesílá data na Google Apps Script (viz /apps-script/Code.gs a README).
   ========================================================================== */

// TODO: vložit URL nasazeného Apps Scriptu (Deploy → Web app → URL končící /exec).
// Stejnou URL vložte i do atributu action formuláře v index.html (pro odeslání bez JS).
var FORM_ENDPOINT = 'https://script.google.com/macros/s/TODO_DEPLOYMENT_ID/exec';

// TODO: telefon pro chybové hlášky
var FALLBACK_PHONE = '+420 XXX XXX XXX';
var FALLBACK_PHONE_HREF = 'tel:+420XXXXXXXXX';

// Odeslání dříve než za tolik ms od načtení = pravděpodobně robot
var MIN_FILL_TIME_MS = 3000;

(function () {
  'use strict';

  var form = document.getElementById('poptavka-form');
  if (!form) return;

  var status = document.getElementById('form-status');
  var submitBtn = form.querySelector('button[type="submit"]');
  var submitLabel = submitBtn.textContent;
  var startedAt = Date.now();
  form.elements.ts.value = String(startedAt);

  /* ---------- Validace s českými hláškami ---------- */
  var messages = {
    jmeno: { valueMissing: 'Vyplňte prosím jméno, ať vím, jak vás oslovit.' },
    telefon: {
      valueMissing: 'Vyplňte prosím telefon, ať se vám můžu ozvat.',
      patternMismatch: 'Telefon zadejte prosím celý, např. 777 123 456.'
    },
    email: { typeMismatch: 'E-mail nevypadá správně. Zkontrolujte prosím zavináč a doménu.' },
    souhlas: { valueMissing: 'Bez souhlasu vám bohužel nemůžu odpovědět. Zaškrtněte ho prosím.' }
  };

  function errorEl(field) {
    var id = field.getAttribute('aria-describedby');
    return id ? document.getElementById(id) : null;
  }

  function validateField(field) {
    var name = field.name;
    var msg = '';
    field.setCustomValidity('');

    // E-mail je povinný, pokud zákazník chce odpověď e-mailem
    if (name === 'email' && !field.value.trim() && form.elements.preferuje.value === 'E-mail') {
      msg = 'Chcete odpověď e-mailem, vyplňte ho prosím.';
      field.setCustomValidity(msg);
    } else if (name === 'telefon' && field.value.trim() && field.value.replace(/\D/g, '').length < 9) {
      // Pattern hlídá povolené znaky, tady navíc počet číslic
      msg = messages.telefon.patternMismatch;
      field.setCustomValidity(msg);
    } else if (!field.validity.valid) {
      var map = messages[name] || {};
      for (var key in map) {
        if (field.validity[key]) { msg = map[key]; break; }
      }
      if (!msg) msg = field.validationMessage;
    }

    var err = errorEl(field);
    if (err) err.textContent = msg;
    if (msg) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return !msg;
  }

  var validated = ['jmeno', 'telefon', 'email', 'souhlas'].map(function (n) { return form.elements[n]; });

  validated.forEach(function (field) {
    // Po opuštění pole zkontrolovat, při psaní chybu průběžně schovat
    field.addEventListener('blur', function () { if (field.value || field.type === 'checkbox') validateField(field); });
    field.addEventListener('input', function () {
      if (field.getAttribute('aria-invalid') === 'true') validateField(field);
    });
    field.addEventListener('change', function () {
      if (field.type === 'checkbox') validateField(field);
    });
  });
  // Změna preferovaného kontaktu mění povinnost e-mailu
  Array.prototype.forEach.call(form.elements.preferuje, function (r) {
    r.addEventListener('change', function () {
      if (form.elements.email.getAttribute('aria-invalid') === 'true') validateField(form.elements.email);
    });
  });

  function showError(html) {
    status.className = 'form-status form-status--error';
    status.innerHTML = html;
  }

  function setSending(sending) {
    submitBtn.disabled = sending;
    submitBtn.textContent = sending ? 'Odesílám…' : submitLabel;
    form.setAttribute('aria-busy', String(sending));
  }

  var phoneHtml = '<a href="' + FALLBACK_PHONE_HREF + '">' + FALLBACK_PHONE + '</a>';

  /* ---------- Odeslání ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.textContent = '';
    status.className = 'form-status';

    var firstInvalid = null;
    validated.forEach(function (field) {
      if (!validateField(field) && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    // Honeypot vyplněný = robot. Tváříme se, že je vše v pořádku.
    if (form.elements.web.value) {
      window.location.href = '/dekuji.html';
      return;
    }

    if (Date.now() - startedAt < MIN_FILL_TIME_MS) {
      showError('Formulář byl odeslán nezvykle rychle. Zkuste to prosím za pár sekund znovu.');
      return;
    }

    if (FORM_ENDPOINT.indexOf('TODO') !== -1) {
      showError('Formulář zatím není napojený (chybí URL Apps Scriptu). Zavolejte prosím na ' + phoneHtml + '.');
      return;
    }

    var data = new URLSearchParams(new FormData(form));
    data.set('ajax', '1');
    data.set('stranka', window.location.href);

    setSending(true);

    // URLSearchParams = "simple request" bez CORS preflightu, Apps Script to zvládne
    fetch(FORM_ENDPOINT, { method: 'POST', body: data })
      .then(function (res) { return res.json(); })
      .then(function (json) {
        if (json && json.ok) {
          window.location.href = '/dekuji.html';
        } else {
          throw new Error((json && json.error) || 'Neznámá chyba');
        }
      })
      .catch(function () {
        setSending(false);
        showError('Poptávku se nepodařilo odeslat. Zkuste to prosím znovu, nebo rovnou zavolejte na ' + phoneHtml + '.');
      });
  });
})();
