/*  EDOS – Banner e preferenze cookie
 *  Vanilla JS, nessuna dipendenza. Stili inclusi qui sotto (classi ecb-*).
 *  Regole: Garante privacy, «Linee guida cookie e altri strumenti di tracciamento» del 10/06/2021,
 *  e analisi del sito di Labor Project del 30/11/2026.
 *    - la pagina resta consultabile con il banner aperto (niente oscuramento)
 *    - X in alto a destra = solo cookie tecnici
 *    - i tre comandi hanno stessa forma, misura e colore
 *    - «Personalizza» mostra l'elenco dei cookie di ogni categoria
 *    - la scelta si registra e il banner non si ripropone per 12 mesi,
 *      salvo cambio delle condizioni (CONSENT_VERSION)
 *
 *  Categorie: necessary (sempre attivi), analytics (Google Analytics 4).
 *  Sul sito non ci sono cookie di marketing: la categoria resta nell'API sempre a false.
 *
 *  API:
 *    window.edosCookies.get()          → {necessary:true, analytics:bool, marketing:false}
 *    window.edosCookies.showPrefs()    → apre il pannello delle preferenze
 *    window.edosCookies.on(cat, fn)    → richiama fn quando la categoria è accettata
 *  Evento 'cookie-consent-update' su document a ogni cambio di scelta.
 */
