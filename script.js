// Hero network diagram, and inline demo loading.

(function network() {
  const svg = document.getElementById("net");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const detail = document.querySelector(".net-detail");

  const inputs = [
    { label: "Brain MRI", text: 'Brain tumour classification from MRI texture features. An SVM reached 93.2% accuracy, and SHAP shows why. <a href="#research">Read the paper summary</a>' },
    { label: "Cancer tissue", text: 'HER2 scoring in breast-cancer slides. A two-stage Swin Transformer beat a CNN, a ViT and YOLO, with 97.9% F1. <a href="#research">Read the paper summary</a>' },
    { label: "Match stats", text: 'UFC and basketball predictions that say which stats drove each call. Took accuracy from 50% to 80% and won a hackathon bounty. <a href="#projects">See the project</a>' },
    { label: "Photos", text: 'Flower and food classifiers that run in your browser. <a href="#demos">Try the demos</a>' },
    { label: "Language", text: 'Arabic and English support chatbots at ArabIQ, and voice commands for a surgical robotic arm. <a href="#experience">See my experience</a>' },
  ];
  const outputs = ["Prediction", "Explanation"];

  // Fixed pseudo-random weights, so the diagram looks the same on every visit
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const layerX = [175, 300, 415, 520];
  const sizes = [inputs.length, 6, 6, outputs.length];
  const ys = (n, top, bottom) => Array.from({ length: n }, (_, i) => top + ((bottom - top) * i) / (n - 1));
  const layerY = [ys(sizes[0], 70, 400), ys(6, 45, 425), ys(6, 45, 425), [180, 290]];
  const W = [];
  for (let l = 0; l < 3; l++) {
    W.push(Array.from({ length: sizes[l] }, () => Array.from({ length: sizes[l + 1] }, () => Math.pow(rand(), 2.2))));
  }

  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  };

  const edgeGroup = el("g", {});
  const edges = [[], [], []];
  for (let l = 0; l < 3; l++) {
    for (let i = 0; i < sizes[l]; i++) {
      edges[l][i] = [];
      for (let j = 0; j < sizes[l + 1]; j++) {
        edges[l][i][j] = el("line", {
          class: "net-edge",
          x1: layerX[l], y1: layerY[l][i], x2: layerX[l + 1], y2: layerY[l + 1][j],
        }, edgeGroup);
      }
    }
  }
  const pulseGroup = el("g", {});

  const nodes = [[], [], [], []];
  const inputGroups = [];
  inputs.forEach((inp, i) => {
    const g = el("g", { class: "net-input", tabindex: "0", role: "button", "aria-pressed": "false", "aria-label": inp.label });
    el("rect", { class: "net-hit", x: 0, y: layerY[0][i] - 22, width: layerX[0] + 18, height: 44, rx: 8 }, g);
    const t = el("text", { class: "net-label", x: layerX[0] - 20, y: layerY[0][i] + 5, "text-anchor": "end" }, g);
    t.textContent = inp.label;
    nodes[0][i] = el("circle", { class: "net-node", cx: layerX[0], cy: layerY[0][i], r: 9 }, g);
    g.addEventListener("click", () => select(i, true));
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(i, true); }
    });
    inputGroups.push(g);
  });
  for (let l = 1; l < 4; l++) {
    for (let j = 0; j < sizes[l]; j++) {
      nodes[l][j] = el("circle", { class: "net-node", cx: layerX[l], cy: layerY[l][j], r: l === 3 ? 10 : 7 });
    }
  }
  outputs.forEach((name, m) => {
    const t = el("text", { class: "net-out", x: layerX[3] + 20, y: layerY[3][m] + 5 });
    t.textContent = name;
  });

  function activations(i) {
    const acts = [sizes[0] ? Array.from({ length: sizes[0] }, (_, k) => (k === i ? 1 : 0)) : []];
    for (let l = 0; l < 3; l++) {
      const next = Array(sizes[l + 1]).fill(0);
      acts[l].forEach((a, s) => W[l][s].forEach((w, d) => { next[d] += a * w; }));
      const max = Math.max(...next) || 1;
      acts.push(next.map((v) => (l === 2 ? 0.75 + 0.25 * (v / max) : v / max)));
    }
    return acts;
  }

  let pulseFrame = 0;
  function select(i, animate) {
    inputGroups.forEach((g, k) => g.setAttribute("aria-pressed", String(k === i)));
    detail.innerHTML = inputs[i].text;
    const acts = activations(i);
    const strong = [];
    for (let l = 0; l < 3; l++) {
      for (let s = 0; s < sizes[l]; s++) {
        for (let d = 0; d < sizes[l + 1]; d++) {
          const v = acts[l][s] * W[l][s][d];
          const e = edges[l][s][d];
          if (v > 0.04) {
            e.style.stroke = "var(--hema)";
            e.style.opacity = String(0.2 + 0.8 * Math.min(1, v * 1.4));
            e.style.strokeWidth = String(1 + 2.5 * Math.min(1, v * 1.4));
            if (v > 0.25) strong.push({ l, s, d });
          } else {
            e.style.stroke = "";
            e.style.opacity = "0.45";
            e.style.strokeWidth = "";
          }
        }
      }
    }
    for (let l = 1; l < 4; l++) {
      nodes[l].forEach((n, j) => {
        const a = acts[l][j];
        n.style.fill = `color-mix(in srgb, var(--hema) ${Math.round(a * 100)}%, var(--glass))`;
        n.style.stroke = a > 0.2 ? "var(--hema)" : "";
      });
    }
    if (animate && !reduceMotion) pulse(strong);
  }

  function pulse(strong) {
    cancelAnimationFrame(pulseFrame);
    pulseGroup.replaceChildren();
    const dots = strong.map((p) => ({ ...p, c: el("circle", { class: "net-pulse", r: 4, opacity: 0 }, pulseGroup) }));
    const LEG = 420;
    const start = performance.now();
    function step(now) {
      const t = now - start;
      let alive = false;
      for (const p of dots) {
        const k = (t - p.l * LEG) / LEG;
        if (k < 0 || k > 1) { p.c.setAttribute("opacity", 0); if (k < 0) alive = true; continue; }
        alive = true;
        const x = layerX[p.l] + (layerX[p.l + 1] - layerX[p.l]) * k;
        const y = layerY[p.l][p.s] + (layerY[p.l + 1][p.d] - layerY[p.l][p.s]) * k;
        p.c.setAttribute("cx", x); p.c.setAttribute("cy", y);
        p.c.setAttribute("opacity", Math.sin(Math.PI * k));
      }
      if (alive) pulseFrame = requestAnimationFrame(step);
      else pulseGroup.replaceChildren();
    }
    pulseFrame = requestAnimationFrame(step);
  }

  // One signal on load, through the first input
  setTimeout(() => select(0, true), reduceMotion ? 0 : 500);
})();

(function demos() {
  for (const btn of document.querySelectorAll("[data-demo]")) {
    btn.addEventListener("click", () => {
      const frame = btn.closest(".demo").querySelector(".demo-frame");
      const open = btn.getAttribute("aria-expanded") === "true";
      if (open) {
        frame.hidden = true;
        frame.replaceChildren();
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "Try it here";
        return;
      }
      const iframe = document.createElement("iframe");
      iframe.src = btn.dataset.demo;
      iframe.title = btn.closest(".demo").querySelector(".demo-title").textContent + " demo";
      iframe.loading = "lazy";
      frame.replaceChildren(iframe);
      frame.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      btn.textContent = "Close demo";
    });
  }
})();
