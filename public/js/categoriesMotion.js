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

    if (dock && "IntersectionObserver" in window) {
        const sentinel = document.createElement("div");
        sentinel.setAttribute("aria-hidden", "true");
        sentinel.style.cssText = "position:relative;height:1px;width:100%;pointer-events:none;";
        if (dock.parentElement) {
            dock.parentElement.insertBefore(sentinel, dock);
            const stickyObserver = new IntersectionObserver(
                (entries) => {
                    const entry = entries[0];
                    if (entry) {
                        dock.classList.toggle("is-stuck", !entry.isIntersecting);
                    }
                },
                { rootMargin: "-74px 0px 0px 0px", threshold: 0 }
            );
            stickyObserver.observe(sentinel);
        }
    }

    revealEls.forEach((el) => {
        el.classList.add("is-revealed");
    });
})();
