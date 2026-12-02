document.addEventListener("DOMContentLoaded", () => {

    initExperienceSwitcher();

    const prefersReduced =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    initStandardShowcase(prefersReduced);

    if (prefersReduced) return;

    initHeroInteractiveAurora();
    initHeroScrollDepth();
    initHomeScrollReveals();
    initBillboardParallax();
});

function initStandardShowcase(prefersReduced) {
    const frame = document.getElementById("standardShowcase");
    const track = document.getElementById("standardShowcaseTrack");
    if (!frame || !track) return;

    const slides = Array.from(track.querySelectorAll(".billboard-slide-item"));
    const captionEl = document.getElementById("standardShowcaseCaption");
    const eyebrowEl = document.getElementById("standardShowcaseEyebrow");
    const headlineEl = document.getElementById("standardShowcaseHeadline");
    const prevBtn = document.getElementById("standardShowcasePrev");
    const nextBtn = document.getElementById("standardShowcaseNext");
    const coverLink = document.getElementById("standardShowcaseLink");

    const totalSlides = slides.length;
    if (totalSlides < 2) return;

    const INTERVAL_MS = 4000;
    const DISSOLVE_MS = 1180;
    let currentIndex = 0;
    let isInView = true;
    let timerId = null;
    let settleTimerId = null;
    let captionTimerId = null;
    let controlsTimerId = null;
    let lastSwipeAt = 0;

    track.classList.add("is-cinema-ready");
    slides.forEach((slide, idx) => {
        slide.classList.remove("is-preparing", "is-active", "is-settled", "is-exiting", "is-drifting");
        if (idx === 0) {
            slide.classList.add("is-settled");
            if (!prefersReduced) {
                slide.classList.add("is-drifting");
            }
        }
    });

    const revealControlsTemporarily = () => {
        frame.classList.add("is-controls-visible");
        if (controlsTimerId) window.clearTimeout(controlsTimerId);
        controlsTimerId = window.setTimeout(() => {
            frame.classList.remove("is-controls-visible");
            controlsTimerId = null;
        }, 2200);
    };

    const updateCaption = (slideIndex) => {
        const slide = slides[slideIndex];
        if (!captionEl || !eyebrowEl || !headlineEl || !slide) return;

        if (captionTimerId) window.clearTimeout(captionTimerId);
        captionEl.classList.add("is-swapping");
        captionTimerId = window.setTimeout(() => {
            eyebrowEl.textContent = slide.dataset.eyebrow || "";
            headlineEl.textContent = slide.dataset.headline || "";
            captionEl.classList.remove("is-swapping");
        }, 200);
    };

    const stopAuto = () => {
        if (timerId) {
            window.clearInterval(timerId);
            timerId = null;
        }
    };

    const goToSlide = (targetIndex, resetAuto = false) => {
        const nextIndex = ((targetIndex % totalSlides) + totalSlides) % totalSlides;
        if (nextIndex === currentIndex) return;

        if (settleTimerId) {
            window.clearTimeout(settleTimerId);
            settleTimerId = null;
        }

        const outgoing = slides[currentIndex];
        const incoming = slides[nextIndex];

        slides.forEach((slide) => {
            if (slide !== outgoing && slide !== incoming) {
                slide.classList.remove("is-preparing", "is-active", "is-settled", "is-exiting", "is-drifting");
            }
        });

        outgoing.classList.remove("is-preparing", "is-active", "is-settled");
        outgoing.classList.add("is-exiting");

        incoming.classList.remove("is-active", "is-settled", "is-exiting", "is-drifting");
        incoming.classList.add("is-preparing");
        void incoming.offsetWidth;

        incoming.classList.remove("is-preparing");
        incoming.classList.add("is-active");
        if (!prefersReduced) {
            incoming.classList.add("is-drifting");
        }

        currentIndex = nextIndex;
        updateCaption(nextIndex);

        if (resetAuto) {
            startAuto();
        }

        settleTimerId = window.setTimeout(() => {
            outgoing.classList.remove("is-exiting", "is-drifting");
            incoming.classList.remove("is-active");
            incoming.classList.add("is-settled");
            settleTimerId = null;
        }, prefersReduced ? 40 : DISSOLVE_MS);
    };

    const startAuto = () => {
        if (prefersReduced || !isInView || document.hidden) {
            stopAuto();
            return;
        }
        if (timerId) window.clearInterval(timerId);
        timerId = window.setInterval(() => {
            goToSlide(currentIndex + 1, false);
        }, INTERVAL_MS);
    };

    if (prevBtn) {
        prevBtn.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            goToSlide(currentIndex - 1, true);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            goToSlide(currentIndex + 1, true);
        });
    }

    if (coverLink) {
        coverLink.addEventListener("click", (event) => {
            if (Date.now() - lastSwipeAt < 350) {
                event.preventDefault();
            }
        });
    }

    let touchStartX = 0;
    let touchStartY = 0;
    let touchDeltaX = 0;
    let isHorizontalSwipe = false;

    frame.addEventListener(
        "touchstart",
        (event) => {
            if (!event.touches || event.touches.length !== 1) return;
            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
            touchDeltaX = 0;
            isHorizontalSwipe = false;
            revealControlsTemporarily();
        },
        { passive: true }
    );

    frame.addEventListener(
        "touchmove",
        (event) => {
            if (!event.touches || event.touches.length !== 1) return;
            const dx = event.touches[0].clientX - touchStartX;
            const dy = event.touches[0].clientY - touchStartY;
            touchDeltaX = dx;
            if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                isHorizontalSwipe = true;
            }
        },
        { passive: true }
    );

    frame.addEventListener(
        "touchend",
        () => {
            if (isHorizontalSwipe && Math.abs(touchDeltaX) >= 36) {
                lastSwipeAt = Date.now();
                if (touchDeltaX < 0) {
                    goToSlide(currentIndex + 1, true);
                } else {
                    goToSlide(currentIndex - 1, true);
                }
                revealControlsTemporarily();
            }
            touchDeltaX = 0;
            isHorizontalSwipe = false;
        },
        { passive: true }
    );

    frame.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            goToSlide(currentIndex - 1, true);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            goToSlide(currentIndex + 1, true);
        }
    });

    if ("IntersectionObserver" in window) {
        const viewObserver = new IntersectionObserver(
            (entries) => {
                isInView = entries[0] ? entries[0].isIntersecting : true;
                if (isInView) startAuto();
                else stopAuto();
            },
            { threshold: 0.15 }
        );
        viewObserver.observe(frame);
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stopAuto();
        else startAuto();
    });

    startAuto();
}

