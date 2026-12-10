(function () {
  const layerCount = 8;
  const maxBlur = 24;
  const root = document.createElement("div");
  root.className = "gradual-blur";
  root.setAttribute("aria-hidden", "true");

  function blurAt(progress) {
    return maxBlur * (Math.pow(2, 4 * progress) - 1) / 15;
  }

  for (let index = 0; index < layerCount; index += 1) {
    const from = blurAt(index / layerCount);
    const to = blurAt((index + 1) / layerCount);
    const layer = document.createElement("div");
    layer.className = "gradual-blur-layer";
    layer.style.setProperty("--layer-blur", `${Math.sqrt(to * to - from * from).toFixed(3)}px`);
    layer.style.setProperty("--layer-start", `${((index / layerCount) * 100).toFixed(2)}%`);
    layer.style.setProperty("--layer-end", `${(((index + 1) / layerCount) * 100).toFixed(2)}%`);
    root.appendChild(layer);
  }

  const wash = document.createElement("div");
  wash.className = "gradual-blur-wash";
  root.appendChild(wash);
  document.body.appendChild(root);

  function updateReveal() {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const remainingScroll = maxScroll - window.scrollY;
    const reveal = Math.min(Math.max(remainingScroll / root.offsetHeight, 0), 1);
    root.style.setProperty("--gradual-blur-reveal", reveal.toFixed(3));
  }

  updateReveal();
  window.addEventListener("scroll", updateReveal, { passive: true });
  window.addEventListener("resize", updateReveal);

  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(updateReveal);
    observer.observe(document.body);
  }
})();
