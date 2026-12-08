/* React Bits CircularCarousel (vanilla JS + CSS 3D cylinder port) */
(function (global) {
  const PRESETS = {
    cylinder: {
      axis: "y",
      tilt: -5,
      perspective: 2500,
      curve: 1,
      spread: 1,
      inward: false,
      billboard: false,
      backfaces: true,
      window: 0
    },
    orbit: {
      axis: "y",
      tilt: -16,
      perspective: 1500,
      curve: 0,
      spread: 1.45,
      inward: false,
      billboard: true,
      backfaces: false,
      window: 0
    },
    wheel: {
      axis: "x",
      tilt: 0,
      perspective: 1800,
      curve: 0,
      spread: 1,
      inward: false,
      billboard: false,
      backfaces: true,
      window: 1.7
    },
    panorama: {
      axis: "y",
      tilt: 0,
      perspective: 0,
      curve: 1,
      spread: 1,
      inward: true,
      billboard: false,
      backfaces: false,
      window: 0
    }
  };

  const INTRO_LENGTH = { assemble: 1500, rise: 1400, spin: 1800, none: 0 };
  const TILES = 8;
  const OVERLAP = 2.5;
  const DRAG_THRESHOLD = 5;
  const SPRING = 118;
  const SETTLE_SPEED = 9;
  const CAPTION_SPACE = 76;
  const TO_RAD = Math.PI / 180;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wrap = (degrees) => ((((degrees + 180) % 360) + 360) % 360) - 180;
  const easeOut = (t) => 1 - Math.pow(1 - t, 4);
  const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);

  const rotateX = (p, degrees) => {
    const r = degrees * TO_RAD;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
  };

  const rotateY = (p, degrees) => {
    const r = degrees * TO_RAD;
    const c = Math.cos(r);
    const s = Math.sin(r);
    return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
  };

  function createDigits(value) {
    const wrapEl = document.createElement("span");
    wrapEl.className = "circular-carousel__digits";
    const reels = [];

    const padded = String(value).padStart(2, "0");
    for (let i = 0; i < padded.length; i++) {
      const digitBox = document.createElement("span");
      digitBox.className = "circular-carousel__digit";

      const reel = document.createElement("span");
      reel.className = "circular-carousel__reel";
      for (let n = 0; n <= 9; n++) {
        const sp = document.createElement("span");
        sp.textContent = String(n);
        reel.appendChild(sp);
      }
      reel.style.transform = `translateY(${-Number(padded[i]) * 10}%)`;
      digitBox.appendChild(reel);
      wrapEl.appendChild(digitBox);
      reels.push(reel);
    }

    return {
      el: wrapEl,
      setValue(nextVal) {
        const nextStr = String(nextVal).padStart(2, "0");
        for (let i = 0; i < reels.length; i++) {
          reels[i].style.transform = `translateY(${-Number(nextStr[i] || 0) * 10}%)`;
        }
      }
    };
  }

  function createCircularCarousel(container, options) {
    const opts = Object.assign(
      {
        items: [],
        preset: "cylinder",
        intro: "rise",
        cardWidth: 220,
        aspectRatio: 1,
        gap: 25,
        curve: undefined,
        tilt: undefined,
        perspective: undefined,
        autoplay: "drift",
        speed: 14,
        interval: 3,
        direction: "left",
        draggable: true,
        momentum: 0.6,
        snap: true,
        pauseOnHover: true,
        focusOnClick: true,
        parallax: 0.3,
        stretch: 0.5,
        depthFade: 0.55,
        fadeColor: "#0a0f15",
        innerShade: 0.6,
        cornerRadius: 12,
        captions: true,
        wheelAnyAxis: true,
        onChange: null,
        onItemClick: null
      },
      options || {}
    );

    const list = opts.items && opts.items.length ? opts.items : [];
    const count = list.length;
    if (!container || count === 0) {
      return { destroy: function () {}, focusIndex: function () {}, stepBy: function () {} };
    }

    const mediaQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    let reduced = Boolean(mediaQuery && mediaQuery.matches);

    const shape = PRESETS[opts.preset] ? opts.preset : "cylinder";
    const layout = PRESETS[shape];
    const axis = layout.axis;
    const tiltValue = opts.tilt !== undefined ? opts.tilt : layout.tilt;
    const curveValue = layout.billboard ? 0 : clamp(opts.curve !== undefined ? opts.curve : layout.curve, 0, 1);

    const cardW = Math.max(40, opts.cardWidth);
    const cardH = cardW / clamp(opts.aspectRatio, 0.2, 5);
    const along = axis === "x" ? cardH : cardW;
    const step = 360 / count;

    const n = Math.max(count, 3);
    const pitch = (along + opts.gap) * layout.spread;
    const chord = pitch / (2 * Math.sin(Math.PI / n));
    const arc = (n * pitch) / (2 * Math.PI);
    const radius = Math.max(chord + (arc - chord) * curveValue, along * 0.6);

    const totalTiles = curveValue > 0.001 ? TILES : 1;
    const tileLen = along / totalTiles;
    const bend = curveValue > 0.001 ? radius / curveValue : 0;
    const tiles = Array.from({ length: totalTiles }, (_, index) => {
      const start = index * tileLen - (index > 0 ? OVERLAP / 2 : 0);
      const end = (index + 1) * tileLen + (index < totalTiles - 1 ? OVERLAP / 2 : 0);
      const center = (start + end) / 2 - along / 2;
      const alpha = bend ? center / bend : 0;
      const shift = bend ? bend * Math.sin(alpha) : center;
      const sink = bend ? bend * (1 - Math.cos(alpha)) : 0;
      const depth = layout.inward ? sink : -sink;
      const turn = ((layout.inward ? -alpha : alpha) * 180) / Math.PI;
      const move =
        axis === "x"
          ? `translate3d(0px, ${shift}px, ${depth}px) rotateX(${-turn}deg)`
          : `translate3d(${shift}px, 0px, ${depth}px) rotateY(${turn}deg)`;
      return { index, total: totalTiles, start, end, size: end - start, move };
    });

    const dragSign = layout.inward ? -1 : 1;
    const directionSign = (opts.direction === "right" ? 1 : -1) * dragSign;

    const state = {
      angle: 0,
      velocity: 0,
      target: null,
      dir: directionSign,
      press: null,
      drag: false,
      hover: false,
      pointer: { inside: false, x: 0, y: 0 },
      yaw: 0,
      pitch: 0,
      intro: null,
      introDone: false,
      holdUntil: 0,
      stepAt: 0,
      suppressClick: false,
      wheelTimer: 0,
      fit: 1,
      shift: 0,
      drop: 0,
      last: 0,
      ready: false,
      active: 0
    };

    const s = {
      count,
      step,
      radius,
      layout,
      axis,
      tilt: tiltValue,
      perspective: layout.inward ? radius : opts.perspective !== undefined ? opts.perspective : layout.perspective,
      cardW,
      cardH,
      intro: reduced ? "none" : opts.intro in INTRO_LENGTH ? opts.intro : "rise",
      autoplay: reduced ? "off" : opts.autoplay,
      speed: opts.speed,
      interval: Math.max(0.5, opts.interval),
      draggable: opts.draggable,
      momentum: clamp(opts.momentum, 0, 1),
      snap: opts.snap,
      pauseOnHover: opts.pauseOnHover,
      parallax: reduced ? 0 : clamp(opts.parallax, 0, 1),
      stretch: reduced ? 0 : clamp(opts.stretch, 0, 1),
      depthFade: clamp(opts.depthFade, 0, 1),
      captions: opts.captions,
      reduced
    };

    // Build DOM matching React Bits CircularCarousel markup
    container.innerHTML = "";
    const root = document.createElement("div");
    root.className = "circular-carousel";
    root.style.setProperty("--cc-fade", opts.fadeColor);
    root.style.setProperty("--cc-radius", `${Math.max(0, opts.cornerRadius)}px`);
    root.style.setProperty("--cc-inner", (1 - clamp(opts.innerShade, 0, 1)).toFixed(3));
    root.setAttribute("role", "region");
    root.setAttribute("aria-roledescription", "carousel");
    root.setAttribute("aria-label", "Image carousel");
    root.tabIndex = 0;
    root.dataset.axis = axis;
    root.dataset.shape = shape;
    if (opts.draggable) root.setAttribute("data-draggable", "");

    const view = document.createElement("div");
    view.className = "circular-carousel__view";

    const stage = document.createElement("div");
    stage.className = "circular-carousel__stage";

    const camera = document.createElement("div");
    camera.className = "circular-carousel__camera";

    const ring = document.createElement("div");
    ring.className = "circular-carousel__ring";

    const cardEls = [];

    function buildTile(item, tile, back) {
      const strip = back ? tile.total - 1 - tile.index : tile.index;
      const first = strip === 0;
      const last = strip === tile.total - 1;
      const r = "var(--cc-radius)";
      const frameRadius =
        axis === "x"
          ? `${first ? r : 0} ${first ? r : 0} ${last ? r : 0} ${last ? r : 0}`
          : `${first ? r : 0} ${last ? r : 0} ${last ? r : 0} ${first ? r : 0}`;
      const offset = back ? along - tile.end : tile.start;
      const size = tile.size;
      const flip = axis === "x" ? " rotateX(180deg)" : " rotateY(180deg)";

      const tileEl = document.createElement("div");
      tileEl.className = "circular-carousel__tile";
      tileEl.setAttribute("aria-hidden", "true");
      if (axis === "x") {
        tileEl.style.left = `${-cardW / 2}px`;
        tileEl.style.top = `${-size / 2}px`;
        tileEl.style.width = `${cardW}px`;
        tileEl.style.height = `${size}px`;
      } else {
        tileEl.style.left = `${-size / 2}px`;
        tileEl.style.top = `${-cardH / 2}px`;
        tileEl.style.width = `${size}px`;
        tileEl.style.height = `${cardH}px`;
      }
      tileEl.style.transform = tile.move + (back ? flip : "");

      const frameEl = document.createElement("div");
      frameEl.className = "circular-carousel__frame";
      frameEl.style.height = `${axis === "x" ? size : cardH}px`;
      frameEl.style.borderRadius = frameRadius;

      const img = document.createElement("img");
      img.className = "circular-carousel__photo";
      img.src = item.src;
      img.alt = "";
      img.draggable = false;
      img.decoding = "async";
      img.style.width = `${cardW}px`;
      img.style.height = `${cardH}px`;
      if (axis === "x") {
        img.style.left = "0px";
        img.style.top = `${-offset}px`;
      } else {
        img.style.left = `${-offset}px`;
        img.style.top = "0px";
      }
      frameEl.appendChild(img);

      if (back) {
        const inner = document.createElement("div");
        inner.className = "circular-carousel__inner";
        frameEl.appendChild(inner);
      }

      const shade = document.createElement("div");
      shade.className = "circular-carousel__shade";
      frameEl.appendChild(shade);

      tileEl.appendChild(frameEl);
      return tileEl;
    }

    list.forEach((item, index) => {
      const card = document.createElement("div");
      card.className = "circular-carousel__card";
      card.setAttribute("data-cc-index", String(index));
      card.setAttribute("role", "group");
      card.setAttribute("aria-roledescription", "slide");
      card.setAttribute("aria-label", `${item.title || item.alt || `Image ${index + 1}`}, ${index + 1} of ${count}`);

      tiles.forEach((t) => card.appendChild(buildTile(item, t, false)));
      if (layout.backfaces) {
        tiles.forEach((t) => card.appendChild(buildTile(item, t, true)));
      }
      ring.appendChild(card);
      cardEls.push(card);
    });

    camera.appendChild(ring);
    stage.appendChild(camera);
    view.appendChild(stage);
    root.appendChild(view);

    let captionTitleEl = null;
    let digitsCtrl = null;
    if (opts.captions) {
      const cap = document.createElement("div");
      cap.className = "circular-carousel__caption";
      cap.setAttribute("aria-hidden", "true");

      captionTitleEl = document.createElement("span");
      captionTitleEl.className = "circular-carousel__title";

      const countWrap = document.createElement("span");
      countWrap.className = "circular-carousel__count";
      digitsCtrl = createDigits(1);
      const slash = document.createElement("span");
      slash.className = "circular-carousel__slash";
      slash.textContent = "/";
      const totalSpan = document.createElement("span");
      totalSpan.textContent = String(count).padStart(2, "0");

      countWrap.append(digitsCtrl.el, slash, totalSpan);
      cap.append(captionTitleEl, countWrap);
      root.appendChild(cap);
    }

    const liveEl = document.createElement("div");
    liveEl.className = "circular-carousel__live";
    liveEl.setAttribute("aria-live", "polite");
    liveEl.setAttribute("aria-atomic", "true");
    root.appendChild(liveEl);

    container.appendChild(root);

    function updateCaption(index) {
      const item = list[index] || list[0];
      const label = item ? item.title || item.alt || `Image ${index + 1}` : "";
      liveEl.textContent = `${label}, ${index + 1} of ${count}`;

      if (captionTitleEl && item) {
        captionTitleEl.innerHTML = "";
        captionTitleEl.style.animation = "none";
        void captionTitleEl.offsetWidth;
        captionTitleEl.style.animation = "";

        const textNode = document.createTextNode(item.title || item.alt || "");
        captionTitleEl.appendChild(textNode);
        if (item.subtitle) {
          const sub = document.createElement("span");
          sub.className = "circular-carousel__subtitle";
          sub.textContent = item.subtitle;
          captionTitleEl.appendChild(sub);
        }
      }
      if (digitsCtrl) {
        digitsCtrl.setValue(index + 1);
      }
    }

    updateCaption(0);

    let raf = 0;
    let visible = true;
    let destroyed = false;

    const nearest = (angle) => Math.round(angle / s.step) * s.step;

    function measure() {
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const room = s.captions ? CAPTION_SPACE : 0;
      const width = rect.width * 0.94;
      const height = (rect.height - room) * 0.92;
      const P = s.perspective;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      if (s.layout.inward) {
        minX = -width / 2;
        maxX = width / 2;
        minY = -s.cardH / 2;
        maxY = s.cardH / 2;
      } else {
        const corners = [
          [-s.cardW / 2, -s.cardH / 2],
          [s.cardW / 2, -s.cardH / 2],
          [-s.cardW / 2, s.cardH / 2],
          [s.cardW / 2, s.cardH / 2]
        ];
        const limit = s.layout.window ? s.layout.window * s.step : 180;
        for (let a = -limit; a <= limit; a += limit / 24) {
          for (const [cx, cy] of corners) {
            let p;
            if (s.axis === "x") {
              p = rotateY(rotateX([cx, cy, s.radius], -a), s.tilt);
            } else if (s.layout.billboard) {
              const c = rotateY([0, 0, s.radius], a);
              p = rotateX([c[0] + cx, cy, c[2]], s.tilt);
            } else {
              p = rotateX(rotateY([cx, cy, s.radius], a), s.tilt);
            }
            p = [p[0], p[1], p[2] - s.radius];
            if (p[2] >= P * 0.95) continue;
            const k = P / (P - p[2]);
            minX = Math.min(minX, p[0] * k);
            maxX = Math.max(maxX, p[0] * k);
            minY = Math.min(minY, p[1] * k);
            maxY = Math.max(maxY, p[1] * k);
          }
        }
      }

      const spanX = Math.max(maxX - minX, 1);
      const spanY = Math.max(maxY - minY, 1);
      const fit = Math.min(1, width / spanX, height / spanY);
      state.fit = fit;
      state.shift = -((minY + maxY) / 2) * fit - room / 2;
      state.drop = s.axis === "x" ? (rect.width / fit) * 0.55 + s.cardW : (rect.height / fit) * 0.55 + s.cardH;
      stage.style.perspective = `${P}px`;
      stage.style.transform = `translate3d(0, ${state.shift}px, 0) scale(${fit})`;
    }

    function introCard(elapsed, landing) {
      if (!state.intro) return { radius: 1, lift: 0 };
      const type = state.intro.type;
      const reach = Math.abs(wrap(landing + state.angle));
      if (type === "assemble") {
        const delay = (reach / 180) * 420;
        const p = easeOut(clamp((elapsed - delay) / 1080, 0, 1));
        return { radius: 1 + 0.6 * (1 - p), lift: 0 };
      }
      if (type === "rise") {
        const delay = (reach / 180) * 480;
        const p = easeOutQuint(clamp((elapsed - delay) / 900, 0, 1));
        return { radius: 1, lift: (1 - p) * state.drop };
      }
      if (type === "spin") {
        const p = easeOut(clamp(elapsed / INTRO_LENGTH.spin, 0, 1));
        return { radius: 1 + 0.28 * (1 - p), lift: 0 };
      }
      return { radius: 1, lift: 0 };
    }

    function advance(dt, now) {
      if (!state.introDone && state.ready) {
        if (!state.intro) {
          if (s.intro === "none") state.introDone = true;
          else state.intro = { type: s.intro, start: now };
        }
        if (state.intro && now - state.intro.start >= INTRO_LENGTH[state.intro.type]) {
          state.intro = null;
          state.introDone = true;
        }
      }

      const paused = (s.pauseOnHover && state.hover) || state.drag || now < state.holdUntil;
      const cruise = s.autoplay === "drift" && !paused && !state.intro ? s.speed * state.dir : 0;
      let busy = Boolean(state.intro) || state.drag;

      if (state.drag || state.intro) {
        state.velocity = state.drag ? state.velocity : 0;
      } else if (state.target !== null) {
        let remaining = dt;
        const damping = 2 * Math.sqrt(SPRING);
        while (remaining > 0) {
          const h = Math.min(remaining, 1 / 240);
          const accel = SPRING * (state.target - state.angle) - damping * state.velocity;
          state.velocity += accel * h;
          state.angle += state.velocity * h;
          remaining -= h;
        }
        if (Math.abs(state.target - state.angle) < 0.004 && Math.abs(state.velocity) < 0.03) {
          state.angle = state.target;
          state.velocity = 0;
          state.target = null;
        }
        busy = true;
      } else {
        const tau = 0.18 + s.momentum * 1.5;
        state.velocity += (cruise - state.velocity) * (1 - Math.exp(-dt / tau));
        state.angle += state.velocity * dt;
        if (cruise === 0 && s.snap && Math.abs(state.velocity) < SETTLE_SPEED) {
          state.target = nearest(state.angle);
        }
        busy = busy || cruise !== 0 || Math.abs(state.velocity) > 0.01 || state.target !== null;
      }

      if (s.autoplay === "step" && !paused && !state.intro && state.introDone) {
        if (!state.stepAt) state.stepAt = now + s.interval * 1000;
        if (now >= state.stepAt) {
          state.target = (state.target !== null ? state.target : nearest(state.angle)) + s.step * state.dir;
          state.stepAt = now + s.interval * 1000;
        }
        busy = true;
      } else {
        state.stepAt = 0;
      }

      if (now < state.holdUntil) busy = true;

      const ease = 1 - Math.exp(-dt / 0.35);
      const aimYaw = state.pointer.inside ? state.pointer.x * s.parallax * 9 : 0;
      const aimPitch = state.pointer.inside ? -state.pointer.y * s.parallax * 6 : 0;
      state.yaw += (aimYaw - state.yaw) * ease;
      state.pitch += (aimPitch - state.pitch) * ease;
      if (Math.abs(aimYaw - state.yaw) > 0.01 || Math.abs(aimPitch - state.pitch) > 0.01) busy = true;

      return busy;
    }

    function render(now) {
      const elapsed = state.intro ? now - state.intro.start : 0;
      const swell = 1 + s.stretch * 0.12 * Math.min(1, Math.abs(state.velocity) / 420);
      let spinOffset = 0;
      if (state.intro && state.intro.type === "spin") {
        const p = easeOut(clamp(elapsed / INTRO_LENGTH.spin, 0, 1));
        spinOffset = -300 * state.dir * (1 - p);
      } else if (state.intro && state.intro.type === "assemble") {
        const p = easeOut(clamp(elapsed / INTRO_LENGTH.assemble, 0, 1));
        spinOffset = -32 * state.dir * (1 - p);
      }
      const angle = state.angle + spinOffset;
      const R = s.radius * swell;

      if (s.axis === "x") {
        camera.style.transform = `translate3d(0, 0, ${-R}px) rotateY(${s.tilt + state.yaw}deg) rotateX(${state.pitch}deg)`;
        ring.style.transform = `rotateX(${-angle}deg)`;
      } else if (s.layout.inward) {
        camera.style.transform = `translate3d(0, 0, ${s.perspective - 1}px) rotateX(${s.tilt + state.pitch}deg) rotateY(${state.yaw}deg)`;
        ring.style.transform = `rotateY(${angle}deg)`;
      } else {
        camera.style.transform = `translate3d(0, 0, ${-R}px) rotateX(${s.tilt + state.pitch}deg) rotateY(${state.yaw}deg)`;
        ring.style.transform = `rotateY(${angle}deg)`;
      }

      for (let index = 0; index < s.count; index++) {
        const card = cardEls[index];
        if (!card) continue;
        const base = index * s.step;
        const mod = introCard(elapsed, base);
        const r = R * mod.radius;
        let transform;
        if (s.axis === "x") {
          transform = `rotateX(${-base}deg) translateZ(${r}px)`;
        } else if (s.layout.inward) {
          transform = `rotateY(${base}deg) translateZ(${-r}px)`;
        } else {
          transform = `rotateY(${base}deg) translateZ(${r}px)`;
          if (s.layout.billboard) transform += ` rotateY(${-(base + angle)}deg)`;
        }
        if (mod.lift) transform += s.axis === "x" ? ` translateX(${mod.lift}px)` : ` translateY(${mod.lift}px)`;
        card.style.transform = transform;

        const world = wrap(base + angle);
        const facing = Math.cos(world * TO_RAD);
        if (s.layout.inward) card.style.visibility = Math.abs(world) > 86 ? "hidden" : "";
        const fade = s.depthFade * Math.pow((1 - facing) / 2, 1.25);
        card.style.setProperty("--cc-depth", fade.toFixed(3));
      }

      const index = ((Math.round(-state.angle / s.step) % s.count) + s.count) % s.count || 0;
      if (index !== state.active) {
        state.active = index;
        updateCaption(index);
        if (typeof opts.onChange === "function") opts.onChange(index);
      }
    }

    function frame(now) {
      raf = 0;
      if (destroyed) return;
      const dt = state.last ? Math.min((now - state.last) / 1000, 0.05) : 1 / 60;
      state.last = now;
      const busy = advance(dt, now);
      render(now);
      if (busy && visible && !document.hidden) {
        raf = requestAnimationFrame(frame);
      } else {
        state.last = 0;
      }
    }

    function wake() {
      if (!destroyed && !raf && visible && !document.hidden) {
        raf = requestAnimationFrame(frame);
      }
    }

    function focusIndex(index) {
      let target = -index * s.step;
      target += 360 * Math.round((state.angle - target) / 360);
      state.target = target;
      state.holdUntil = performance.now() + 2800;
      wake();
    }

    function stepBy(delta) {
      const base = state.target !== null ? state.target : Math.round(state.angle / s.step) * s.step;
      state.target = base - delta * s.step * (s.layout.inward ? -1 : 1);
      state.holdUntil = performance.now() + 2800;
      wake();
    }

    function updatePointer(event) {
      const rect = root.getBoundingClientRect();
      state.pointer.x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      state.pointer.y = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
    }

    const onPointerDown = (event) => {
      state.suppressClick = false;
      if (!s.draggable || event.button !== 0) return;
      state.press = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        angle: state.angle,
        moved: false,
        origin: 0,
        samples: [{ time: performance.now(), angle: state.angle }]
      };
    };

    const onPointerMove = (event) => {
      if (event.pointerType === "mouse") {
        state.pointer.inside = true;
        updatePointer(event);
      }
      const press = state.press;
      if (!press || press.id !== event.pointerId) {
        wake();
        return;
      }
      const delta = s.axis === "x" ? event.clientY - press.y : event.clientX - press.x;
      const cross = s.axis === "x" ? event.clientX - press.x : event.clientY - press.y;
      if (!press.moved) {
        if (Math.abs(delta) < DRAG_THRESHOLD) return;
        if (Math.abs(cross) > Math.abs(delta) * 1.2 && event.pointerType !== "mouse") {
          state.press = null;
          return;
        }
        press.moved = true;
        press.origin = delta;
        state.drag = true;
        state.target = null;
        state.velocity = 0;
        root.setAttribute("data-dragging", "");
        try {
          root.setPointerCapture(event.pointerId);
        } catch (err) {}
      }
      const perPixel = 180 / (Math.PI * s.radius * state.fit);
      state.angle = press.angle + (delta - press.origin) * perPixel * (s.layout.inward ? -1 : 1);
      const now = performance.now();
      press.samples.push({ time: now, angle: state.angle });
      while (press.samples.length > 2 && now - press.samples[0].time > 110) press.samples.shift();
      wake();
    };

    const releasePointer = (event) => {
      const press = state.press;
      if (!press || press.id !== event.pointerId) return;
      state.press = null;
      if (!press.moved) return;
      state.drag = false;
      root.removeAttribute("data-dragging");
      state.suppressClick = true;
      const first = press.samples[0];
      const last = press.samples[press.samples.length - 1];
      const span = (last.time - first.time) / 1000;
      const velocity = span > 0.008 ? clamp((last.angle - first.angle) / span, -1400, 1400) : 0;
      state.velocity = velocity;
      if (Math.abs(velocity) > 60) state.dir = Math.sign(velocity);
      const coasting = s.autoplay === "drift" && !(s.pauseOnHover && state.hover && event.pointerType === "mouse");
      if (s.snap && !coasting) {
        const tau = 0.18 + s.momentum * 1.5;
        state.target = Math.round((state.angle + velocity * tau * 0.55) / s.step) * s.step;
      }
      wake();
    };

    const onPointerEnter = (event) => {
      if (event.pointerType !== "mouse") return;
      state.hover = true;
      wake();
    };

    const onPointerLeave = (event) => {
      if (event.pointerType === "mouse") {
        state.hover = false;
        state.pointer.inside = false;
      }
      wake();
    };

    const onClick = (event) => {
      if (state.suppressClick) {
        state.suppressClick = false;
        return;
      }
      const card = event.target.closest ? event.target.closest("[data-cc-index]") : null;
      if (!card) return;
      const index = Number(card.getAttribute("data-cc-index"));
      if (opts.focusOnClick) focusIndex(index);
      if (typeof opts.onItemClick === "function") opts.onItemClick(list[index], index);
    };

    const onKeyDown = (event) => {
      const forward = axis === "x" ? "ArrowDown" : "ArrowRight";
      const backward = axis === "x" ? "ArrowUp" : "ArrowLeft";
      if (event.key === forward) stepBy(1);
      else if (event.key === backward) stepBy(-1);
      else if (event.key === "Home") focusIndex(0);
      else if (event.key === "End") focusIndex(count - 1);
      else if (event.key === "Enter" || event.key === " ") {
        if (typeof opts.onItemClick === "function") opts.onItemClick(list[state.active], state.active);
      } else return;
      event.preventDefault();
    };

    const onWheel = (event) => {
      if (!s.draggable) return;
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : opts.wheelAnyAxis
          ? event.deltaY
          : 0;
      if (!delta) return;
      event.preventDefault();
      const perPixel = 180 / (Math.PI * s.radius * state.fit);
      state.target = null;
      state.angle -= delta * perPixel * (s.layout.inward ? -1 : 1);
      state.velocity = -delta * perPixel * (s.layout.inward ? -1 : 1) * 30;
      state.holdUntil = performance.now() + 1600;
      clearTimeout(state.wheelTimer);
      state.wheelTimer = setTimeout(() => {
        if (s.snap) state.target = nearest(state.angle + state.velocity * 0.12);
        wake();
      }, 140);
      wake();
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        state.last = 0;
      } else {
        wake();
      }
    };

    const resizeObs = new ResizeObserver(() => {
      measure();
      wake();
    });
    resizeObs.observe(root);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        raf = 0;
        state.last = 0;
      }
    });
    io.observe(root);

    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", releasePointer);
    root.addEventListener("pointercancel", releasePointer);
    root.addEventListener("pointerenter", onPointerEnter);
    root.addEventListener("pointerleave", onPointerLeave);
    root.addEventListener("click", onClick);
    root.addEventListener("keydown", onKeyDown);
    root.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("visibilitychange", onVisibility);

    // Wait for images then trigger intro ('rise')
    const sources = list.slice(0, 16).map((item) => item.src);
    const loadImg = (src) =>
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => (img.decode ? img.decode().then(resolve, resolve) : resolve());
        img.onerror = resolve;
        img.src = src;
      });
    Promise.race([Promise.all(sources.map(loadImg)), new Promise((res) => setTimeout(res, 1500))]).then(() => {
      if (destroyed) return;
      measure();
      state.ready = true;
      root.setAttribute("data-ready", "");
      wake();
    });

    measure();
    render(performance.now());
    wake();

    return {
      focusIndex,
      stepBy,
      resize: measure,
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(raf);
        clearTimeout(state.wheelTimer);
        resizeObs.disconnect();
        io.disconnect();
        root.removeEventListener("pointerdown", onPointerDown);
        root.removeEventListener("pointermove", onPointerMove);
        root.removeEventListener("pointerup", releasePointer);
        root.removeEventListener("pointercancel", releasePointer);
        root.removeEventListener("pointerenter", onPointerEnter);
        root.removeEventListener("pointerleave", onPointerLeave);
        root.removeEventListener("click", onClick);
        root.removeEventListener("keydown", onKeyDown);
        root.removeEventListener("wheel", onWheel);
        document.removeEventListener("visibilitychange", onVisibility);
        container.innerHTML = "";
      }
    };
  }

  global.CircularCarousel = {
    create: createCircularCarousel
  };
})(window);
