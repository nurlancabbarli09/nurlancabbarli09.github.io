(function () {
  const modeToggle = document.getElementById("mode-toggle");
  if (!modeToggle) return;

  if (!window.gsap || !window.ScrollTrigger) {
    console.error("Normal Mode animations require GSAP and ScrollTrigger.");
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  let animationContext = null;

  function animateNormalModeContent() {
    if (animationContext || !document.body.classList.contains("normal-mode")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    animationContext = gsap.context(() => {
      const cards = gsap.utils.toArray(
        ".normal-mode .stage-section .voxel-card, .normal-mode .normal-interests-section .voxel-card"
      );

      cards.forEach((card) => {
        const targets = Array.from(card.children).filter(
          (child) => !child.hidden && getComputedStyle(child).display !== "none"
        );
        if (!targets.length) return;

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: card,
            start: "top 90%",
            once: true
          }
        });

        timeline.fromTo(
          targets,
          { y: 60, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: "power3.out",
            stagger: 0.08,
            clearProps: "transform,opacity"
          }
        );
      });
    });

    ScrollTrigger.refresh();
  }

  function resetNormalModeContent() {
    if (!animationContext) return;
    animationContext.revert();
    animationContext = null;
  }

  modeToggle.addEventListener("click", () => {
    if (document.body.classList.contains("normal-mode")) {
      requestAnimationFrame(animateNormalModeContent);
    } else {
      resetNormalModeContent();
    }
  });

  if (document.body.classList.contains("normal-mode")) {
    requestAnimationFrame(animateNormalModeContent);
  }
})();
