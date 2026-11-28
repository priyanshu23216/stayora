/* ==========================================================================
   Stayora Categories Showcase — Scroll-Spy Dock & Progressive Motion
   ========================================================================== */

(function initCategoriesMotion() {
    const root = document.querySelector(".categories-showcase");
    if (!root) return;

    const prefersReducedMotion =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dock = root.querySelector("[data-cat-dock]");
    const dockLinks = Array.from(root.querySelectorAll("[data-cat-link]"));
    const sections = Array.from(root.querySelectorAll("[data-cat-section]"));
    const revealEls = Array.from(root.querySelectorAll("[data-cat-reveal]"));

    const setActivePill = (sectionId) => {
        if (!sectionId) return;
        dockLinks.forEach((link) => {
            const isMatch = link.getAttribute("data-cat-link") === sectionId;
            link.classList.toggle("is-active", isMatch);
            if (isMatch) {
                link.setAttribute("aria-current", "true");
                if (dock && dock.scrollWidth > dock.clientWidth) {
                    link.scrollIntoView({
                        behavior: prefersReducedMotion ? "auto" : "smooth",
                        inline: "center",
                        block: "nearest",
                    });
                }
            } else {
                link.removeAttribute("aria-current");
            }
        });
    };

    // 1. Smooth anchor scrolling + instant active pill feedback
    dockLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            const targetId = link.getAttribute("data-cat-link");
            const targetEl = targetId ? document.getElementById(targetId) : null;
            if (!targetEl) return;

            event.preventDefault();
            setActivePill(targetId);

            targetEl.scrollIntoView({
                behavior: prefersReducedMotion ? "auto" : "smooth",
                block: "start",
            });

            if (history.replaceState) {
                history.replaceState(null, "", `#${targetId}`);
            }
        });
    });

    // 2. Scroll-spy active category sync
    if ("IntersectionObserver" in window && sections.length > 0) {
        const spyObserver = new IntersectionObserver(
            (entries) => {
                const visible = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

                if (visible.length > 0) {
                    const id = visible[0].target.getAttribute("data-cat-section");
                    setActivePill(id);
                }
            },
            {
                rootMargin: "-18% 0px -62% 0px",
                threshold: [0.05, 0.25, 0.5],
            }
        );

        sections.forEach((section) => spyObserver.observe(section));
    }

    // 3. Elevated shadow when floating dock sticks while scrolling
    if (dock) {
        const dockWrap = dock.parentElement;
        let rafPending = false;

        const updateStuckState = () => {
            rafPending = false;
            if (!dockWrap) return;
            const rect = dockWrap.getBoundingClientRect();
            dock.classList.toggle("is-stuck", rect.top <= 16);
        };

        window.addEventListener(
            "scroll",
            () => {
                if (rafPending) return;
                rafPending = true;
                window.requestAnimationFrame(updateStuckState);
            },
            { passive: true }
        );
        updateStuckState();
    }

    // 4. Progressive Apple-style section reveals (safe if reduced-motion or no IO)
    if (!prefersReducedMotion && "IntersectionObserver" in window && revealEls.length > 0) {
        root.classList.add("has-cat-motion");

        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add("is-revealed");
                    observer.unobserve(entry.target);
                });
            },
            {
                rootMargin: "0px 0px -8% 0px",
                threshold: 0.06,
            }
        );

        revealEls.forEach((el, index) => {
            if (index === 0) {
                // First category section reveals immediately above the fold
                el.classList.add("is-revealed");
            } else {
                revealObserver.observe(el);
            }
        });
    }
})();
