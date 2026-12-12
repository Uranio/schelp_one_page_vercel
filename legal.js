/* =================================================
   Schelp — pagine legali (privacy.html, terms.html)
   Testi e titolari da GET /public/legal (gestiti da admin), in italiano o inglese.
   Lingua: ?lang=it|en, poi la scelta salvata dal sito (schelp_lang_v1), poi il browser.
   ================================================= */
(function () {
  "use strict";
  var DOC = document.body.getAttribute("data-doc") === "terms" ? "terms" : "privacy";
  var API = /^(localhost|127\.0\.0\.1|::1|\[::1\])$/.test(location.hostname) ? "" : "https://api.apipodcast.org";
  var LANG_KEY = "schelp_lang_v1";

  function pickLang() {
    var q = (new URLSearchParams(location.search).get("lang") || "").toLowerCase();
    if (q === "it" || q === "en") return q;
    try { var s = localStorage.getItem(LANG_KEY); if (s === "it" || s === "en") return s; } catch (e) {}
    return (navigator.language || "it").toLowerCase().indexOf("it") === 0 ? "it" : "en";
  }
  var lang = pickLang();

  var T = {
    it: {
      privacy: "Informativa privacy", terms: "Termini e condizioni", updated: "Ultimo aggiornamento", who: "Chi siamo",
      cookies: "Cookie e archiviazione locale", back: "Torna a schelp.app", other: { privacy: "Termini e condizioni", terms: "Informativa privacy" },
      loading: "Caricamento…", and: " e ", address: "Indirizzo",
      whoPrivacy: function (n, e) { return "Schelp è un progetto indipendente gestito da " + n + ", persone fisiche (non c’è una società), che sono <strong>contitolari del trattamento</strong> dei tuoi dati. Per domande sulla privacy o per esercitare i tuoi diritti scrivi a " + e + "."; },
      whoTerms: function (n, e) { return "Schelp è fornito da " + n + ", persone fisiche (non c’è una società). Per qualsiasi domanda scrivi a " + e + "."; },
      whoPrivacyAnon: function (e) { return "Schelp è un progetto indipendente gestito da persone fisiche, non da una società: sono loro i <strong>titolari del trattamento</strong> dei tuoi dati. Per domande sulla privacy o per esercitare i tuoi diritti scrivi a " + e + "."; },
      whoTermsAnon: function (e) { return "Schelp è un progetto indipendente, gestito da persone fisiche (non c’è una società). Per qualsiasi domanda scrivi a " + e + "."; },
      outside: "Se vivi fuori dall’Unione europea, le leggi del tuo Paese (per esempio UK GDPR o CCPA) possono darti diritti uguali o ulteriori: li rispettiamo su richiesta.",
      fallback: "Il testo non si è caricato. Riprova tra poco o scrivi a ",
      months: ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
    },
    en: {
      privacy: "Privacy notice", terms: "Terms and conditions", updated: "Last updated", who: "Who we are",
      cookies: "Cookies and local storage", back: "Back to schelp.app", other: { privacy: "Terms and conditions", terms: "Privacy notice" },
      loading: "Loading…", and: " and ", address: "Address",
      whoPrivacy: function (n, e) { return "Schelp is an independent project run by " + n + ", two individuals (no company), who are <strong>joint controllers</strong> of your data. For privacy questions or to exercise your rights, write to " + e + "."; },
      whoTerms: function (n, e) { return "Schelp is provided by " + n + ", two individuals (no company). For any question write to " + e + "."; },
      whoPrivacyAnon: function (e) { return "Schelp is an independent project run by individuals, not a company: they are the <strong>controllers</strong> of your data. For privacy questions or to exercise your rights, write to " + e + "."; },
      whoTermsAnon: function (e) { return "Schelp is an independent project run by individuals (no company). For any question write to " + e + "."; },
      outside: "If you live outside the EU/EEA, local laws (UK GDPR, CCPA, etc.) may give you equivalent or further rights — we honor them on request.",
      fallback: "The text didn’t load. Try again shortly or write to ",
      months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    },
  }[lang];

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    if (!m) return null;
    var d = +m[3], mo = T.months[+m[2] - 1], y = m[1];
    return lang === "it" ? d + " " + mo + " " + y : mo + " " + d + ", " + y;
  }
  function mail(e) { return "<a href=\"mailto:" + esc(e) + "\">" + esc(e) + "</a>"; }

  // Testi fissi della pagina
  document.documentElement.lang = lang;
  document.title = T[DOC] + " · Schelp";
  $("lg-title").textContent = T[DOC];
  $("lg-who-title").textContent = T.who;
  $("lg-who").innerHTML = "<p>" + T.loading + "</p>";
  if ($("lg-cookies-title")) $("lg-cookies-title").textContent = T.cookies;
  $("lg-outside").textContent = T.outside;
  $("lg-back").textContent = T.back;
  var other = $("lg-other");
  other.textContent = T.other[DOC];
  other.href = (DOC === "privacy" ? "terms.html" : "privacy.html") + "?lang=" + lang;
  ["it", "en"].forEach(function (l) {
    var a = $("lg-lang-" + l);
    a.href = "?lang=" + l;
    a.setAttribute("aria-current", l === lang ? "true" : "false");
    a.addEventListener("click", function () { try { localStorage.setItem(LANG_KEY, l); } catch (e) {} });
  });

  fetch(API + "/public/legal", { headers: { Accept: "application/json" } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d) throw new Error("no data");
      var email = d.controller_email || "hello@schelp.app";
      var names = [d.controller_name_1, d.controller_name_2].filter(function (x) { return x && x.indexOf("[") !== 0; })
        .map(function (x) { return "<strong>" + esc(x) + "</strong>"; }).join(T.and);
      var who = "<p>" + (names
        ? (DOC === "privacy" ? T.whoPrivacy : T.whoTerms)(names, mail(email))
        : (DOC === "privacy" ? T.whoPrivacyAnon : T.whoTermsAnon)(mail(email))) + "</p>";
      var addr = (d.controller_address || "").trim();
      if (addr && addr.indexOf("[") !== 0) who += "<p class=\"addr\">" + T.address + ": " + esc(addr) + "</p>";
      $("lg-who").innerHTML = who;
      var upd = fmtDate(DOC === "privacy" ? d.privacy_updated_on : d.terms_updated_on) || (lang === "en" && DOC === "privacy" ? d.last_updated : null);
      $("lg-updated").textContent = upd ? T.updated + " · " + upd : "";
      var it = lang === "it";
      var body = DOC === "privacy" ? (it && d.privacy_body_it) || d.privacy_body : (it && d.terms_body_it) || d.terms_body;
      if (body) $("lg-body").innerHTML = body;
      if (DOC === "privacy" && $("lg-cookies")) {
        var ck = (it && d.cookie_body_it) || d.cookie_body;
        if (ck) $("lg-cookies").innerHTML = ck;
      }
      // I link interni del testo mantengono la lingua
      Array.prototype.forEach.call(document.querySelectorAll("#lg-body a[href='privacy.html'], #lg-body a[href='terms.html']"), function (a) {
        a.setAttribute("href", a.getAttribute("href") + "?lang=" + lang);
      });
    })
    .catch(function () {
      $("lg-who").innerHTML = "<p>" + T.fallback + mail("hello@schelp.app") + ".</p>";
    });
})();