function initExperienceSwitcher() {
    const tabList = document.getElementById("homeExperienceTabs");
    if (!tabList) return;

    const buttons = Array.from(tabList.querySelectorAll(".home-segment-btn"));
    const travelersPanel = document.getElementById("panel-travelers");
    const hostsPanel = document.getElementById("panel-hosts");
    if (buttons.length === 0 || !travelersPanel || !hostsPanel) return;

    const activateTab = (tabName) => {
        tabList.setAttribute("data-active", tabName);

        buttons.forEach((btn) => {
            const isSelected = btn.dataset.tab === tabName;
            btn.classList.toggle("is-active", isSelected);
            btn.setAttribute("aria-selected", String(isSelected));
        });

        const showTravelers = tabName === "travelers";
        travelersPanel.hidden = !showTravelers;
        travelersPanel.classList.toggle("is-active", showTravelers);

        hostsPanel.hidden = showTravelers;
        hostsPanel.classList.toggle("is-active", !showTravelers);
    };

    buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const targetTab = btn.dataset.tab || "travelers";
            activateTab(targetTab);
        });
    });

    tabList.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const current = tabList.getAttribute("data-active") || "travelers";
        const nextTab = current === "travelers" ? "hosts" : "travelers";
        activateTab(nextTab);
        const nextBtn = buttons.find((b) => b.dataset.tab === nextTab);
        if (nextBtn) nextBtn.focus();
    });
}

