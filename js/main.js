/* Main Application Loop, Scroll-to-Parkour Sync & HUD Controller */
(function () {
  const modeToggle = document.getElementById("mode-toggle");

  function setDisplayMode(isMcMode) {
    document.body.classList.toggle("normal-mode", !isMcMode);
    if (modeToggle) {
      modeToggle.setAttribute("aria-checked", String(isMcMode));
      modeToggle.setAttribute("aria-label", isMcMode ? "Switch to Normal mode" : "Switch to MC mode");
    }
  }

  setDisplayMode(false);

  if (modeToggle) {
    modeToggle.addEventListener("click", () => {
      const nextIsMcMode = document.body.classList.contains("normal-mode");
      setDisplayMode(nextIsMcMode);
      requestAnimationFrame(() => {
        computeAnchors();
        targetProgress = scrollYToProgress(window.scrollY);
        currentProgress = targetProgress;
        updateHUD(currentProgress);
      });
    });
  }

  const interestTabs = Array.from(document.querySelectorAll("[data-interest-tab]"));
  const interestPanels = Array.from(document.querySelectorAll("[data-interest-panel]"));

  function activateInterestTab(tab) {
    const activeInterest = tab.dataset.interestTab;
    interestTabs.forEach((interestTab) => {
      const isActive = interestTab === tab;
      interestTab.classList.toggle("active", isActive);
      interestTab.setAttribute("aria-selected", String(isActive));
      interestTab.tabIndex = isActive ? 0 : -1;
    });
    interestPanels.forEach((panel) => {
      panel.hidden = panel.dataset.interestPanel !== activeInterest;
    });
  }

  interestTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateInterestTab(tab));
    tab.addEventListener("keydown", (event) => {
      let nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % interestTabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + interestTabs.length) % interestTabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = interestTabs.length - 1;
      else return;

      event.preventDefault();
      interestTabs[nextIndex].focus();
      activateInterestTab(interestTabs[nextIndex]);
    });
  });

  const loaderEl = document.getElementById("loader");
  const canvas = document.getElementById("world-canvas");
  const sections = Array.from(document.querySelectorAll(".stage-section"));
  const menuStageLinks = Array.from(document.querySelectorAll(".sm-menu-item[data-nav]"));
  const menuInterestLink = document.querySelector("[data-menu-interest]");
  const jumpTriggers = Array.from(document.querySelectorAll("[data-jump], [data-nav]"));
  const prevBtn = document.getElementById("prev-stage-btn");
  const nextBtn = document.getElementById("next-stage-btn");
  const biomeBadge = document.getElementById("biome-badge");
  const normalInterestsSection = document.getElementById("normal-interests");
  const xpStageLabel = document.getElementById("xp-stage-label");
  const xpPercent = document.getElementById("xp-percent");
  const xpFill = document.getElementById("xp-fill");
  const xpProgressbar = document.getElementById("xp-progressbar");
  const contactForm = document.getElementById("contact-form");
  const formFeedback = document.getElementById("form-feedback");
  const toastEl = document.getElementById("mc-toast");
  const toastIconEl = document.getElementById("mc-toast-icon");
  const toastHeadingEl = document.getElementById("mc-toast-heading");
  const toastTitleEl = document.getElementById("mc-toast-title");
  const ropePromptEl = document.getElementById("rope-prompt");
  const ropePromptText = document.getElementById("rope-prompt-text");
  const ropePromptBtn = document.getElementById("rope-prompt-btn");
  const projectsOverviewEl = document.getElementById("projects-overview");
  const projectsDetailsEl = document.getElementById("projects-details");
  const projectsStageTag = document.getElementById("projects-stage-tag");
  const grabRopeBtn = document.getElementById("grab-rope-btn");
  const leaveLoftBtn = document.getElementById("leave-loft-btn");
  const detailHubHint = document.getElementById("detail-hub-hint");
  const dirTabs = Array.from(document.querySelectorAll(".dir-tab"));
  const detailPanes = Array.from(document.querySelectorAll(".project-detail-pane"));
  const p2PlateBtn = document.getElementById("p2-plate-btn");
  const lightboxEl = document.getElementById("photo-lightbox");
  const lightboxCard = lightboxEl ? lightboxEl.querySelector(".lightbox-card") : null;
  const carouselHost = document.getElementById("circular-carousel-host");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxDots = document.getElementById("lightbox-dots");
  const lightboxClose = document.getElementById("lightbox-close");
  const lightboxPrev = document.getElementById("lightbox-prev");
  const lightboxNext = document.getElementById("lightbox-next");

  if (!window.THREE) {
    if (loaderEl) {
      loaderEl.innerHTML =
        '<div class="loader-box"><p class="pixel-text">3D ENGINE FAILED TO LOAD</p><p style="color:#b0bcc9;font-size:0.9rem;margin:0;text-align:center;">Check internet connection to load Three.js CDN.</p></div>';
    }
    return;
  }

  // Scene & Renderer
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const initialSky = new THREE.Color(VoxelWorld.STAGES[0].skyColor);
  scene.background = initialSky.clone();
  scene.fog = new THREE.FogExp2(initialSky.getHex(), 0.014);

  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / window.innerHeight,
    0.1,
    180
  );

  // Lighting
  const hemiLight = new THREE.HemisphereLight("#e3f4ff", "#253345", 0.82);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight("#fff6e3", 0.95);
  sunLight.position.set(12, 22, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 70;
  sunLight.shadow.camera.left = -22;
  sunLight.shadow.camera.right = 22;
  sunLight.shadow.camera.top = 22;
  sunLight.shadow.camera.bottom = -22;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Build Textures, World & Player
  const materials = VoxelTextures.createBlockLibrary();
  const world = VoxelWorld.buildWorld(scene, materials);
  const player = VoxelPlayer.createPlayer(materials);
  scene.add(player.group);

  // Scroll Anchor Calculation
  let anchors = [];
  let maxScroll = 1;

  function computeAnchors() {
    maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const total = sections.length;
    anchors = new Array(total).fill(0);
    anchors[0] = 0;
    anchors[total - 1] = maxScroll;

    for (let i = 1; i < total - 1; i++) {
      const sec = sections[i];
      const centeredTop = sec.offsetTop + sec.offsetHeight * 0.5 - window.innerHeight * 0.5;
      const minAllowed = anchors[i - 1] + 1;
      const maxAllowed = maxScroll - (total - 1 - i);
      anchors[i] = Math.max(minAllowed, Math.min(maxAllowed, centeredTop));
    }
  }

  function scrollYToProgress(scrollY) {
    const y = Math.max(0, Math.min(maxScroll, scrollY));
    const lastIdx = anchors.length - 1;
    if (y <= anchors[0]) return 0;
    if (y >= anchors[lastIdx]) return lastIdx;

    for (let i = 0; i < lastIdx; i++) {
      if (y <= anchors[i + 1]) {
        const span = Math.max(1, anchors[i + 1] - anchors[i]);
        return i + (y - anchors[i]) / span;
      }
    }
    return lastIdx;
  }

  function jumpToStage(stageIndex) {
    const clamped = Math.max(0, Math.min(anchors.length - 1, stageIndex));
    if (clamped !== 2 && loftMode !== "none") {
      exitLoftImmediately();
    }
    window.scrollTo({
      top: anchors[clamped],
      behavior: "smooth"
    });
  }

  // Event Bindings
  jumpTriggers.forEach((el) => {
    el.addEventListener("click", (e) => {
      const raw = el.dataset.jump !== undefined ? el.dataset.jump : el.dataset.nav;
      const idx = parseInt(raw, 10);
      if (!Number.isNaN(idx)) {
        e.preventDefault();
        jumpToStage(idx);
      }
    });
  });

  let activeStage = 0;

  if (prevBtn) {
    prevBtn.addEventListener("click", () => jumpToStage(activeStage - 1));
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => jumpToStage(activeStage + 1));
  }

  window.addEventListener("keydown", (e) => {
    if (lightboxEl && !lightboxEl.hidden) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
        return;
      }
      const inCarousel = carouselHost && carouselHost.contains(e.target);
      if ((e.key === "ArrowLeft" && !inCarousel) || e.key.toLowerCase() === "a") {
        e.preventDefault();
        stepLightbox(-1);
        return;
      }
      if ((e.key === "ArrowRight" && !inCarousel) || e.key.toLowerCase() === "d") {
        e.preventDefault();
        stepLightbox(1);
        return;
      }
      return;
    }

    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    const key = e.key.toLowerCase();
    if (key === "e") {
      if (loftMode === "floor2") {
        e.preventDefault();
        startClimbDown();
        return;
      }
      if (loftMode === "none" && Math.abs(currentProgress - 2) < 0.38) {
        e.preventDefault();
        startClimbUp();
        return;
      }
    }

    if (loftMode === "floor2") {
      if (key === "a" || e.key === "ArrowLeft") {
        e.preventDefault();
        goToLoftStation(1);
        return;
      }
      if (key === "w" || e.key === "ArrowUp") {
        e.preventDefault();
        if (loftStation === 2) {
          goToLoftStation("plate");
        } else {
          goToLoftStation(2);
        }
        return;
      }
      if (key === "d" || e.key === "ArrowRight") {
        e.preventDefault();
        goToLoftStation(3);
        return;
      }
      if (key === "s" || e.key === "ArrowDown") {
        e.preventDefault();
        if (loftStation === "plate") {
          goToLoftStation(2);
        } else {
          goToLoftStation(0);
        }
        return;
      }
    }

    if (e.key >= "1" && e.key <= "6") {
      jumpToStage(parseInt(e.key, 10) - 1);
    }
  });

  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (document.getElementById("sender-name").value || "Traveler").trim();
      formFeedback.textContent = `Signal sent, ${name}! (Demo form — wire up Formspree or your backend endpoint here.)`;
      contactForm.reset();
    });
  }

  // State for Smooth Animation
  let targetProgress = 0;
  let currentProgress = 0;
  let currentYaw = 0.25;
  const camPos = new THREE.Vector3(0, 5, 10);
  const camLook = new THREE.Vector3(0, 1, 0);
  const skyColorA = new THREE.Color();
  const skyColorB = new THREE.Color();

  // Projects 2nd-Floor & Rope State
  const loft = world.PROJECTS_LOFT;
  let loftMode = "none"; // "none" | "climbing_up" | "floor2" | "climbing_down"
  let loftStation = 0; // 0: hub, 1: Logic Gates, 2: Hour of AI, "plate": Pressure Plate, 3: Robotics
  let loftPos = { x: loft.floor1Center.x, y: loft.floor1Center.y, z: loft.floor1Center.z };
  let loftQueue = [];
  let loftClimbPhase = 0;
  let isPlatePressed = false;

  function updateProjectsLoftUI() {
    const inDetails = loftMode === "floor2" || loftMode === "climbing_up";
    if (projectsOverviewEl) projectsOverviewEl.hidden = inDetails;
    if (projectsDetailsEl) projectsDetailsEl.hidden = !inDetails;
    if (projectsStageTag) {
      projectsStageTag.textContent = inDetails
        ? "REDSTONE LOFT (2ND FLOOR) // 03"
        : "REDSTONE WORKSHOP // 03";
    }

    if (detailHubHint) {
      detailHubHint.hidden = loftStation !== 0;
    }

    const activePaneDir = loftStation === "plate" ? 2 : loftStation;

    dirTabs.forEach((tab) => {
      const dir = parseInt(tab.dataset.dir, 10);
      const isActive = dir === activePaneDir;
      tab.classList.toggle("active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    });

    detailPanes.forEach((pane) => {
      const dir = parseInt(pane.dataset.detail, 10);
      pane.hidden = dir !== activePaneDir;
    });

    computeAnchors();
  }

  function exitLoftImmediately() {
    closeLightbox(true);
    isPlatePressed = false;
    loftMode = "none";
    loftStation = 0;
    loftQueue = [];
    updateProjectsLoftUI();
  }

  function startClimbUp() {
    if (loftMode !== "none") return;
    if (Math.abs(targetProgress - 2) > 0.08) {
      jumpToStage(2);
    }
    const start = world.evaluatePath(currentProgress);
    loftPos = { x: start.x, y: start.y, z: start.z };
    loftMode = "climbing_up";
    loftStation = 0;
    isPlatePressed = false;
    loftQueue = [
      { x: loft.ropeBase.x, y: loft.ropeBase.y, z: loft.ropeBase.z, mode: "walk" },
      { x: loft.ropeTop.x, y: loft.ropeTop.y, z: loft.ropeTop.z, mode: "climb" },
      { x: loft.loftEntry.x, y: loft.loftEntry.y, z: loft.loftEntry.z, mode: "walk" },
      {
        x: loft.hub.x,
        y: loft.hub.y,
        z: loft.hub.z,
        mode: "walk",
        onDone: function () {
          loftMode = "floor2";
          updateProjectsLoftUI();
        }
      }
    ];
    updateProjectsLoftUI();
  }

  function startClimbDown() {
    if (loftMode !== "floor2" && loftMode !== "climbing_up") return;
    closeLightbox(true);
    isPlatePressed = false;
    loftMode = "climbing_down";
    loftStation = 0;
    loftQueue = [];
    if (loftPos.z < loft.stations[2].z - 0.3) {
      loftQueue.push({ x: loft.stations[2].x, y: loft.stations[2].y, z: loft.stations[2].z, mode: "walk" });
    }
    if (Math.hypot(loftPos.x - loft.hub.x, loftPos.z - loft.hub.z) > 0.2) {
      loftQueue.push({ x: loft.hub.x, y: loft.hub.y, z: loft.hub.z, mode: "walk" });
    }
    loftQueue.push(
      { x: loft.loftEntry.x, y: loft.loftEntry.y, z: loft.loftEntry.z, mode: "walk" },
      { x: loft.ropeTop.x, y: loft.ropeTop.y, z: loft.ropeTop.z, mode: "walk" },
      { x: loft.ropeBase.x, y: loft.ropeBase.y, z: loft.ropeBase.z, mode: "climb" },
      {
        x: loft.floor1Center.x,
        y: loft.floor1Center.y,
        z: loft.floor1Center.z,
        mode: "walk",
        onDone: function () {
          loftMode = "none";
          updateProjectsLoftUI();
        }
      }
    );
    updateProjectsLoftUI();
  }

  function goToLoftStation(dir) {
    if (loftMode !== "floor2") return;
    if (dir === loftStation && loftQueue.length === 0) return;
    if (dir !== "plate") {
      isPlatePressed = false;
    }
    loftStation = dir;
    loftQueue = [];

    const onPlateBridge = loftPos.z < loft.stations[2].z - 0.3;

    if (dir === "plate") {
      if (!onPlateBridge && Math.hypot(loftPos.x - loft.stations[2].x, loftPos.z - loft.stations[2].z) > 0.25) {
        if (Math.hypot(loftPos.x - loft.hub.x, loftPos.z - loft.hub.z) > 0.2) {
          loftQueue.push({ x: loft.hub.x, y: loft.hub.y, z: loft.hub.z, mode: "walk" });
        }
        loftQueue.push({ x: loft.stations[2].x, y: loft.stations[2].y, z: loft.stations[2].z, mode: "walk" });
      }
      loftQueue.push({
        x: loft.pressurePlate.x,
        y: loft.pressurePlate.y,
        z: loft.pressurePlate.z,
        mode: "walk",
        onDone: function () {
          isPlatePressed = true;
          openLightbox(0);
        }
      });
    } else {
      if (onPlateBridge) {
        loftQueue.push({ x: loft.stations[2].x, y: loft.stations[2].y, z: loft.stations[2].z, mode: "walk" });
      }
      if (dir !== 2 && Math.hypot(loftPos.x - loft.hub.x, loftPos.z - loft.hub.z) > 0.2) {
        loftQueue.push({ x: loft.hub.x, y: loft.hub.y, z: loft.hub.z, mode: "walk" });
      } else if (dir === 2 && !onPlateBridge && Math.hypot(loftPos.x - loft.hub.x, loftPos.z - loft.hub.z) > 0.2 && Math.abs(loftPos.x - loft.hub.x) > 0.25) {
        loftQueue.push({ x: loft.hub.x, y: loft.hub.y, z: loft.hub.z, mode: "walk" });
      }
      if (dir !== 0 && loft.stations[dir]) {
        const target = loft.stations[dir];
        loftQueue.push({ x: target.x, y: target.y, z: target.z, mode: "walk" });
      }
    }
    updateProjectsLoftUI();
  }

  // Project 2 Pressure-Plate Photo Viewer (React Bits CircularCarousel + GSAP modal)
  const PROJECT2_PHOTOS = [
    { src: "images/project2/memory-1.jpg", alt: "Students holding Hour of AI certificates", title: "Certificates", subtitle: "CS Education Week 2025" },
    { src: "images/project2/memory-2.jpg", alt: "Student practicing coding on laptop", title: "Hands-On Coding", subtitle: "Hour of AI" },
    { src: "images/project2/memory-3.jpg", alt: "Guiding students during Hour of AI", title: "Mentoring", subtitle: "Guiding Students" },
    { src: "images/project2/memory-4.jpg", alt: "Hour of AI team and coordinator", title: "The Team", subtitle: "Hour of AI" },
    { src: "images/project2/memory-5.jpg", alt: "Classroom session with students at laptops", title: "Computer Lab", subtitle: "Classroom Session" },
    { src: "images/project2/memory-6.jpg", alt: "Classroom group photo during Hour of AI", title: "Group Photo", subtitle: "Hour of AI" },
    { src: "images/project2/memory-7.jpg", alt: "Students collaborating at classroom computers", title: "Collaboration", subtitle: "Learning Together" }
  ];

  PROJECT2_PHOTOS.forEach((p) => {
    const pre = new Image();
    pre.src = p.src;
  });

  let lightboxIndex = 0;
  let carouselInstance = null;
  let modalTl = null;
  let reduceMotion = false;

  if (window.gsap && typeof window.gsap.matchMedia === "function") {
    const mm = window.gsap.matchMedia();
    mm.add(
      { reduce: "(prefers-reduced-motion: reduce)" },
      (ctx) => {
        reduceMotion = Boolean(ctx.conditions && ctx.conditions.reduce);
      }
    );
  }

  function animDur(seconds) {
    return reduceMotion ? 0 : seconds;
  }

  function updateLightboxMeta() {
    if (lightboxCaption) {
      lightboxCaption.textContent = `HOUR OF AI — ${lightboxIndex + 1} / ${PROJECT2_PHOTOS.length}`;
    }
    if (lightboxDots) {
      Array.from(lightboxDots.children).forEach((dot, idx) => {
        dot.classList.toggle("active", idx === lightboxIndex);
      });
    }
  }

  if (lightboxDots) {
    PROJECT2_PHOTOS.forEach((_, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "lightbox-dot";
      dot.setAttribute("aria-label", `Photo ${i + 1}`);
      dot.addEventListener("click", () => {
        lightboxIndex = i;
        updateLightboxMeta();
        if (carouselInstance) carouselInstance.focusIndex(i);
      });
      lightboxDots.appendChild(dot);
    });
  }

  function openLightbox(idx) {
    if (!lightboxEl || !carouselHost || PROJECT2_PHOTOS.length === 0) return;
    lightboxIndex = (idx + PROJECT2_PHOTOS.length) % PROJECT2_PHOTOS.length;

    if (modalTl) modalTl.kill();
    if (carouselInstance) {
      carouselInstance.destroy();
      carouselInstance = null;
    }

    lightboxEl.hidden = false;
    updateLightboxMeta();

    if (window.CircularCarousel) {
      carouselInstance = window.CircularCarousel.create(carouselHost, {
        items: PROJECT2_PHOTOS,
        preset: "cylinder",
        intro: "rise",
        cardWidth: 230,
        aspectRatio: 1.15,
        gap: 26,
        speed: 14,
        autoplay: "drift",
        draggable: true,
        focusOnClick: true,
        captions: true,
        fadeColor: "#0a0f15",
        wheelAnyAxis: true,
        onChange: function (activeIdx) {
          lightboxIndex = activeIdx;
          updateLightboxMeta();
        }
      });
      if (lightboxIndex !== 0) {
        carouselInstance.focusIndex(lightboxIndex);
      }
    }

    if (!window.gsap || !lightboxCard) return;

    modalTl = window.gsap.timeline({
      defaults: { ease: "power3.out" }
    });
    modalTl
      .fromTo(
        lightboxEl,
        { autoAlpha: 0 },
        { autoAlpha: 1, duration: animDur(0.28), ease: "power2.out" },
        0
      )
      .fromTo(
        lightboxCard,
        { y: 42, scale: 0.92, autoAlpha: 0 },
        {
          y: 0,
          scale: 1,
          autoAlpha: 1,
          duration: animDur(0.46),
          ease: "back.out(1.25)"
        },
        0.03
      );
  }

  function closeLightbox(skipStepBack) {
    if (!lightboxEl || lightboxEl.hidden) return;
    isPlatePressed = false;
    if (!skipStepBack && loftMode === "floor2" && loftStation === "plate") {
      goToLoftStation(2);
    }

    if (modalTl) modalTl.kill();

    const finishClose = () => {
      if (carouselInstance) {
        carouselInstance.destroy();
        carouselInstance = null;
      }
      lightboxEl.hidden = true;
      if (window.gsap && lightboxCard) {
        window.gsap.set([lightboxEl, lightboxCard], { clearProps: "all" });
      }
    };

    if (!window.gsap || !lightboxCard) {
      finishClose();
      return;
    }

    modalTl = window.gsap.timeline({ onComplete: finishClose });
    modalTl
      .to(
        lightboxCard,
        { y: 26, scale: 0.94, autoAlpha: 0, duration: animDur(0.24), ease: "power2.in" },
        0
      )
      .to(
        lightboxEl,
        { autoAlpha: 0, duration: animDur(0.22), ease: "power1.in" },
        "<0.04"
      );
  }

  function stepLightbox(delta) {
    if (carouselInstance) {
      carouselInstance.stepBy(delta);
    }
  }

  if (lightboxClose) lightboxClose.addEventListener("click", () => closeLightbox(false));
  if (lightboxPrev) lightboxPrev.addEventListener("click", () => stepLightbox(-1));
  if (lightboxNext) lightboxNext.addEventListener("click", () => stepLightbox(1));

  if (lightboxEl) {
    lightboxEl.addEventListener("click", (e) => {
      if (e.target === lightboxEl) closeLightbox(false);
    });
    lightboxEl.addEventListener(
      "wheel",
      (e) => {
        if (!lightboxEl.hidden) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
  }

  if (p2PlateBtn) {
    p2PlateBtn.addEventListener("click", () => {
      goToLoftStation("plate");
    });
  }

  if (grabRopeBtn) {
    grabRopeBtn.addEventListener("click", startClimbUp);
  }
  if (leaveLoftBtn) {
    leaveLoftBtn.addEventListener("click", startClimbDown);
  }
  if (ropePromptBtn) {
    ropePromptBtn.addEventListener("click", () => {
      if (loftMode === "floor2") startClimbDown();
      else if (loftMode === "none") startClimbUp();
    });
  }
  dirTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const dir = parseInt(tab.dataset.dir, 10);
      if (!Number.isNaN(dir)) goToLoftStation(dir);
    });
  });

  // Minecraft Advancement Toast Queue
  const STAGE_ACHIEVEMENTS = {
    0: {
      key: "nice-to-meet-you",
      heading: "Advancement Made!",
      title: "Nice to meet you?",
      iconClass: "icon-grass",
      isGoal: false
    },
    1: {
      key: "what-about-you",
      heading: "Advancement Made!",
      title: "What about you?",
      iconClass: "icon-oak",
      isGoal: false
    },
    3: {
      key: "diamonds-and-skills",
      heading: "Advancement Made!",
      title: "Diamonds!(and, some skills :D)",
      iconClass: "icon-diamond",
      isGoal: false
    },
    5: {
      key: "the-end",
      heading: "Goal Reached!",
      title: "The End?",
      iconClass: "icon-ender",
      isGoal: true
    }
  };

  const unlockedAchievements = new Set();
  const toastQueue = [];
  let toastActive = false;
  let toastTimer = null;

  function showNextToast() {
    if (!toastEl || toastActive || toastQueue.length === 0) return;
    const item = toastQueue.shift();
    toastActive = true;

    toastIconEl.className = `mc-toast-icon ${item.iconClass}`;
    toastHeadingEl.textContent = item.heading;
    toastTitleEl.textContent = item.title;
    toastEl.classList.toggle("is-goal", Boolean(item.isGoal));
    toastEl.classList.add("visible");

    const holdMs = toastQueue.length > 0 ? 2400 : 3500;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("visible");
      setTimeout(() => {
        toastActive = false;
        showNextToast();
      }, 380);
    }, holdMs);
  }

  function unlockAchievementForStage(stageIdx) {
    const ach = STAGE_ACHIEVEMENTS[stageIdx];
    if (!ach || unlockedAchievements.has(ach.key)) return;
    unlockedAchievements.add(ach.key);
    toastQueue.push(ach);
    showNextToast();
  }

  function updateHUD(progress) {
    const maxStage = VoxelWorld.STAGES.length - 1;
    const nearest = Math.max(0, Math.min(maxStage, Math.round(progress)));
    activeStage = nearest;
    const stageData = VoxelWorld.STAGES[nearest];

    sections.forEach((sec, i) => {
      sec.classList.toggle("is-current", i === nearest);
    });
    let isInInterests = false;
    if (normalInterestsSection) {
      const bounds = normalInterestsSection.getBoundingClientRect();
      isInInterests = bounds.top <= window.innerHeight * 0.55 && bounds.bottom >= window.innerHeight * 0.45;
    }
    menuStageLinks.forEach((link) => {
      link.classList.toggle("active", Number(link.dataset.nav) === nearest && !isInInterests);
    });
    if (menuInterestLink) {
      menuInterestLink.classList.toggle("active", document.body.classList.contains("normal-mode") && isInInterests);
    }

    if (biomeBadge) biomeBadge.textContent = stageData.biome;
    if (xpStageLabel) {
      xpStageLabel.textContent = `STAGE ${nearest + 1} / ${VoxelWorld.STAGES.length} — ${stageData.label}`;
    }

    const pct = Math.round((progress / maxStage) * 100);
    if (xpPercent) xpPercent.textContent = `${pct}%`;
    if (xpFill) xpFill.style.width = `${pct}%`;
    if (xpProgressbar) xpProgressbar.setAttribute("aria-valuenow", String(pct));

    if (prevBtn) prevBtn.disabled = nearest === 0;
    if (nextBtn) nextBtn.disabled = nearest === maxStage;

    if (ropePromptEl) {
      const nearProjects = Math.abs(progress - 2) < 0.35;
      const showPrompt = nearProjects && (loftMode === "none" || loftMode === "floor2");
      ropePromptEl.classList.toggle("visible", showPrompt);
      if (showPrompt) {
        if (loftMode === "floor2") {
          const plateHint =
            loftStation === 2 ? " &bull; <kbd>W</kbd> Pressure Plate" : "";
          ropePromptText.innerHTML =
            `<kbd>A</kbd>/<kbd>&larr;</kbd> 1 &bull; <kbd>W</kbd>/<kbd>&uarr;</kbd> 2 &bull; <kbd>D</kbd>/<kbd>&rarr;</kbd> 3${plateHint} &bull; <kbd>E</kbd> Down`;
          ropePromptBtn.textContent = "Climb Down [E]";
        } else {
          ropePromptText.innerHTML =
            "Press <kbd>E</kbd> to hold rope &amp; climb to 2nd Floor";
          ropePromptBtn.textContent = "Hold Rope [E]";
        }
      }
    }

    if (nearest === 0 || nearest === 1 || nearest === 3) {
      unlockAchievementForStage(nearest);
    }
    if (progress >= maxStage - 0.12) {
      unlockAchievementForStage(maxStage);
    }
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    computeAnchors();
    targetProgress = scrollYToProgress(window.scrollY);
  }

  window.addEventListener("resize", handleResize);
  window.addEventListener("load", handleResize);
  window.addEventListener(
    "scroll",
    () => {
      targetProgress = scrollYToProgress(window.scrollY);
      if (loftMode !== "none" && Math.abs(targetProgress - 2) > 0.38) {
        exitLoftImmediately();
      }
    },
    { passive: true }
  );

  // Initialize Anchors & Snap Player to Initial Scroll Position
  computeAnchors();
  targetProgress = scrollYToProgress(window.scrollY);
  currentProgress = targetProgress;
  updateHUD(currentProgress);

  const initialSample = world.evaluatePath(currentProgress);
  player.group.position.set(initialSample.x, initialSample.y, initialSample.z);
  camPos.set(initialSample.x + 1.8, initialSample.y + 4.2, initialSample.z + 9.2);
  camLook.set(initialSample.x - 1.8, initialSample.y + 1.1, initialSample.z);
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  // Hide loader smoothly once first frame is ready
  requestAnimationFrame(() => {
    if (loaderEl) loaderEl.classList.add("hidden");
  });

  // Render Loop
  let lastTime = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const elapsed = now / 1000;

    const prevProgress = currentProgress;
    currentProgress += (targetProgress - currentProgress) * Math.min(1, dt * 10);
    if (Math.abs(targetProgress - currentProgress) < 0.0002) {
      currentProgress = targetProgress;
    }

    const deltaProgress = currentProgress - prevProgress;
    const speed = Math.abs(deltaProgress) / Math.max(0.001, dt);

    let sample;
    let moveSpeed = 0;
    let isClimbing = false;
    let targetYaw = currentYaw;

    if (loftMode !== "none") {
      // Move through 2nd-floor / rope waypoints
      let wpDx = 0;
      let wpDz = 0;
      if (loftQueue.length > 0) {
        const wp = loftQueue[0];
        const dx = wp.x - loftPos.x;
        const dy = wp.y - loftPos.y;
        const dz = wp.z - loftPos.z;
        const dist = Math.hypot(dx, dy, dz);
        const stepSpeed = wp.mode === "climb" ? 3.8 : 5.4;
        const maxStep = stepSpeed * dt;

        if (wp.mode === "climb") {
          isClimbing = true;
          loftClimbPhase += dt * 11;
          targetYaw = Math.PI; // Face rope & 2nd floor while climbing
        } else {
          wpDx = dx;
          wpDz = dz;
          moveSpeed = 1.05;
        }

        if (dist <= maxStep) {
          loftPos.x = wp.x;
          loftPos.y = wp.y;
          loftPos.z = wp.z;
          loftQueue.shift();
          if (typeof wp.onDone === "function") wp.onDone();
        } else {
          loftPos.x += (dx / dist) * maxStep;
          loftPos.y += (dy / dist) * maxStep;
          loftPos.z += (dz / dist) * maxStep;
        }
      }

      sample = {
        x: loftPos.x,
        y: loftPos.y,
        z: loftPos.z,
        dx: wpDx,
        dz: wpDz,
        isAirborne: false,
        jumpBlend: 0
      };

      if (!isClimbing) {
        if (Math.hypot(wpDx, wpDz) > 0.01) {
          targetYaw = Math.atan2(wpDx, wpDz);
        } else {
          targetYaw = 0.25;
        }
      }
    } else {
      sample = world.evaluatePath(currentProgress);
      moveSpeed = Math.min(1.5, speed * 0.45);
      if (speed > 0.025) {
        const dirSign = deltaProgress >= 0 ? 1 : -1;
        targetYaw = Math.atan2(sample.dx * dirSign, sample.dz * dirSign);
      } else if (!sample.isAirborne) {
        // Face slightly toward viewer when resting on an island
        targetYaw = 0.28;
      }
    }

    player.group.position.set(sample.x, sample.y, sample.z);

    // Shortest-angle yaw interpolation
    let diff = targetYaw - currentYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    currentYaw += diff * Math.min(1, dt * 11);
    player.group.rotation.y = currentYaw;

    player.updatePose({
      isAirborne: sample.isAirborne,
      isClimbing: isClimbing,
      climbPhase: loftClimbPhase,
      moveSpeed: moveSpeed,
      time: elapsed,
      jumpBlend: sample.jumpBlend
    });

    // Camera framing: offset horizontally opposite the active UI card on desktop
    const isDesktop = window.innerWidth >= 920;
    const maxStage = VoxelWorld.STAGES.length - 1;
    const stageIdx = Math.floor(Math.min(maxStage - 0.0001, Math.max(0, currentProgress)));
    const stageFrac = currentProgress - stageIdx;

    const sideA = VoxelWorld.STAGES[stageIdx].cardSide === "left" ? -2.2 : 2.2;
    const sideB = VoxelWorld.STAGES[Math.min(maxStage, stageIdx + 1)].cardSide === "left" ? -2.2 : 2.2;
    const framingOffsetX = isDesktop ? THREE.MathUtils.lerp(sideA, sideB, stageFrac) : 0;
    const framingOffsetY = isDesktop ? 1.1 : 0.35;

    const onLoft = loftMode !== "none";
    const camAnchorX = onLoft ? THREE.MathUtils.lerp(loft.hub.x, sample.x, 0.45) : sample.x;
    const camAnchorY = sample.y;
    const camAnchorZ = onLoft ? THREE.MathUtils.lerp(loft.hub.z, sample.z, 0.45) : sample.z;

    const desiredCamPos = new THREE.Vector3(
      camAnchorX + framingOffsetX * 0.35 + (onLoft ? 1.0 : 1.6),
      camAnchorY + (onLoft ? (isDesktop ? 4.8 : 5.3) : (isDesktop ? 4.2 : 4.8)),
      camAnchorZ + (onLoft ? (isDesktop ? 11.6 : 12.6) : (isDesktop ? 9.4 : 10.6))
    );
    const desiredLook = new THREE.Vector3(
      camAnchorX + framingOffsetX,
      camAnchorY + framingOffsetY,
      camAnchorZ - 0.8
    );

    camPos.lerp(desiredCamPos, Math.min(1, dt * 6.5));
    camLook.lerp(desiredLook, Math.min(1, dt * 7.5));
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    // Keep shadow frustum centered near player
    sunLight.position.set(sample.x + 12, sample.y + 22, sample.z + 14);
    sunLight.target.position.set(sample.x, sample.y, sample.z);

    // Smooth Sky & Fog Biome Transitions
    skyColorA.set(VoxelWorld.STAGES[stageIdx].skyColor);
    skyColorB.set(VoxelWorld.STAGES[Math.min(maxStage, stageIdx + 1)].skyColor);
    skyColorA.lerp(skyColorB, stageFrac);
    scene.background.copy(skyColorA);
    scene.fog.color.copy(skyColorA);

    world.animateDecor(elapsed, isPlatePressed);
    updateHUD(currentProgress);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
