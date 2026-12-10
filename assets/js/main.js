(function () {
  "use strict";
  function copyText(text, btn) {
    var done = function () {
      var old = btn.textContent;
      btn.textContent = "Copied";
      setTimeout(function () { btn.textContent = old; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {});
    }
  }

  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () { copyText(btn.getAttribute("data-copy"), btn); });
  });

  // Stable pseudo-random numbers from a string, so tape lands the same way on every visit.
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function tape(el, seed, layouts, prev) {
    var h = hash(seed);
    var layout = h % layouts;
    if (layout === prev) layout = (layout + 1 + ((h >>> 8) % (layouts - 1))) % layouts;
    el.setAttribute("data-tape", layout);
    el.style.setProperty("--j1", ((h >>> 4) % 13 - 6) + "deg");
    el.style.setProperty("--j2", ((h >>> 12) % 13 - 6) + "deg");
    el.style.setProperty("--x", (22 + (h >>> 20) % 57) + "%");
    return layout;
  }

  // A paragraph holding just an image (optionally followed by an *italic* line)
  // becomes a taped-in photo; the italic line becomes a scribbled margin note.
  var lastTape = -1;
  document.querySelectorAll(".prose p > img").forEach(function (img) {
    var p = img.parentNode;
    var parts = Array.prototype.filter.call(p.childNodes, function (n) {
      return !(n.nodeType === 3 && !n.textContent.trim()) && n.nodeName !== "BR";
    });
    if (parts[0] !== img || parts.length > 2) return;
    if (parts.length === 2 && parts[1].nodeName !== "EM") return;
    var fig = document.createElement("figure");
    fig.className = "photo";
    lastTape = tape(fig, img.getAttribute("src") || "", 4, lastTape);
    fig.appendChild(img);
    if (parts[1]) {
      var cap = document.createElement("figcaption");
      cap.className = "doodle";
      while (parts[1].firstChild) cap.appendChild(parts[1].firstChild);
      fig.appendChild(cap);
    }
    p.parentNode.replaceChild(fig, p);
  });

  document.querySelectorAll(".prose pre").forEach(function (pre, i) {
    var wrap = document.createElement("div");
    wrap.className = "code-wrap";
    tape(wrap, i + ":" + pre.textContent.slice(0, 80), 1, -1);
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy";
    btn.textContent = "Copy";
    btn.addEventListener("click", function () { copyText(pre.innerText, btn); });
    wrap.appendChild(btn);
  });

  var toc = document.getElementById("toc");
  var heads = document.querySelectorAll(".post .prose h2[id], .post .prose h3[id]");
  if (toc && heads.length > 2) {
    var html = '<p>On this page</p><ol>';
    heads.forEach(function (h) {
      html += '<li><a href="#' + h.id + '"' + (h.tagName === "H3" ? ' class="sub"' : "") + ">" +
        h.textContent.replace(/</g, "&lt;") + "</a></li>";
    });
    toc.innerHTML = html + "</ol>";
    toc.hidden = false;

    var links = toc.querySelectorAll("a");
    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            links.forEach(function (a) {
              a.removeAttribute("aria-current");
              if (a.getAttribute("href") === "#" + e.target.id) a.setAttribute("aria-current", "true");
            });
          }
        });
      }, { rootMargin: "0px 0px -70% 0px" });
      heads.forEach(function (h) { obs.observe(h); });
    }
  }

  var chips = document.querySelectorAll(".chip");
  if (chips.length) {
    var rows = document.querySelectorAll(".rows li");
    var years = document.querySelectorAll(".year");
    var none = document.querySelector(".empty-filter");
    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        var tag = chip.getAttribute("data-tag");
        chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
        var shown = 0;
        rows.forEach(function (li) {
          var tags = (li.getAttribute("data-tags") || "").split(",");
          var match = !tag || tags.indexOf(tag) !== -1;
          li.hidden = !match;
          if (match) shown++;
        });
        years.forEach(function (y) {
          y.hidden = !y.querySelector("li:not([hidden])");
        });
        if (none) none.hidden = shown !== 0;
      });
    });
  }
})();