function initHeroInteractiveAurora() {
    const hero = document.getElementById("homeHero");
    if (!hero) return;

    const canHover =
        window.matchMedia &&
        window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!canHover) return;

    let targetX = 50;
    let targetY = 36;
    let currentX = 50;
    let currentY = 36;
    let rafId = null;

    const tick = () => {
        currentX += (targetX - currentX) * 0.1;
        currentY += (targetY - currentY) * 0.1;

        hero.style.setProperty("--hero-x", `${currentX.toFixed(2)}%`);
        hero.style.setProperty("--hero-y", `${currentY.toFixed(2)}%`);

        const dx = Math.abs(targetX - currentX);
        const dy = Math.abs(targetY - currentY);
        if (dx > 0.08 || dy > 0.08) {
            rafId = window.requestAnimationFrame(tick);
        } else {
            rafId = null;
        }
    };

    const scheduleTick = () => {
        if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    hero.addEventListener("pointermove", (event) => {
        const rect = hero.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        targetX = Math.max(10, Math.min(90, ((event.clientX - rect.left) / rect.width) * 100));
        targetY = Math.max(10, Math.min(85, ((event.clientY - rect.top) / rect.height) * 100));
        scheduleTick();
    });

    hero.addEventListener("pointerleave", () => {
        targetX = 50;
        targetY = 36;
        scheduleTick();
    });
}

function initHeroScrollDepth() {
    const hero = document.getElementById("homeHero");
    if (!hero) return;

    const scrollCue = hero.querySelector(".hero-scroll-cue");
    let rafId = null;

    const updateHeroDepth = () => {
        rafId = null;
        const scrollY = window.scrollY || 0;
        const heroHeight = hero.offsetHeight || 640;

        if (scrollCue) {
            scrollCue.classList.toggle("is-hidden", scrollY > 50);
        }

        const progress = Math.max(0, Math.min(1, scrollY / (heroHeight * 0.85)));
        const liftPx = (progress * -34).toFixed(2);
        const scale = (1 - progress * 0.065).toFixed(4);
        const opacity = (1 - progress * 0.85).toFixed(3);

        hero.style.setProperty("--hero-scroll-y", `${liftPx}px`);
        hero.style.setProperty("--hero-scroll-scale", scale);
        hero.style.setProperty("--hero-scroll-opacity", opacity);
    };

    const requestUpdate = () => {
        if (rafId === null) {
            rafId = window.requestAnimationFrame(updateHeroDepth);
        }
    };

    updateHeroDepth();
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
}

function initHomeScrollReveals() {
    const revealSelectors = [
        ".stayora-metric-cell",
        ".billboard-copy",
        ".billboard-stage",
        ".promo-tile",
        ".apple-spaces-head",
        ".space-photo-card",
        "#panel-travelers .vision-col",
        ".founder-inner",
    ];

    const targets = Array.from(document.querySelectorAll(revealSelectors.join(", ")));

    const assignStagger = (selector, stepMs) => {
        const items = document.querySelectorAll(selector);
        items.forEach((el, idx) => {
            el.style.setProperty("--reveal-delay", `${idx * stepMs}ms`);
        });
    };

    assignStagger(".stayora-metric-cell", 55);
    assignStagger(".promo-tile", 75);
    assignStagger(".space-photo-card", 60);
    assignStagger("#panel-travelers .vision-col", 80);

    const viewportH = window.innerHeight || document.documentElement.clientHeight;
    const toObserve = [];

    for (const el of targets) {
        const rect = el.getBoundingClientRect();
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
}

function initBillboardParallax() {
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

            const centerOffset =
                (rect.top + rect.height * 0.5 - vh * 0.5) / (vh * 0.5 + rect.height * 0.5);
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
}
