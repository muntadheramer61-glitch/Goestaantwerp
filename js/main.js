/* ==========================================================================
   GOESTA ANTWERP — main.js
   Alle interactie voor de pure statische site. Eén IIFE, geen dependencies.
   ========================================================================== */
(function () {
  "use strict";

  /* >>> Plak hier later je Formspree-/Getform-URL, bijv.
         var FORM_ENDPOINT = "https://formspree.io/f/xxxxxx";
     Leeg = GitHub Pages-vriendelijke fallback (kopiëren + Instagram DM). <<< */
  var FORM_ENDPOINT = "";

  var INSTAGRAM_URL = "https://www.instagram.com/goestaantwerp/";
  var HEADER_OFFSET = 88;
  var MENU_STORAGE_KEY = "goesta-goesting";
  var INTRO_STORAGE_KEY = "goesta-intro";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ----------------------------------------------------------------------
     Helpers
  ---------------------------------------------------------------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { legacyCopy(text); });
    }
    legacyCopy(text);
    return Promise.resolve();
  }

  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* negeren */ }
    document.body.removeChild(ta);
  }

  function openInstagram() {
    window.open(INSTAGRAM_URL, "_blank", "noopener,noreferrer");
  }

  /* ----------------------------------------------------------------------
     1. Intro-overlay (1x per sessie, overslaan bij reduced motion)
  ---------------------------------------------------------------------- */
  function initIntro() {
    var intro = $("#intro");
    if (!intro) return;

    var seen = false;
    try { seen = window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1"; } catch (e) {}

    if (seen || reduceMotion) {
      intro.parentNode && intro.parentNode.removeChild(intro);
      return;
    }

    try { window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1"); } catch (e) {}
    window.setTimeout(function () {
      if (intro.parentNode) intro.parentNode.removeChild(intro);
    }, 2600);
  }

  /* ----------------------------------------------------------------------
     2. Cursor-glow (alleen fine pointer)
  ---------------------------------------------------------------------- */
  function initCursor() {
    var dot = $("#cursor-glow");
    if (!dot || !finePointer || reduceMotion) { if (dot) dot.style.display = "none"; return; }

    var tx = window.innerWidth / 2, ty = window.innerHeight / 2;
    var x = tx, y = ty;
    var raf = 0;

    window.addEventListener("pointermove", function (e) {
      tx = e.clientX; ty = e.clientY;
      dot.classList.add("is-on");
      var target = e.target;
      var interactive = target && target.closest ? target.closest("a,button,input,textarea,select,[data-cursor]") : null;
      dot.style.scale = interactive ? "1.9" : "1";
      if (!raf) raf = window.requestAnimationFrame(render);
    }, { passive: true });

    document.addEventListener("pointerleave", function () { dot.classList.remove("is-on"); });

    function render() {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      dot.style.transform = "translate3d(" + (x - 9) + "px," + (y - 9) + "px,0)";
      raf = 0;
      window.requestAnimationFrame(render);
    }
    render();
  }

  /* ----------------------------------------------------------------------
     3. Header: scroll-state, progress, mobiel menu
  ---------------------------------------------------------------------- */
  function initHeader() {
    var header = $("#site-header");
    var progressBar = $("#scroll-progress-bar");
    var burger = $("#burger");
    var menu = $("#mobile-menu");
    var closeBtn = $("#mm-close");

    function onScroll() {
      var y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle("scrolled", y > 24);
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      if (progressBar) progressBar.style.transform = "scaleX(" + p + ")";
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();

    if (burger && menu) {
      function setMenu(open) {
        menu.classList.toggle("is-open", open);
        if (header) header.classList.toggle("menu-open", open);
        burger.setAttribute("aria-expanded", open ? "true" : "false");
        burger.setAttribute("aria-label", open ? "Menu sluiten" : "Menu openen");
        document.body.classList.toggle("menu-open", open);
        if (open) {
          var first = menu.querySelector("a,button");
          first && first.focus();
        } else {
          burger.focus();
        }
      }

      burger.addEventListener("click", function () {
        setMenu(!menu.classList.contains("is-open"));
      });
      if (closeBtn) closeBtn.addEventListener("click", function () { setMenu(false); });

      $all("a", menu).forEach(function (link) {
        link.addEventListener("click", function () { setMenu(false); });
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && menu.classList.contains("is-open")) setMenu(false);
      });
    }
  }

  /* ----------------------------------------------------------------------
     4. Reveal on scroll
  ---------------------------------------------------------------------- */
  function initReveal() {
    var items = $all(".reveal");
    if (!items.length) return;

    if (!("IntersectionObserver" in window) || reduceMotion) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var delay = entry.target.getAttribute("data-delay");
          if (delay) entry.target.style.setProperty("--reveal-delay", delay + "ms");
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });

    items.forEach(function (el) { io.observe(el); });
  }

  /* ----------------------------------------------------------------------
     5. Smooth same-page anchors met header-offset
  ---------------------------------------------------------------------- */
  function initAnchors() {
    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var anchor = e.target && e.target.closest ? e.target.closest("a[href*='#']") : null;
      if (!anchor) return;
      if (anchor.target === "_blank") return;

      var raw = anchor.getAttribute("href") || "";
      var hashIndex = raw.indexOf("#");
      if (hashIndex === -1) return;

      var pathPart = raw.slice(0, hashIndex);
      var hash = raw.slice(hashIndex + 1);
      if (!hash) return;

      var currentFile = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
      var targetFile = pathPart.split("/").pop().toLowerCase();
      var sameDocument = pathPart === "" || targetFile === currentFile ||
        (currentFile === "" && targetFile === "index.html");

      if (!sameDocument) return; // andere pagina (bijv. menu.html → index.html#…): browser navigeert.

      var target = document.getElementById(hash);
      if (!target) return;

      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
      try { window.history.replaceState(null, "", "#" + hash); } catch (err) {}
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
  }

  /* ----------------------------------------------------------------------
     6. Marquees: één groep klonen voor een naadloze lus + snelheid
  ---------------------------------------------------------------------- */
  function initMarquees() {
    $all(".marquee").forEach(function (mq) {
      var track = $(".marquee__track", mq);
      if (!track) return;
      var groups = $all(".marquee__group", track);
      if (groups.length === 1) {
        track.appendChild(groups[0].cloneNode(true));
      }
      var speed = mq.getAttribute("data-speed");
      if (speed) track.style.setProperty("--marquee-duration", speed + "s");
    });
  }

  /* ----------------------------------------------------------------------
     7. Footer-jaartal
  ---------------------------------------------------------------------- */
  function initYear() {
    $all("[data-year]").forEach(function (el) { el.textContent = String(new Date().getFullYear()); });
  }

  /* ----------------------------------------------------------------------
     8. Afbeeldings-fallback: kapotte <img> verbergen (container heeft kleur)
  ---------------------------------------------------------------------- */
  function initImageFallback() {
    document.addEventListener("error", function (e) {
      var t = e.target;
      if (t && t.tagName === "IMG") {
        t.style.visibility = "hidden";
        t.setAttribute("data-broken", "1");
      }
    }, true);
  }

  /* ----------------------------------------------------------------------
     9. MENU-PAGINA: data, filters, zoeken, URL-state, + Goesting-lijst
  ---------------------------------------------------------------------- */
  var menuStore = {
    list: {},
    load: function () {
      try {
        var raw = window.localStorage.getItem(MENU_STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            var clean = {};
            Object.keys(parsed).forEach(function (k) {
              var q = parseInt(parsed[k], 10);
              if (q > 0) clean[k] = Math.min(20, q);
            });
            this.list = clean;
          }
        }
      } catch (e) { this.list = {}; }
    },
    save: function () {
      try { window.localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(this.list)); } catch (e) {}
    },
    qty: function (slug) { return this.list[slug] || 0; },
    change: function (slug, delta) {
      var next = this.qty(slug) + delta;
      if (next <= 0) delete this.list[slug];
      else this.list[slug] = Math.min(20, next);
      this.save();
    },
    clear: function () { this.list = {}; this.save(); }
  };

  function categoryLabel(cat) {
    var meta = window.GOESTA_CATEGORY_META || {};
    return (meta[cat] && meta[cat].label) || cat;
  }

  function initMenuPage() {
    var grid = $("#menu-grid");
    if (!grid || !window.GOESTA_MENU) return;

    menuStore.load();

    var tabs = $all(".tab[data-category]");
    var search = $("#menu-search");
    var countLabel = $("#menu-result-count");
    var filter = "all";
    var query = "";

    // Init uit URL (?category= & ?item=)
    try {
      var params = new URLSearchParams(window.location.search);
      var c = params.get("category");
      if (c === "matcha" || c === "coffee" || c === "cookies") filter = c;
      var highlightSlug = params.get("item");
      if (highlightSlug) {
        var item = window.GOESTA_MENU.filter(function (m) { return m.slug === highlightSlug; })[0];
        if (item) filter = item.category;
      }
    } catch (e) {}

    function updateCounts() {
      var counts = { all: window.GOESTA_MENU.length, matcha: 0, coffee: 0, cookies: 0 };
      window.GOESTA_MENU.forEach(function (m) { counts[m.category] = (counts[m.category] || 0) + 1; });
      $all("[data-count-cat]").forEach(function (el) {
        var key = el.getAttribute("data-count-cat");
        if (typeof counts[key] === "number") el.textContent = String(counts[key]);
      });
      var allEl = $("[data-count='all']");
      if (allEl) allEl.textContent = String(counts.all);
    }

    function qtyControl(slug) {
      var q = menuStore.qty(slug);
      if (q === 0) {
        return '<button type="button" class="add-btn" data-add="' + slug + '">' +
          '<span class="plus" aria-hidden="true">+</span> Goesting</button>';
      }
      return '<span class="stepper" aria-label="Aantal voor ' + escapeHtml(slug) + '">' +
        '<button type="button" data-dec="' + slug + '" aria-label="Minder">−</button>' +
        '<span class="qty" data-qty="' + slug + '">' + q + '</span>' +
        '<button type="button" data-inc="' + slug + '" aria-label="Meer">+</button>' +
        '</span>';
    }

    function cardHtml(m) {
      var badge = m.badge ? '<span class="pcard__badge">' + escapeHtml(m.badge) + "</span>" : "";
      return '<article class="pcard menu-card" id="item-' + escapeHtml(m.slug) + '" data-slug="' + escapeHtml(m.slug) + '">' +
        '<div class="pcard__media">' +
          '<img src="' + escapeHtml(m.image) + '" alt="' + escapeHtml(m.name) + '" loading="lazy" decoding="async" width="800" height="600">' +
          badge +
          '<span class="pcard__cat">' + escapeHtml(categoryLabel(m.category)) + "</span>" +
        "</div>" +
        '<div class="pcard__body">' +
          '<h3 class="pcard__title">' + escapeHtml(m.name) + "</h3>" +
          '<p class="pcard__desc">' + escapeHtml(m.description) + "</p>" +
          '<div class="pcard__foot">' +
            '<span class="price-tag">Prijs volgt</span>' +
            '<span class="qty-slot" data-qty-slot="' + escapeHtml(m.slug) + '">' + qtyControl(m.slug) + "</span>" +
          "</div>" +
        "</div>" +
      "</article>";
    }

    function renderGrid() {
      var term = query.trim().toLowerCase();
      var items = window.GOESTA_MENU.filter(function (m) {
        if (filter !== "all" && m.category !== filter) return false;
        if (!term) return true;
        return (m.name + " " + m.description + " " + (m.badge || "")).toLowerCase().indexOf(term) !== -1;
      });

      grid.innerHTML = items.map(cardHtml).join("");
      if (countLabel) countLabel.textContent = items.length + (items.length === 1 ? " item" : " items");

      var empty = $("#menu-empty");
      if (empty) empty.hidden = items.length !== 0;
    }

    function renderPickup() {
      var slugs = Object.keys(menuStore.list);
      var total = slugs.reduce(function (sum, s) { return sum + menuStore.qty(s); }, 0);

      $all("[data-pickup-count]").forEach(function (el) { el.textContent = String(total); });

      var list = $("#pickup-list");
      var empty = $("#pickup-empty");
      var clearBtn = $("#pickup-clear");
      var bar = $("#pickup-bar");

      if (list) {
        list.innerHTML = slugs.map(function (slug) {
          var m = window.GOESTA_MENU.filter(function (x) { return x.slug === slug; })[0];
          var name = m ? m.name : slug;
          return '<li class="pickup-item">' +
            '<span class="pickup-item__info"><span class="pickup-item__name">' + escapeHtml(name) + '</span>' +
            '<span class="pickup-item__price">Prijs volgt</span></span>' +
            '<span class="stepper">' +
              '<button type="button" data-dec="' + escapeHtml(slug) + '" aria-label="Minder ' + escapeHtml(name) + '">−</button>' +
              '<span class="qty">' + menuStore.qty(slug) + '</span>' +
              '<button type="button" data-inc="' + escapeHtml(slug) + '" aria-label="Meer ' + escapeHtml(name) + '">+</button>' +
            "</span>" +
          "</li>";
        }).join("");
        list.hidden = slugs.length === 0;
      }
      if (empty) empty.hidden = slugs.length !== 0;
      if (clearBtn) clearBtn.style.display = slugs.length ? "inline-flex" : "none";
      if (bar) {
        bar.hidden = total === 0;
        document.body.classList.toggle("has-pickup-bar", total > 0);
      }

      // Kaart-knoppen bijwerken zonder de grid opnieuw op te bouwen.
      $all("[data-qty-slot]").forEach(function (slot) {
        var slug = slot.getAttribute("data-qty-slot");
        slot.innerHTML = qtyControl(slug);
      });
    }

    function setFilter(next, updateUrl) {
      filter = next;
      tabs.forEach(function (t) {
        t.setAttribute("aria-pressed", t.getAttribute("data-category") === filter ? "true" : "false");
      });
      if (updateUrl !== false) {
        var url = filter === "all" ? "menu.html" : "menu.html?category=" + encodeURIComponent(filter);
        try { window.history.replaceState(null, "", url); } catch (e) {}
      }
      renderGrid();
    }

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () { setFilter(tab.getAttribute("data-category")); });
    });

    if (search) {
      search.addEventListener("input", function () {
        query = search.value || "";
        renderGrid();
      });
    }

    // Event-delegatie voor +/− en verwijderen
    document.addEventListener("click", function (e) {
      var add = e.target.closest ? e.target.closest("[data-add]") : null;
      var inc = e.target.closest ? e.target.closest("[data-inc]") : null;
      var dec = e.target.closest ? e.target.closest("[data-dec]") : null;

      if (add) { menuStore.change(add.getAttribute("data-add"), 1); renderPickup(); }
      if (inc) { menuStore.change(inc.getAttribute("data-inc"), 1); renderPickup(); }
      if (dec) { menuStore.change(dec.getAttribute("data-dec"), -1); renderPickup(); }

      var clear = e.target.closest ? e.target.closest("#pickup-clear") : null;
      if (clear) { menuStore.clear(); renderPickup(); }

      var barBtn = e.target.closest ? e.target.closest("#pickup-bar-btn") : null;
      if (barBtn) {
        var panel = $("#pickup-panel");
        if (panel) panel.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      }
    });

    updateCounts();
    setFilter(filter, false);
    renderPickup();

    // ?item= → naar de kaart scrollen en kort oplichten
    try {
      var p = new URLSearchParams(window.location.search);
      var highlight = p.get("item");
      if (highlight) {
        window.setTimeout(function () {
          var card = document.getElementById("item-" + highlight);
          if (card) {
            card.classList.add("is-hit");
            card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
            window.setTimeout(function () { card.classList.remove("is-hit"); }, 2600);
          }
        }, 500);
      }
    } catch (e) {}

    // Pickup-formulier versturen
    var pickupForm = $("#pickup-form");
    if (pickupForm) {
      pickupForm.addEventListener("submit", function (e) {
        e.preventDefault();
        submitPickup(pickupForm);
      });
    }

    function pickupMessage() {
      var slugs = Object.keys(menuStore.list);
      var lines = slugs.map(function (s) {
        var m = window.GOESTA_MENU.filter(function (x) { return x.slug === s; })[0];
        return menuStore.qty(s) + "x " + (m ? m.name : s);
      });
      var name = ($("#pickup-name") || {}).value || "";
      var contact = ($("#pickup-contact") || {}).value || "";
      var note = ($("#pickup-note") || {}).value || "";
      return "GOESTA afhaling" +
        "\nNaam: " + name +
        "\nContact: " + contact +
        (note ? "\nOpmerking: " + note : "") +
        "\n\n" + lines.join("\n");
    }

    function submitPickup(form) {
      var msg = $("#pickup-msg");
      var nameEl = $("#pickup-name");
      var contactEl = $("#pickup-contact");
      if (!nameEl.value.trim() || !contactEl.value.trim()) {
        if (msg) { msg.textContent = "Vul je naam en een manier om je te bereiken in."; msg.className = "form-msg form-msg--on-dark is-error"; }
        form.reportValidity && form.reportValidity();
        return;
      }
      if (!Object.keys(menuStore.list).length) {
        if (msg) { msg.textContent = "Voeg eerst minstens één item toe met + Goesting."; msg.className = "form-msg form-msg--on-dark is-error"; }
        return;
      }

      var btn = form.querySelector('button[type="submit"]');
      setLoading(btn, true);
      if (msg) { msg.textContent = "Bezig…"; msg.className = "form-msg form-msg--on-dark"; }

      var payload = {
        form: "pickup",
        name: nameEl.value.trim(),
        contact: contactEl.value.trim(),
        note: ($("#pickup-note") || {}).value || "",
        items: Object.keys(menuStore.list).map(function (s) {
          var m = window.GOESTA_MENU.filter(function (x) { return x.slug === s; })[0];
          return { slug: s, name: m ? m.name : s, qty: menuStore.qty(s) };
        })
      };

      deliver(payload, pickupMessage(), function (ok) {
        setLoading(btn, false);
        if (ok === "endpoint") {
          showPickupSuccess(form);
        } else {
          if (msg) {
            msg.innerHTML = "Je aanvraag is klaar om te versturen. We hebben de tekst gekopieerd — plak hem in een Instagram DM naar <b>@goestaantwerp</b>.";
            msg.className = "form-msg form-msg--on-dark is-ok";
          }
          copyText(pickupMessage()).then(openInstagram);
          showPickupSuccess(form, true);
        }
      });
    }

    function showPickupSuccess(form, fallback) {
      var success = $("#pickup-success");
      if (!success) return;
      form.hidden = true;
      var list = $("#pickup-list"); if (list) list.hidden = true;
      var empty = $("#pickup-empty"); if (empty) empty.hidden = true;
      var clear = $("#pickup-clear"); if (clear) clear.style.display = "none";
      success.hidden = false;
      var p = success.querySelector("[data-success-text]");
      if (p) p.textContent = fallback
        ? "Je aanvraag staat op het klembord. Open Instagram en plak hem in ons DM-gesprek."
        : "Je aanvraag is doorgegeven. We bevestigen je afhaling persoonlijk via Instagram of telefoon. Tot bij GOESTA in Wilrijk.";
      var again = success.querySelector("[data-pickup-again]");
      if (again) again.addEventListener("click", function () {
        success.hidden = true;
        form.hidden = false;
        menuStore.clear();
        renderPickup();
      });
    }
  }

  /* ----------------------------------------------------------------------
     10. GENERIEKE FORMULIEREN (craving + newsletter) + endpoint
  ---------------------------------------------------------------------- */
  function setLoading(btn, loading) {
    if (!btn) return;
    if (loading) {
      btn.dataset.label = btn.textContent;
      btn.disabled = true;
      btn.style.opacity = "0.7";
      btn.textContent = "Even geduld…";
    } else {
      btn.disabled = false;
      btn.style.opacity = "";
      if (btn.dataset.label) btn.textContent = btn.dataset.label;
    }
  }

  function deliver(payload, fallbackText, done) {
    if (FORM_ENDPOINT) {
      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (!r.ok) throw new Error("endpoint");
        done("endpoint");
      }).catch(function () { done("fallback"); });
    } else {
      done("fallback");
    }
  }

  function initForms() {
    // Craving-formulier op index.html
    var cravingForm = $("#craving-form");
    if (cravingForm) {
      cravingForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var msg = $("#craving-msg");
        var craving = $("#craving-text");
        var name = $("#craving-name");
        var contact = $("#craving-contact");

        if (!craving.value.trim() || craving.value.trim().length < 3) {
          if (msg) { msg.textContent = "Vertel ons iets meer — minstens drie tekens."; msg.className = "form-msg is-error"; }
          craving.focus();
          return;
        }

        var btn = cravingForm.querySelector('button[type="submit"]');
        setLoading(btn, true);
        if (msg) { msg.textContent = "Bezig…"; msg.className = "form-msg"; }

        var text = "GOESTA craving:\n" + craving.value.trim() +
          "\nNaam: " + (name.value.trim() || "Anoniem") +
          "\nInstagram: " + (contact.value.trim() || "-");

        deliver({
          form: "craving",
          craving: craving.value.trim(),
          name: name.value.trim(),
          contact: contact.value.trim()
        }, text, function (mode) {
          setLoading(btn, false);
          var formCard = $("#craving-form-card");
          var success = $("#craving-success");
          var successText = $("#craving-success-text");
          if (formCard) formCard.hidden = true;
          if (success) success.hidden = false;
          if (successText) successText.textContent = text;
          if (msg) msg.textContent = "";

          if (mode === "fallback") {
            copyText(text);
          }
        });
      });

      $all("[data-copy-dm='craving']").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var t = $("#craving-success-text");
          copyText(t ? t.textContent : "GOESTA").then(openInstagram);
        });
      });

      var again = $("#craving-again");
      if (again) again.addEventListener("click", function () {
        var formCard = $("#craving-form-card");
        var success = $("#craving-success");
        if (success) success.hidden = true;
        if (formCard) formCard.hidden = false;
        cravingForm.reset();
      });
    }

    // Nieuwsbrief in footer
    var newsForm = $("#newsletter-form");
    if (newsForm) {
      newsForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var email = $("#newsletter-email");
        var msg = $("#newsletter-msg");
        var pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!pattern.test(email.value.trim())) {
          if (msg) { msg.textContent = "Dat e-mailadres ziet er niet helemaal juist uit."; msg.className = "form-msg is-error"; }
          return;
        }
        var btn = newsForm.querySelector('button[type="submit"]');
        setLoading(btn, true);
        if (msg) { msg.textContent = "Bezig…"; msg.className = "form-msg"; }

        deliver({ form: "newsletter", email: email.value.trim().toLowerCase() }, "", function (mode) {
          setLoading(btn, false);
          if (mode === "endpoint") {
            if (msg) { msg.textContent = "Je staat op de lijst. Tot bij GOESTA."; msg.className = "form-msg is-ok"; }
            newsForm.reset();
          } else {
            if (msg) {
              msg.innerHTML = "Bedankt! De nieuwsbrief wordt binnenkort geactiveerd. Volg intussen <a href=\"" +
                INSTAGRAM_URL + "\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"text-decoration:underline\">@goestaantwerp</a>.";
              msg.className = "form-msg is-ok";
            }
            newsForm.reset();
          }
        });
      });
    }
  }

  /* ----------------------------------------------------------------------
     11. REELS: IntersectionObserver, max 2 tegelijk, klik = play/pause
  ---------------------------------------------------------------------- */
  function initReels() {
    var section = $("#reels");
    if (!section) return;
    var cards = $all(".reel-card", section);
    if (!cards.length) { section.classList.add("is-empty"); return; }

    var active = [];

    cards.forEach(function (card) {
      var video = $("video", card);
      var playBtn = $(".reel-play", card);
      if (!video) return;

      video.addEventListener("error", function () {
        card.style.display = "none";
        if (!$all(".reel-card", section).filter(function (c) { return c.style.display !== "none"; }).length) {
          section.classList.add("is-empty");
        }
      });

      function setPlayingUI(playing) {
        card.classList.toggle("is-playing", playing);
        if (playBtn) playBtn.setAttribute("aria-label", playing ? "Pauzeer video" : "Speel video");
      }

      card.addEventListener("click", function (e) {
        if (e.target.closest("a")) return;
        if (video.paused) {
          video.play().then(function () { setPlayingUI(true); }).catch(function () {});
        } else {
          video.pause();
          setPlayingUI(false);
        }
      });

      video.addEventListener("play", function () {
        setPlayingUI(true);
        if (active.indexOf(card) === -1) active.push(card);
        while (active.length > 2) {
          var old = active.shift();
          var v = $("video", old);
          if (v && !v.paused && old !== card) { v.pause(); old.classList.remove("is-playing"); }
        }
      });
      video.addEventListener("pause", function () { setPlayingUI(false); });

      if ("IntersectionObserver" in window && !reduceMotion) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.target !== video) return;
            if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
              video.play().catch(function () {});
            } else {
              video.pause();
            }
          });
        }, { threshold: [0, 0.6, 1] });
        io.observe(video);
      }
    });
  }

  /* ----------------------------------------------------------------------
     Bootstrap
  ---------------------------------------------------------------------- */
  document.documentElement.classList.add("js");

  function ready() {
    initIntro();
    initCursor();
    initHeader();
    initReveal();
    initAnchors();
    initMarquees();
    initYear();
    initImageFallback();
    initMenuPage();
    initForms();
    initReels();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ready);
  } else {
    ready();
  }
})();
