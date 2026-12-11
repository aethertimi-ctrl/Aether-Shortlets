/* Aether Stays: progressive enhancement (headline text reveal, scroll reveal, cursor spotlight).
   Loaded after app.js. If this file fails or is removed, the site still works. */
(function () {
  "use strict";

  var app = document.getElementById("app");
  if (!app) return;

  var media = window.matchMedia ? window.matchMedia.bind(window) : null;
  var reduce = media ? media("(prefers-reduced-motion: reduce)").matches : false;
  var canHover = media ? media("(hover: hover) and (pointer: fine)").matches : false;

  var observer = null;
  if (!reduce && "IntersectionObserver" in window) {
    observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          observer.unobserve(el);
          el.classList.add("is-in");
          // Hand the element back to its normal hover transitions once the reveal has played.
          window.setTimeout(function () {
            el.classList.remove("enh-reveal", "is-in");
            el.style.removeProperty("--d");
          }, 1500);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
  }

  function splitHeadline(heading) {
    if (heading.dataset.enhSplit) return;
    heading.dataset.enhSplit = "1";
    var words = heading.textContent.trim().split(/\s+/);
    heading.textContent = "";
    words.forEach(function (word, index) {
      var outer = document.createElement("span");
      outer.className = "enh-word";
      var inner = document.createElement("span");
      inner.style.setProperty("--i", String(index));
      inner.textContent = word;
      outer.appendChild(inner);
      heading.appendChild(outer);
      if (index < words.length - 1) heading.appendChild(document.createTextNode(" "));
    });
  }

  function enhance() {
    var heading = app.querySelector(".inventory-inner > h1");
    if (heading && !reduce) splitHeadline(heading);

    if (!observer) return;
    var targets = app.querySelectorAll(
      ".inventory-panel, .visual-preview-head, .visual-preview-grid figure, .inventory-foot span, .faq, .host-band"
    );
    Array.prototype.forEach.call(targets, function (el) {
      if (el.dataset.enhSeen) return;
      el.dataset.enhSeen = "1";
      var siblings = el.parentNode ? el.parentNode.children : [];
      var position = Array.prototype.indexOf.call(siblings, el);
      el.style.setProperty("--d", Math.max(0, position) * 90 + "ms");
      el.classList.add("enh-reveal");
      observer.observe(el);
    });
    document.documentElement.classList.add("enh-ready");
  }

  // Cursor spotlight on bento tiles and listing photos.
  if (canHover && !reduce) {
    app.addEventListener(
      "pointermove",
      function (event) {
        var target = event.target.closest ? event.target.closest(".visual-preview-grid figure, .card .photo") : null;
        if (!target) return;
        var box = target.getBoundingClientRect();
        target.style.setProperty("--mx", event.clientX - box.left + "px");
        target.style.setProperty("--my", event.clientY - box.top + "px");
      },
      { passive: true }
    );
  }

  enhance();

  // app.js replaces the page contents on every navigation, so enhance again each time.
  var pending = false;
  new MutationObserver(function () {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(function () {
      pending = false;
      enhance();
    });
  }).observe(app, { childList: true });
})();
