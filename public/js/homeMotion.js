document.addEventListener("DOMContentLoaded", () => {
    const prefersReduced =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    initStandardShowcase(prefersReduced);
    initDestinationFilterChips();
    initExperienceSwitcher();
});

function initStandardShowcase(prefersReduced) {
    const frame = document.getElementById("standardShowcase");
    const track = document.getElementById("standardShowcaseTrack");
    if (!frame || !track) return;

    const slides = Array.from(track.querySelectorAll(".ap-slide-item"));
    const captionEl = document.getElementById("standardShowcaseCaption");
    const eyebrowEl = document.getElementById("standardShowcaseEyebrow");
    const headlineEl = document.getElementById("standardShowcaseHeadline");
    const linkEl = document.getElementById("standardShowcaseLink");
    const prevBtn = document.getElementById("standardShowcasePrev");
    const nextBtn = document.getElementById("standardShowcaseNext");
    const dotsWrap = document.getElementById("standardShowcaseDots");
    const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll(".ap-stage-dot")) : [];

    const totalSlides = slides.length;
    if (totalSlides < 2) return;

    const INTERVAL_MS = 4600;
    const DISSOLVE_MS = 720;
    let currentIndex = 0;
    let isInView = true;
    let timerId = null;
    let settleTimerId = null;
    let captionTimerId = null;

    const syncDots = (idx) => {
        dots.forEach((dot, i) => {
            const active = i === idx;
            dot.classList.toggle("is-active", active);
            dot.setAttribute("aria-selected", String(active));
        });
    };

    track.classList.add("is-cinema-ready");
    slides.forEach((slide, idx) => {
        slide.classList.remove("is-preparing", "is-active", "is-settled", "is-exiting");
        if (idx === 0) slide.classList.add("is-settled");
    });
    syncDots(0);

    const updateCaption = (slideIndex) => {
        const slide = slides[slideIndex];
        if (!captionEl || !slide) return;

        if (captionTimerId) window.clearTimeout(captionTimerId);
        captionEl.classList.add("is-swapping");

        captionTimerId = window.setTimeout(() => {
            if (eyebrowEl) eyebrowEl.textContent = slide.dataset.eyebrow || "";
            if (headlineEl) headlineEl.textContent = slide.dataset.headline || "";
            if (linkEl && slide.dataset.href) linkEl.setAttribute("href", slide.dataset.href);
            captionEl.classList.remove("is-swapping");
        }, prefersReduced ? 0 : 160);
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
                slide.classList.remove("is-preparing", "is-active", "is-settled", "is-exiting");
            }
        });

        outgoing.classList.remove("is-preparing", "is-active", "is-settled");
        outgoing.classList.add("is-exiting");

        incoming.classList.remove("is-active", "is-settled", "is-exiting");
        incoming.classList.add("is-preparing");
        void incoming.offsetWidth;

        incoming.classList.remove("is-preparing");
        incoming.classList.add("is-active");

        currentIndex = nextIndex;
        syncDots(nextIndex);
        updateCaption(nextIndex);

        if (resetAuto) startAuto();

        settleTimerId = window.setTimeout(() => {
            outgoing.classList.remove("is-exiting");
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

    if (prevBtn) prevBtn.addEventListener("click", () => goToSlide(currentIndex - 1, true));
    if (nextBtn) nextBtn.addEventListener("click", () => goToSlide(currentIndex + 1, true));
    dots.forEach((dot) => {
        dot.addEventListener("click", () => {
            const idx = Number(dot.dataset.slide);
            if (!Number.isNaN(idx)) goToSlide(idx, true);
        });
    });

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
                goToSlide(touchDeltaX < 0 ? currentIndex + 1 : currentIndex - 1, true);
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

function initDestinationFilterChips() {
    const tabList = document.getElementById("bmDestinationTabs");
    const grid = document.getElementById("bmFeatureGrid");
    if (!tabList || !grid) return;

    const chips = Array.from(tabList.querySelectorAll(".ap-option-chip"));
    const cards = Array.from(grid.querySelectorAll(".ap-utility-card"));

    const applyFilter = (filterKey) => {
        chips.forEach((chip) => {
            const active = chip.dataset.filter === filterKey;
            chip.classList.toggle("is-selected", active);
            chip.setAttribute("aria-selected", String(active));
        });

        cards.forEach((card) => {
            const match = filterKey === "all" || card.dataset.atmosphere === filterKey;
            card.hidden = !match;
        });
    };

    chips.forEach((chip) => {
        chip.addEventListener("click", () => {
            applyFilter(chip.dataset.filter || "all");
        });
    });
}

function initExperienceSwitcher() {
    const tabList = document.getElementById("homeExperienceTabs");
    if (!tabList) return;

    const chips = Array.from(tabList.querySelectorAll(".ap-option-chip"));
    const travelersPanel = document.getElementById("panel-travelers");
    const hostsPanel = document.getElementById("panel-hosts");
    if (chips.length === 0 || !travelersPanel || !hostsPanel) return;

    const activateTab = (tabName) => {
        tabList.setAttribute("data-active", tabName);

        chips.forEach((chip) => {
            const isSelected = chip.dataset.tab === tabName;
            chip.classList.toggle("is-selected", isSelected);
            chip.setAttribute("aria-selected", String(isSelected));
        });

        const showTravelers = tabName === "travelers";
        travelersPanel.hidden = !showTravelers;
        travelersPanel.classList.toggle("is-active", showTravelers);

        hostsPanel.hidden = showTravelers;
        hostsPanel.classList.toggle("is-active", !showTravelers);
    };

    chips.forEach((chip) => {
        chip.addEventListener("click", () => {
            activateTab(chip.dataset.tab || "travelers");
        });
    });

    tabList.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const current = tabList.getAttribute("data-active") || "travelers";
        const nextTab = current === "travelers" ? "hosts" : "travelers";
        activateTab(nextTab);
        const nextChip = chips.find((c) => c.dataset.tab === nextTab);
        if (nextChip) nextChip.focus();
    });
}
