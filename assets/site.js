/* Nordic Cloud Labs mockups: language switch (EN / SV) and the Hairline host. */
(function () {
  var root = document.documentElement;
  function setLang(l) {
    root.setAttribute("data-lang", l);
    root.lang = l;
    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-set-lang") === l));
    });
    try { localStorage.setItem("ncl-lang", l); } catch (e) {}
  }
  var q = new URLSearchParams(location.search).get("lang"), saved = null;
  try { saved = localStorage.getItem("ncl-lang"); } catch (e) {}
  setLang(q === "sv" || q === "en" ? q : saved === "sv" ? "sv" : "en");
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-set-lang]");
    if (b) setLang(b.getAttribute("data-set-lang"));
  });

  /* Hairline host: mounts the page's one figure into [data-hl-stage], walks its tour once, then rests. */
  window.hairline = function (fig) {
    var stage = document.querySelector("[data-hl-stage]");
    if (!stage || !window.HL) return;
    HL.inject(document);
    stage.setAttribute("data-hairline", fig.name);
    stage.setAttribute("role", "img");
    stage.setAttribute("aria-label", fig.means);
    var svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, stage);
    var out = document.querySelector("[data-hl-read]");
    var text = "";
    var read = {
      get textContent() { return text; },
      set textContent(v) { text = v == null ? "" : String(v); if (out) out.textContent = text; }
    };
    fig.mount({ stage: stage, svg: svg, read: read }, fig.range[1]);
    if (!text && out && !out.textContent.trim()) read.textContent = "rest";
    if (fig.tour && !HL.reducedMotion()) {
      var t = HL.tour(stage, fig.tour, function (i) { if (fig.tour[i] === null && t) t.stop(); });
    }
  };
})();
