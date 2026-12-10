(function () {
  const menu = document.getElementById("site-menu");
  const panel = document.getElementById("site-menu-panel");
  const toggle = document.getElementById("menu-toggle");
  const toggleLabel = toggle ? toggle.querySelector(".sm-menu-toggle-label") : null;

  if (!menu || !panel || !toggle || !toggleLabel) return;

  const layers = Array.from(menu.querySelectorAll(".sm-menu-underlay"));
  const labels = Array.from(panel.querySelectorAll(".sm-menu-item-label"));
  const socialsTitle = panel.querySelector(".sm-menu-socials-title");
  const socialLinks = Array.from(panel.querySelectorAll(".sm-menu-social-links a"));
  const icon = toggle.querySelector(".sm-menu-icon");
  const gsap = window.gsap;
  let isOpen = false;
  let openTimeline = null;
  let closeTween = null;
  let iconTween = null;

  const animationTargets = [panel, ...layers, ...labels, ...socialLinks];
  if (socialsTitle) animationTargets.push(socialsTitle);
  if (icon) animationTargets.push(icon);

  if (gsap) {
    gsap.set([panel, ...layers], { xPercent: 100, autoAlpha: 0 });
    gsap.set(labels, { yPercent: 140, rotation: 10 });
    gsap.set(socialLinks, { y: 25, autoAlpha: 0 });
    if (socialsTitle) gsap.set(socialsTitle, { autoAlpha: 0 });
  }

  function openMenu() {
    isOpen = true;
    menu.classList.add("is-open");
    document.body.classList.add("menu-open");
    menu.setAttribute("aria-hidden", "false");
    panel.inert = false;
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close menu");
    toggleLabel.textContent = "Close";

    if (gsap) {
      openTimeline?.kill();
      closeTween?.kill();
      iconTween?.kill();
      gsap.killTweensOf(animationTargets);
      gsap.set([panel, ...layers], { autoAlpha: 1 });
      gsap.set(labels, { yPercent: 140, rotation: 10 });
      gsap.set(socialLinks, { y: 25, autoAlpha: 0 });
      if (socialsTitle) gsap.set(socialsTitle, { autoAlpha: 0 });

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set([panel, ...layers], { xPercent: 0 });
        gsap.set(labels, { yPercent: 0, rotation: 0 });
        gsap.set(socialLinks, { y: 0, autoAlpha: 1 });
        if (socialsTitle) gsap.set(socialsTitle, { autoAlpha: 1 });
        if (icon) gsap.set(icon, { rotation: 45 });
      } else {
        const timeline = gsap.timeline({
          onComplete: () => {
            openTimeline = null;
          }
        });
        openTimeline = timeline;
        layers.forEach((layer, index) => {
          timeline.to(layer, { xPercent: 0, duration: 0.5, ease: "power4.out" }, index * 0.07);
        });

        const panelStart = Math.max(0, (layers.length - 1) * 0.07 + 0.08);
        timeline.to(panel, { xPercent: 0, duration: 0.65, ease: "power4.out" }, panelStart);
        timeline.to(
          labels,
          { yPercent: 0, rotation: 0, duration: 0.85, ease: "power4.out", stagger: 0.08 },
          panelStart + 0.12
        );
        timeline.to(
          socialLinks,
          { y: 0, autoAlpha: 1, duration: 0.45, ease: "power3.out", stagger: 0.07 },
          panelStart + 0.35
        );
        if (socialsTitle) {
          timeline.to(socialsTitle, { autoAlpha: 1, duration: 0.35, ease: "power2.out" }, panelStart + 0.3);
        }
        if (icon) timeline.to(icon, { rotation: 45, duration: 0.45, ease: "power3.out" }, 0);
      }
    }

    const firstItem = panel.querySelector(".sm-menu-item");
    if (firstItem) firstItem.focus({ preventScroll: true });
  }

  function finishClose() {
    if (isOpen) return;
    menu.classList.remove("is-open");
    document.body.classList.remove("menu-open");
    menu.setAttribute("aria-hidden", "true");
    closeTween = null;
    openTimeline = null;
    iconTween = null;
    if (gsap) {
      gsap.set([panel, ...layers], { xPercent: 100, autoAlpha: 0 });
      gsap.set(labels, { yPercent: 140, rotation: 10 });
      gsap.set(socialLinks, { y: 25, autoAlpha: 0 });
      if (socialsTitle) gsap.set(socialsTitle, { autoAlpha: 0 });
      if (icon) gsap.set(icon, { rotation: 0 });
    }
  }

  function closeMenu(restoreFocus) {
    if (!isOpen) return;

    isOpen = false;
    if (restoreFocus) toggle.focus({ preventScroll: true });
    panel.inert = true;
    menu.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    toggleLabel.textContent = "Menu";

    if (!gsap || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishClose();
      return;
    }

    openTimeline?.kill();
    openTimeline = null;
    closeTween?.kill();
    iconTween?.kill();
    gsap.killTweensOf(animationTargets);
    closeTween = gsap.to([panel, ...layers], {
      xPercent: 100,
      autoAlpha: 0,
      duration: 0.34,
      ease: "power3.in",
      stagger: 0.04,
      onComplete: finishClose
    });
    if (icon) iconTween = gsap.to(icon, { rotation: 0, duration: 0.3, ease: "power2.inOut" });
  }

  toggle.addEventListener("click", () => {
    if (isOpen) closeMenu();
    else openMenu();
  });

  panel.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) closeMenu(true);
  });

  document.addEventListener("click", (event) => {
    if (isOpen && !panel.contains(event.target) && !toggle.contains(event.target)) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (isOpen && event.key === "Escape") {
      event.preventDefault();
      closeMenu(true);
    }
  });
})();
