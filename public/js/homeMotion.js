// Apple.com-style Smooth Compositor-Only Scroll Reveal & Subtle Photo Parallax (Stayora Home)
document.addEventListener("DOMContentLoaded", () => {
    const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    // 1. Progressive Scroll-Reveal Choreography (transform + opacity only, 120fps GPU)
    const revealSelectors = [
        ".billboard-copy",
        ".billboard-stage",
        ".promo-tile",
        ".space-photo-card",
        ".vision-col",
        ".founder-inner",
    ];

    const targets = Array.from(document.querySelectorAll(revealSelectors.join(", ")));

    // Assign tasteful stagger delays for sibling grids
    const assignStagger = (selector, stepMs) => {
        const items = document.querySelectorAll(selector);
        items.forEach((el, idx) => {
            el.style.setProperty("--reveal-delay", `${idx * stepMs}ms`);
        });
    };

    assignStagger(".promo-tile", 75);
    assignStagger(".space-photo-card", 65);
    assignStagger(".vision-col", 85);

    const viewportH = window.innerHeight || document.documentElement.clientHeight;
    const toObserve = [];

    for (const el of targets) {
        const rect = el.getBoundingClientRect();
        // Only hide elements below the initial fold so above-the-fold never flickers
        if (rect.top > viewportH * 0.92) {
            el.classList.add("apple-reveal");
            toObserve.push(el);
        }
    }

    if ("IntersectionObserver" in window && toObserve.length > 0) {
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-revealed");
                        observer.unobserve(entry.target);
                    }
                }
            },
            {
                threshold: 0.08,
                rootMargin: "0px 0px -48px 0px",
            }
        );

        for (const el of toObserve) {
            observer.observe(el);
        }
    } else {
        for (const el of toObserve) {
            el.classList.add("is-revealed");
        }
    }

    // 2. Subtle Apple Billboard Photo Parallax (Desktop only, rAF-throttled via CSS custom property)
    const parallaxFrames = Array.from(document.querySelectorAll(".billboard-media-frame"));
    if (parallaxFrames.length === 0) return;

    let rafId = null;

    const updateParallax = () => {
        rafId = null;
        if (window.innerWidth < 768) {
            for (const frame of parallaxFrames) {
                frame.style.setProperty("--parallax-y", "0px");
            }
            return;
        }

        const vh = window.innerHeight || document.documentElement.clientHeight;
        for (const frame of parallaxFrames) {
            const rect = frame.getBoundingClientRect();
            if (rect.bottom < -60 || rect.top > vh + 60) continue;

            // Progress from -1 (entering bottom) to +1 (exiting top)
            const centerOffset = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh * 0.5 + rect.height * 0.5);
            const clamped = Math.max(-1, Math.min(1, centerOffset));
            const shiftPx = (clamped * -18).toFixed(2);
            frame.style.setProperty("--parallax-y", `${shiftPx}px`);
        }
    };

    const requestParallax = () => {
        if (rafId === null) {
            rafId = window.requestAnimationFrame(updateParallax);
        }
    };

    updateParallax();
    window.addEventListener("scroll", requestParallax, { passive: true });
    window.addEventListener("resize", requestParallax, { passive: true });
});
