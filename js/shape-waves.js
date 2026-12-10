(function () {
  const canvas = document.getElementById("shape-waves-background");
  const modeToggle = document.getElementById("mode-toggle");
  if (!canvas || !modeToggle) return;

  const context = canvas.getContext("2d", { alpha: false });
  if (!context) {
    console.error("Shape Waves background could not initialize a 2D canvas.");
    return;
  }

  const cellSize = 14;
  const dotSize = 0.75;
  const introDuration = 1600;
  const frameInterval = 1000 / 30;
  const splashRadius = 40;
  const splashStrength = 0.4;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let width = 0;
  let height = 0;
  let columns = 0;
  let rows = 0;
  let pixelRatio = 1;
  let active = false;
  let frameId = 0;
  let lastFrameTime = 0;
  let lastPointer = null;
  let time = 0;
  let introStart = 0;
  let heights = new Float32Array(0);
  let previousHeights = new Float32Array(0);
  let textMask = new Uint8Array(0);
  let maskCanvas = document.createElement("canvas");
  let maskContext = maskCanvas.getContext("2d", { willReadFrequently: true });

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function smoothstep(edge0, edge1, value) {
    const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function resize() {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;
    if (nextWidth === width && nextHeight === height) return;

    width = nextWidth;
    height = nextHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * pixelRatio));
    canvas.height = Math.max(1, Math.round(height * pixelRatio));
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    columns = Math.ceil(width / cellSize);
    rows = Math.ceil(height / cellSize);
    heights = new Float32Array(columns * rows);
    previousHeights = new Float32Array(columns * rows);

    maskCanvas.width = columns;
    maskCanvas.height = rows;
    maskContext.clearRect(0, 0, columns, rows);
    const fontSize = Math.max(1, height * 0.6 / cellSize);
    maskContext.font = `500 ${fontSize}px system-ui, sans-serif`;
    const label = "</>";
    const maxTextWidth = columns * 0.9;
    const measuredWidth = maskContext.measureText(label).width;
    const scale = Math.min(1, maxTextWidth / measuredWidth);
    maskContext.save();
    maskContext.translate(columns / 2, rows / 2);
    maskContext.scale(scale, scale);
    maskContext.textAlign = "center";
    maskContext.textBaseline = "middle";
    maskContext.fillStyle = "#ffffff";
    maskContext.fillText(label, 0, 0);
    maskContext.restore();
    textMask = maskContext.getImageData(0, 0, columns, rows).data;
  }

  function injectSplash(clientX, clientY) {
    if (!active || reducedMotion.matches) return;
    const centerColumn = Math.floor(clientX / cellSize);
    const centerRow = Math.floor(clientY / cellSize);
    const radiusInCells = splashRadius / cellSize;
    const startColumn = Math.max(0, Math.floor(centerColumn - radiusInCells));
    const endColumn = Math.min(columns - 1, Math.ceil(centerColumn + radiusInCells));
    const startRow = Math.max(0, Math.floor(centerRow - radiusInCells));
    const endRow = Math.min(rows - 1, Math.ceil(centerRow + radiusInCells));

    for (let row = startRow; row <= endRow; row += 1) {
      for (let column = startColumn; column <= endColumn; column += 1) {
        const distance = Math.hypot(column - centerColumn, row - centerRow);
        if (distance > radiusInCells) continue;
        const index = row * columns + column;
        heights[index] = Math.max(heights[index], splashStrength * (1 - distance / radiusInCells));
      }
    }

    requestFrame();
  }

  function stepRipples() {
    let peak = 0;
    for (let row = 0; row < rows; row += 1) {
      const top = Math.max(0, row - 1) * columns;
      const bottom = Math.min(rows - 1, row + 1) * columns;
      const offset = row * columns;
      for (let column = 0; column < columns; column += 1) {
        const index = offset + column;
        const left = offset + Math.max(0, column - 1);
        const right = offset + Math.min(columns - 1, column + 1);
        const heightValue = heights[index];
        const laplacian =
          heights[left] + heights[right] + heights[top + column] + heights[bottom + column] - 4 * heightValue;
        const velocity = (heightValue - previousHeights[index]) * 0.94;
        const next = (heightValue + velocity + 0.42 * laplacian) * 0.972;
        previousHeights[index] = next;
        peak = Math.max(peak, next);
      }
    }
    const swap = heights;
    heights = previousHeights;
    previousHeights = swap;
    return peak;
  }

  function drawShape(x, y, radius, band) {
    context.beginPath();
    if (band === 0) {
      context.moveTo(x, y - radius);
      context.lineTo(x + radius, y + radius);
      context.lineTo(x - radius, y + radius);
      context.closePath();
    } else if (band === 1) {
      context.arc(x, y, radius, 0, Math.PI * 2);
    } else {
      context.rect(x - radius, y - radius, radius * 2, radius * 2);
    }
    context.fill();
  }

  function render(now) {
    frameId = 0;
    if (!active || document.hidden) return;
    if (lastFrameTime && now - lastFrameTime < frameInterval) {
      requestFrame();
      return;
    }

    const delta = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.05) : 0;
    lastFrameTime = now;
    const motionEnabled = !reducedMotion.matches;
    if (motionEnabled) time += delta;
    const introProgress = motionEnabled ? clamp((now - introStart) / introDuration, 0, 1) : 1;

    if (motionEnabled) {
      const ripplePeak = stepRipples();
      if (ripplePeak < 0.01) {
        heights.fill(0);
        previousHeights.fill(0);
      }
    }

    context.fillStyle = "#000000";
    context.fillRect(0, 0, width, height);
    context.shadowBlur = 0;

    for (let row = 0; row < rows; row += 1) {
      const y = (row + 0.5) * cellSize;
      for (let column = 0; column < columns; column += 1) {
        const index = row * columns + column;
        if (textMask[index * 4 + 3] > 64) continue;

        const x = (column + 0.5) * cellSize;
        const wave =
          Math.sin(x * 0.006 + y * 0.004 + time * 0.55) * 0.52 +
          Math.cos(y * 0.009 - x * 0.003 - time * 0.38) * 0.31 +
          Math.sin((x + y) * 0.005 + time * 0.24) * 0.17;
        const tone = clamp((wave + 1) * 0.5, 0, 0.999);
        const band = Math.floor(tone * 3);
        const normalizedX = (x / width) * 2 - 1;
        const normalizedY = (y / height) * 2 - 1;
        const distanceFromCenter = Math.hypot(normalizedX, normalizedY) / Math.SQRT2;
        const edgeFade = 1 - smoothstep(0.45, 1, distanceFromCenter);
        const introDistance = Math.hypot(normalizedX, normalizedY) * 0.5 + ((index * 0.618) % 1) * 0.16;
        const intro = smoothstep(introDistance - 0.12, introDistance + 0.08, introProgress * 1.2);
        const charge = motionEnabled ? clamp(heights[index], 0, 1) : 0;
        const alpha = (0.28 + band * 0.2 + charge * 0.3) * edgeFade * intro;
        if (alpha <= 0.01) continue;

        const color = Math.round(146 + (255 - 146) * charge);
        context.fillStyle = `rgba(${color}, ${color}, ${color}, ${alpha})`;
        context.shadowBlur = charge > 0.15 ? charge * 8 : 0;
        context.shadowColor = "#ffffff";
        drawShape(x, y, (cellSize * dotSize * (0.55 + band * 0.12)) / 2, band);
      }
    }

    context.globalAlpha = 1;
    context.shadowBlur = 0;
    if (motionEnabled && active) requestFrame();
  }

  function requestFrame() {
    if (!frameId && active && !document.hidden) frameId = requestAnimationFrame(render);
  }

  function start() {
    if (active) return;
    active = true;
    canvas.dataset.active = "true";
    resize();
    time = 0;
    lastFrameTime = 0;
    introStart = performance.now();
    requestFrame();
  }

  function stop() {
    active = false;
    canvas.dataset.active = "false";
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    lastFrameTime = 0;
  }

  function syncMode() {
    if (document.body.classList.contains("normal-mode")) start();
    else stop();
  }

  window.addEventListener("resize", () => {
    if (!active) return;
    resize();
    requestFrame();
  });
  window.addEventListener("pointermove", event => {
    if (!active || reducedMotion.matches) return;
    const point = { x: event.clientX, y: event.clientY };
    if (!lastPointer || Math.hypot(point.x - lastPointer.x, point.y - lastPointer.y) >= cellSize) {
      injectSplash(point.x, point.y);
      lastPointer = point;
    }
  }, { passive: true });
  window.addEventListener("pointerdown", event => injectSplash(event.clientX, event.clientY), { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (frameId) cancelAnimationFrame(frameId);
      frameId = 0;
    } else {
      requestFrame();
    }
  });
  reducedMotion.addEventListener("change", requestFrame);
  modeToggle.addEventListener("click", syncMode);
  syncMode();
})();
