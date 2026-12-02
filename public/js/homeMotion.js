document.addEventListener("DOMContentLoaded", () => {
    const prefersReduced =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    initStandardShowcase(prefersReduced);
    initDestinationFilterTabs();
    initExperienceSwitcher();
});

function initStandardShowcase(prefersReduced) {
    const frame = document.getElementById("standardShowcase");
    const track = document.getElementById("standardShowcaseTrack");
    if (!frame || !track) return;

    const slides = Array.from(track.querySelectorAll(".us-slide-item"));
    const captionEl = document.getElementById("standardShowcaseCaption");
    const eyebrowEl = document.getElementById("standardShowcaseEyebrow");
    const headlineEl = document.getElementById("standardShowcaseHeadline");
    const linkEl = document.getElementById("standardShowcaseLink");
    const counterEl = document.getElementById("standardShowcaseCounter");
    const prevBtn = document.getElementById("standardShowcasePrev");
    const nextBtn = document.getElementById("standardShowcaseNext");
    const dotsWrap = document.getElementById("standardShowcaseDots");
    const ticks = dotsWrap ? Array.from(dotsWrap.querySelectorAll(".us-slide-tick")) : [];

    const totalSlides = slides.length;
    if (totalSlides < 2) return;

    const INTERVAL_MS = 5000;
    const DISSOLVE_MS = 500;
    let currentIndex = 0;
    let isInView = true;
    let timerId = null;
    let settleTimerId = null;
    let captionTimerId = null;

    const formatCounter = (idx) =>
        `${String(idx + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`;

    const syncControls = (idx) => {
        if (counterEl) counterEl.textContent = formatCounter(idx);
        ticks.forEach((tick, i) => {
            const active = i === idx;
            tick.classList.toggle("is-active", active);
            tick.setAttribute("aria-selected", String(active));
        });
    };

    track.classList.add("is-cinema-ready");
    slides.forEach((slide, idx) => {
        slide.classList.remove("is-preparing", "is-active", "is-settled", "is-exiting");
        if (idx === 0) slide.classList.add("is-settled");
    });
    syncControls(0);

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
        }, prefersReduced ? 0 : 140);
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
        syncControls(nextIndex);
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
    ticks.forEach((tick) => {
        tick.addEventListener("click", () => {
            const idx = Number(tick.dataset.slide);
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

function initDestinationFilterTabs() {
    const tabList = document.getElementById("bmDestinationTabs");
    const grid = document.getElementById("bmFeatureGrid");
    if (!tabList || !grid) return;

    const buttons = Array.from(tabList.querySelectorAll(".us-seg-btn"));
    const cards = Array.from(grid.querySelectorAll(".us-place-card"));

    const applyFilter = (filterKey) => {
        grid.classList.toggle("is-filtered", filterKey !== "all");

        buttons.forEach((btn) => {
            const active = btn.dataset.filter === filterKey;
            btn.classList.toggle("is-selected", active);
            btn.setAttribute("aria-selected", String(active));
        });

        cards.forEach((card) => {
            const match = filterKey === "all" || card.dataset.atmosphere === filterKey;
            card.hidden = !match;
        });
    };

    buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
            applyFilter(btn.dataset.filter || "all");
        });
    });
}

function initExperienceSwitcher() {
    const tabList = document.getElementById("homeExperienceTabs");
    if (!tabList) return;

    const buttons = Array.from(tabList.querySelectorAll(".us-seg-btn"));
    const travelersPanel = document.getElementById("panel-travelers");
    const hostsPanel = document.getElementById("panel-hosts");
    if (buttons.length === 0 || !travelersPanel || !hostsPanel) return;

    const activateTab = (tabName) => {
        tabList.setAttribute("data-active", tabName);

        buttons.forEach((btn) => {
            const isSelected = btn.dataset.tab === tabName;
            btn.classList.toggle("is-selected", isSelected);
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
            activateTab(btn.dataset.tab || "travelers");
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