(function(){
  'use strict';

  var COOKIE_NAME = 'edos_cookie_consent';
  var COOKIE_DAYS = 365;
  var CONSENT_VERSION = 2; // da aumentare quando cambiano finalità o terze parti: il banner si ripropone
  var CATEGORIES = ['necessary','analytics','marketing'];
  var GA_ID = 'G-EBVD6CYMX8';

  /* ---------- elenco dei cookie, mostrato in «Personalizza» ---------- */
  var COOKIE_LIST = {
    necessary: [
      {name:'edos_cookie_consent', who:'Edos', why:'Memorizza le scelte fatte su questo banner', life:'12 mesi'}
    ],
    analytics: [
      {name:'_ga', who:'Google (Google Analytics 4)', why:'Distingue i visitatori per statistiche aggregate sull’uso del sito', life:'2 anni'},
      {name:'_ga_EBVD6CYMX8', who:'Google (Google Analytics 4)', why:'Mantiene lo stato della sessione per le statistiche', life:'2 anni'}
    ]
  };

  /* ---------- cookie helpers ---------- */
  function setCookie(name, val, days){
    var d = new Date();
    d.setTime(d.getTime() + days * 864e5);
    document.cookie = name + '=' + encodeURIComponent(val) +
      ';expires=' + d.toUTCString() + ';path=/;SameSite=Lax' + (location.protocol === 'https:' ? ';Secure' : '');
  }
  function getCookie(name){
    var m = document.cookie.match('(^|;)\\s*' + name + '=([^;]*)');
    return m ? decodeURIComponent(m[2]) : null;
  }
  function getPrefs(){
    var raw = getCookie(COOKIE_NAME);
    if(!raw) return null;
    try {
      var p = JSON.parse(raw);
      if(!p || p.v !== CONSENT_VERSION) return null; // condizioni cambiate: si richiede di nuovo
      return p;
    } catch(e){ return null; }
  }
  function savePrefs(prefs){
    var p = {v: CONSENT_VERSION, necessary: true, analytics: !!prefs.analytics, marketing: false, date: new Date().toISOString()};
    setCookie(COOKIE_NAME, JSON.stringify(p), COOKIE_DAYS);
    applyAnalytics(p);
    document.dispatchEvent(new CustomEvent('cookie-consent-update', {detail: p}));
    fireCallbacks(p);
  }

  /* ---------- Google Analytics: parte solo con il consenso alle statistiche ---------- */
  function clearGaCookies(){
    var host = location.hostname, root = host.replace(/^www\./,'');
    document.cookie.split(';').forEach(function(c){
      var n = c.split('=')[0].trim();
      if(/^_ga/.test(n)){
        ['', ';domain=' + host, ';domain=.' + root].forEach(function(d){
          document.cookie = n + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/' + d;
        });
      }
    });
  }
  function applyAnalytics(prefs){
    if(prefs && prefs.analytics){
      window['ga-disable-' + GA_ID] = false;
      if(window.edosLoadAnalytics) window.edosLoadAnalytics();
    } else {
      window['ga-disable-' + GA_ID] = true;
      if(window.gtag) window.gtag('consent', 'update', {analytics_storage: 'denied'});
      clearGaCookies();
    }
  }

  /* ---------- misura dei contatti: click su email e telefono ----------
   * Senza consenso gtag resta in coda nel dataLayer e non manda nulla. */
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href]');
    if(!a || !window.gtag) return;
    var href = a.getAttribute('href'), tipo = null;
    if(/^mailto:/i.test(href)) tipo = 'email_click';
    else if(/^tel:/i.test(href)) tipo = 'phone_click';
    if(tipo) window.gtag('event', tipo, {page_path: location.pathname, link_text: (a.textContent || '').trim().slice(0, 80)});
  }, true);

  /* ---------- callbacks ---------- */
  var listeners = {};
  function onCat(cat, fn){
    if(!listeners[cat]) listeners[cat] = [];
    listeners[cat].push(fn);
    var p = getPrefs();
    if(p && p[cat]) fn();
  }
  function fireCallbacks(prefs){
    CATEGORIES.forEach(function(c){
      if(prefs[c] && listeners[c]){
        listeners[c].forEach(function(fn){ fn(); });
        listeners[c] = [];
      }
    });
  }

  /* ---------- stili ---------- */
  var CSS = ''
    + '.ecb{position:fixed;left:0;right:0;bottom:0;z-index:9999;padding:0 16px 16px;pointer-events:none;transform:translateY(110%);transition:transform .4s cubic-bezier(.16,1,.3,1);font-family:Inter,system-ui,-apple-system,sans-serif}'
    + '.ecb.is-open{transform:none}'
    + '.ecb-box{pointer-events:auto;position:relative;max-width:980px;margin:0 auto;background:#0D1B3E;color:#fff;border:1px solid rgba(255,255,255,.12);border-radius:16px;box-shadow:0 12px 40px rgba(6,14,34,.35);padding:22px 56px 22px 24px}'
    + '.ecb-title{font-size:.95rem;font-weight:700;margin:0 0 8px;color:#fff}'
    + '.ecb-text{font-size:.8125rem;line-height:1.6;color:rgba(255,255,255,.82);margin:0 0 8px}'
    + '.ecb-text a{color:#fff;text-decoration:underline;text-underline-offset:2px}'
    + '.ecb-actions{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:16px}'
    + '.ecb-btn{appearance:none;border:1.5px solid #fff;background:#fff;color:#0D1B3E;border-radius:10px;padding:11px 14px;font:600 .8125rem/1.2 Inter,system-ui,sans-serif;cursor:pointer;text-align:center;transition:background .2s,color .2s,border-color .2s}'
    + '.ecb-btn:hover{background:#3B6FE8;border-color:#3B6FE8;color:#fff}'
    + '.ecb-btn:focus-visible,.ecb-x:focus-visible,.ecp-x:focus-visible,.ecp-more:focus-visible{outline:2px solid #6B9BF7;outline-offset:2px}'
    + '.ecb-x,.ecp-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border:none;border-radius:8px;background:transparent;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center}'
    + '.ecb-x:hover,.ecp-x:hover{background:rgba(255,255,255,.1)}'
    + '.ecb-x svg,.ecp-x svg{width:20px;height:20px}'
    + '.ecp{position:fixed;inset:0;z-index:10000;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(6,14,34,.45);font-family:Inter,system-ui,-apple-system,sans-serif}'
    + '.ecp.is-open{display:flex}'
    + '.ecp-box{position:relative;width:100%;max-width:640px;max-height:calc(100vh - 32px);display:flex;flex-direction:column;background:#0D1B3E;color:#fff;border:1px solid rgba(255,255,255,.12);border-radius:16px;box-shadow:0 20px 56px rgba(6,14,34,.45)}'
    + '.ecp-head{padding:20px 60px 14px 24px;border-bottom:1px solid rgba(255,255,255,.1)}'
    + '.ecp-head h2{font-size:1.05rem;font-weight:700;margin:0 0 6px;color:#fff;letter-spacing:0}'
    + '.ecp-head p{font-size:.8125rem;line-height:1.55;color:rgba(255,255,255,.75);margin:0}'
    + '.ecp-body{overflow-y:auto;padding:8px 24px}'
    + '.ecp-cat{padding:16px 0;border-bottom:1px solid rgba(255,255,255,.08)}'
    + '.ecp-cat:last-child{border-bottom:none}'
    + '.ecp-row{display:flex;align-items:center;justify-content:space-between;gap:16px}'
    + '.ecp-name{font-size:.9rem;font-weight:600;color:#fff}'
    + '.ecp-badge{font-size:.7rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#9DBBFA}'
    + '.ecp-desc{font-size:.8125rem;line-height:1.55;color:rgba(255,255,255,.75);margin:8px 0 0}'
    + '.ecp-more{margin-top:10px;background:none;border:none;padding:0;color:#9DBBFA;font:600 .8rem/1.4 Inter,system-ui,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:2px}'
    + '.ecp-list{display:none;margin:10px 0 0;width:100%;border-collapse:collapse;font-size:.75rem;color:rgba(255,255,255,.8)}'
    + '.ecp-list.is-open{display:table}'
    + '.ecp-list th,.ecp-list td{text-align:left;vertical-align:top;padding:6px 8px 6px 0;border-top:1px solid rgba(255,255,255,.08)}'
    + '.ecp-list th{font-weight:600;color:#fff}'
    + '.ecp-list code{font-size:.75rem;color:#fff;word-break:break-all}'
    + '.ecp-sw{position:relative;display:inline-block;width:44px;height:24px;flex-shrink:0}'
    + '.ecp-sw input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}'
    + '.ecp-sw span{position:absolute;inset:0;border-radius:24px;background:rgba(255,255,255,.2);transition:background .2s;pointer-events:none}'
    + '.ecp-sw span::before{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .2s}'
    + '.ecp-sw input:checked+span{background:#3B6FE8}'
    + '.ecp-sw input:checked+span::before{transform:translateX(20px)}'
    + '.ecp-sw input:focus-visible+span{outline:2px solid #6B9BF7;outline-offset:2px}'
    + '.ecp-foot{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:16px 24px;border-top:1px solid rgba(255,255,255,.1)}'
    + '.ecb-fab{position:fixed;left:20px;bottom:20px;z-index:95;display:inline-flex;align-items:center;gap:8px;padding:9px 15px 9px 11px;border-radius:100px;background:#fff;color:#0D1B3E;border:1px solid rgba(13,27,62,.16);box-shadow:0 6px 20px rgba(6,14,34,.16);font:600 .78rem/1 Inter,system-ui,sans-serif;cursor:pointer}'
    + '.ecb-fab svg{width:18px;height:18px;color:#3B6FE8;flex-shrink:0}'
    + '.ecb-fab:hover{border-color:#3B6FE8}'
    + '.ecb-fab:focus-visible{outline:2px solid #3B6FE8;outline-offset:3px}'
    + '.ecb-fab[hidden]{display:none}'
    + '@media(max-width:700px){.ecb{padding:0 10px 10px}.ecb-box{padding:18px 48px 18px 18px}.ecb-actions,.ecp-foot{grid-template-columns:1fr}.ecb-btn{padding:12px 14px}.ecb-fab{left:12px;bottom:14px;padding:10px}.ecb-fab span{display:none}}';

  var X_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';

  function listTable(cat){
    var rows = COOKIE_LIST[cat].map(function(c){
      return '<tr><td><code>' + c.name + '</code></td><td>' + c.who + '</td><td>' + c.why + '</td><td>' + c.life + '</td></tr>';
    }).join('');
    return '<table class="ecp-list" id="ecpList-' + cat + '"><thead><tr><th>Nome</th><th>Fornitore</th><th>Scopo</th><th>Durata</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  /* ---------- DOM ---------- */
  function build(){
    var st = document.createElement('style');
    st.id = 'ecb-styles';
    st.textContent = CSS;
    document.head.appendChild(st);

    var banner = document.createElement('div');
    banner.id = 'ecbBanner';
    banner.className = 'ecb';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', 'ecbTitle');
    banner.setAttribute('aria-describedby', 'ecbText');
    banner.innerHTML =
      '<div class="ecb-box">' +
        '<button type="button" class="ecb-x" id="ecbClose" aria-label="Chiudi e usa solo i cookie necessari">' + X_ICON + '</button>' +
        '<p class="ecb-title" id="ecbTitle">Informativa breve sui cookie</p>' +
        '<div id="ecbText">' +
          '<p class="ecb-text">Questo sito usa cookie tecnici, necessari al suo funzionamento, e, solo con il vostro consenso, cookie di statistica di Google Analytics, per capire in forma aggregata come viene usato il sito. Per saperne di più leggete la <a href="/cookie-policy/">Cookie Policy</a>.</p>' +
          '<p class="ecb-text">Potete accettare tutti i cookie con «Accetta tutti» o sceglierli con «Personalizza». Chiudendo il banner con la X o con «Usa solo cookie necessari» restano attivi solo i cookie tecnici. La scelta si può cambiare in ogni momento dal pulsante «Cookie» in basso a sinistra.</p>' +
        '</div>' +
        '<div class="ecb-actions">' +
          '<button type="button" class="ecb-btn" id="ecbAccept">Accetta tutti</button>' +
          '<button type="button" class="ecb-btn" id="ecbPrefs">Personalizza</button>' +
          '<button type="button" class="ecb-btn" id="ecbReject">Usa solo cookie necessari</button>' +
        '</div>' +
      '</div>';

    var panel = document.createElement('div');
    panel.id = 'ecpPanel';
    panel.className = 'ecp';
    panel.innerHTML =
      '<div class="ecp-box" role="dialog" aria-modal="true" aria-labelledby="ecpTitle">' +
        '<button type="button" class="ecp-x" id="ecpClose" aria-label="Chiudi le preferenze">' + X_ICON + '</button>' +
        '<div class="ecp-head">' +
          '<h2 id="ecpTitle">Preferenze cookie</h2>' +
          '<p>Scegliete quali categorie attivare. Sono attivi in partenza solo i cookie necessari. Dettagli nella <a href="/cookie-policy/" style="color:#fff;text-decoration:underline">Cookie Policy</a>.</p>' +
        '</div>' +
        '<div class="ecp-body">' +
          '<div class="ecp-cat">' +
            '<div class="ecp-row"><span class="ecp-name">Cookie necessari</span><span class="ecp-badge">Sempre attivi</span></div>' +
            '<p class="ecp-desc">Servono al funzionamento del sito e a ricordare la vostra scelta sui cookie. Non richiedono consenso.</p>' +
            '<button type="button" class="ecp-more" data-list="necessary" aria-expanded="false" aria-controls="ecpList-necessary">Mostra i cookie (1)</button>' +
            listTable('necessary') +
          '</div>' +
          '<div class="ecp-cat">' +
            '<div class="ecp-row"><label class="ecp-name" for="ecpAnalytics">Cookie di statistica</label>' +
              '<span class="ecp-sw"><input type="checkbox" id="ecpAnalytics" role="switch"><span></span></span></div>' +
            '<p class="ecp-desc">Google Analytics 4 raccoglie informazioni aggregate su come viene usato il sito (pagine visitate, provenienza, dispositivo), per migliorarlo. I dati sono trattati da Google, anche negli Stati Uniti.</p>' +
            '<button type="button" class="ecp-more" data-list="analytics" aria-expanded="false" aria-controls="ecpList-analytics">Mostra i cookie (2)</button>' +
            listTable('analytics') +
          '</div>' +
        '</div>' +
        '<div class="ecp-foot">' +
          '<button type="button" class="ecb-btn" id="ecpAcceptAll">Accetta tutti i cookie</button>' +
          '<button type="button" class="ecb-btn" id="ecpSave">Accetta i selezionati</button>' +
          '<button type="button" class="ecb-btn" id="ecpReject">Chiudi senza accettare</button>' +
        '</div>' +
      '</div>';

    var fab = document.createElement('button');
    fab.type = 'button'; fab.id = 'ecbFab'; fab.className = 'ecb-fab'; fab.hidden = true;
    fab.setAttribute('aria-label', 'Gestisci le preferenze sui cookie');
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01"/><path d="M16 15.5v.01"/><path d="M12 12v.01"/><path d="M11 17v.01"/><path d="M7 14v.01"/></svg><span>Cookie</span>';

    document.body.appendChild(banner);
    document.body.appendChild(panel);
    document.body.appendChild(fab);
  }

  function $(id){ return document.getElementById(id); }
  function setFab(visible){ var b = $('ecbFab'); if(b) b.hidden = !visible; }
  function showBanner(){ $('ecbBanner').classList.add('is-open'); setFab(false); }
  function hideBanner(){ $('ecbBanner').classList.remove('is-open'); if(getPrefs()) setFab(true); }

  var lastFocus = null;
  function showPrefs(){
    var prefs = getPrefs() || {analytics:false};
    $('ecpAnalytics').checked = !!prefs.analytics;
    lastFocus = document.activeElement;
    $('ecpPanel').classList.add('is-open');
    setFab(false);
    $('ecpClose').focus();
  }
  function hidePrefs(){
    $('ecpPanel').classList.remove('is-open');
    if(getPrefs()) setFab(true);
    if(lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function decide(analytics){
    savePrefs({analytics: analytics});
    hideBanner();
    hidePrefs();
  }

  /* ---------- init ---------- */
  function init(){
    build();
    $('ecbAccept').addEventListener('click', function(){ decide(true); });
    $('ecbReject').addEventListener('click', function(){ decide(false); });
    $('ecbClose').addEventListener('click', function(){ decide(false); });
    $('ecbPrefs').addEventListener('click', showPrefs);
    $('ecpAcceptAll').addEventListener('click', function(){ decide(true); });
    $('ecpSave').addEventListener('click', function(){ decide($('ecpAnalytics').checked); });
    $('ecpReject').addEventListener('click', function(){ decide(false); });
    $('ecpClose').addEventListener('click', hidePrefs);
    $('ecpPanel').addEventListener('click', function(e){ if(e.target === this) hidePrefs(); });
    $('ecbFab').addEventListener('click', showPrefs);
    document.addEventListener('keydown', function(e){
      if(e.key === 'Escape' && $('ecpPanel').classList.contains('is-open')) hidePrefs();
    });
    Array.prototype.forEach.call(document.querySelectorAll('.ecp-more'), function(b){
      b.addEventListener('click', function(){
        var t = $('ecpList-' + b.getAttribute('data-list'));
        var open = t.classList.toggle('is-open');
        b.setAttribute('aria-expanded', open ? 'true' : 'false');
        b.textContent = (open ? 'Nascondi' : 'Mostra') + ' i cookie (' + COOKIE_LIST[b.getAttribute('data-list')].length + ')';
      });
    });
    // link «Gestisci cookie» nel footer e nelle pagine legali
    Array.prototype.forEach.call(document.querySelectorAll('[data-cookie-prefs]'), function(el){
      el.addEventListener('click', function(e){ e.preventDefault(); showPrefs(); });
    });

    var prefs = getPrefs();
    if(!prefs){
      setTimeout(showBanner, 400);
    } else {
      applyAnalytics(prefs);
      setFab(true);
      fireCallbacks(prefs);
    }
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ---------- API pubblica ---------- */
  window.edosCookies = {
    get: function(){ return getPrefs() || {necessary:true, analytics:false, marketing:false}; },
    showPrefs: function(){ if($('ecpPanel')) showPrefs(); },
    on: onCat
  };
})();
