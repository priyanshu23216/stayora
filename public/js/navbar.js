document.addEventListener("DOMContentLoaded", () => {
    const navToggle = document.getElementById("navToggle");
    const navMenu = document.getElementById("navMenu");

    if (navToggle && navMenu) {
        const closeMenu = () => {
            navMenu.classList.remove("is-open");
            navToggle.setAttribute("aria-expanded", "false");
        };

        navToggle.addEventListener("click", () => {
            const isOpen = navMenu.classList.toggle("is-open");
            navToggle.setAttribute("aria-expanded", String(isOpen));
        });

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                closeMenu();
            }
        });

        document.addEventListener("click", (event) => {
            if (!navToggle.contains(event.target) && !navMenu.contains(event.target)) {
                closeMenu();
            }
        });
    }

    // Modern Apple-style flash notification — smooth post-paint entrance, hover-pause & gentle exit
    const flashToasts = Array.from(document.querySelectorAll(".flash-toast"));
    flashToasts.forEach((toast, idx) => {
        const closeBtn = toast.querySelector(".flash-close");
        let dismissed = false;
        let remainingMs = 5000;
        let startedAt = Date.now();
        let hideTimer = null;

        const dismissToast = () => {
            if (dismissed) return;
            dismissed = true;
            if (hideTimer) window.clearTimeout(hideTimer);
            toast.classList.remove("is-visible");
            toast.classList.add("is-hiding");
            window.setTimeout(() => {
                toast.remove();
            }, 360);
        };

        const scheduleHide = (delay) => {
            if (dismissed) return;
            startedAt = Date.now();
            hideTimer = window.setTimeout(dismissToast, Math.max(delay, 300));
        };

        // Wait for initial page paint to settle before gliding in (prevents frame-drop stutter on redirect)
        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
                window.setTimeout(() => {
                    if (!dismissed) {
                        toast.classList.add("is-visible");
                        scheduleHide(remainingMs);
                    }
                }, 40 + idx * 75);
            });
        });

        toast.addEventListener("pointerenter", () => {
            if (dismissed || !hideTimer) return;
            window.clearTimeout(hideTimer);
            hideTimer = null;
            remainingMs = Math.max(1200, remainingMs - (Date.now() - startedAt));
        });

        toast.addEventListener("pointerleave", () => {
            if (dismissed || hideTimer) return;
            scheduleHide(remainingMs);
        });

        if (closeBtn) {
            closeBtn.addEventListener("click", dismissToast);
        }
    });

    // Auto-open and scroll to targeted <details> FAQ item (e.g. /help#hosting-guide)
    const openTargetedFaq = () => {
        if (!window.location.hash) return;
        const targetId = decodeURIComponent(window.location.hash.slice(1));
        const targetEl = document.getElementById(targetId);
        if (targetEl && targetEl.tagName === "DETAILS") {
            targetEl.open = true;
            window.requestAnimationFrame(() => {
                targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
            });
        }
    };

    openTargetedFaq();
    window.addEventListener("hashchange", openTargetedFaq);

    // =========================================================================
    // Apple Liquid Glass — Interactive Cursor/Drag Caustic Glint & Sliding Pill
    // =========================================================================
    const glassSurfaces = document.querySelectorAll(".site-header, .filter-form");
    for (const surface of glassSurfaces) {
        const updatePointer = (event) => {
            const rect = surface.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            surface.style.setProperty("--gx", `${x}px`);
            surface.style.setProperty("--gy", `${y}px`);
            surface.style.setProperty("--g-opacity", "1");
        };

        surface.addEventListener("pointermove", updatePointer);
        surface.addEventListener("pointerenter", updatePointer);

        surface.addEventListener("pointerdown", (event) => {
            updatePointer(event);
            surface.classList.add("is-glass-dragging");
        });

        const releaseDrag = () => {
            surface.classList.remove("is-glass-dragging");
        };

        surface.addEventListener("pointerup", releaseDrag);
        surface.addEventListener("pointercancel", releaseDrag);
        surface.addEventListener("pointerleave", () => {
            releaseDrag();
            surface.style.setProperty("--g-opacity", "0");
        });
    }

    // Sliding Liquid Glass Water-Drop Pill inside Desktop Navbar Menu
    if (navMenu) {
        const pill = document.createElement("span");
        pill.className = "nav-liquid-pill";
        pill.setAttribute("aria-hidden", "true");
        navMenu.prepend(pill);

        const navItems = Array.from(navMenu.querySelectorAll("a, button"));

        const movePillTo = (target) => {
            if (window.innerWidth < 901) {
                pill.style.opacity = "0";
                return;
            }
            const menuRect = navMenu.getBoundingClientRect();
            const itemRect = target.getBoundingClientRect();
            pill.style.width = `${itemRect.width}px`;
            pill.style.height = `${itemRect.height}px`;
            pill.style.transform = `translate3d(${itemRect.left - menuRect.left}px, ${itemRect.top - menuRect.top}px, 0)`;
            pill.style.opacity = "1";
        };

        for (const item of navItems) {
            item.addEventListener("pointerenter", () => movePillTo(item));
            item.addEventListener("focus", () => movePillTo(item));
        }

        // Support dragging finger/mouse across navbar items like iOS 26 Liquid Glass tab bar
        let isMenuDragging = false;
        navMenu.addEventListener("pointerdown", () => {
            isMenuDragging = true;
        });
        window.addEventListener("pointerup", () => {
            isMenuDragging = false;
        });
        navMenu.addEventListener("pointermove", (event) => {
            if (!isMenuDragging || window.innerWidth < 901) return;
            const el = document.elementFromPoint(event.clientX, event.clientY);
            const hit = el ? el.closest("a, button") : null;
            if (hit && navMenu.contains(hit)) {
                movePillTo(hit);
            }
        });

        navMenu.addEventListener("pointerleave", () => {
            pill.style.opacity = "0";
        });
    }

    // =========================================================================
    // Apple Spotlight Destination Search Popover (Navbar)
    // =========================================================================
    const searchForm = document.getElementById("navSearchForm");
    const searchInput = document.getElementById("navSearchInput");
    const searchPopover = document.getElementById("navSearchPopover");

    if (searchForm && searchInput && searchPopover) {
        const items = Array.from(searchPopover.querySelectorAll(".nav-popover-item"));
        const kickerEl = document.getElementById("navPopoverKicker");
        const countEl = document.getElementById("navPopoverCount");
        const emptyEl = document.getElementById("navPopoverEmpty");
        const queryEl = document.getElementById("navPopoverQuery");
        let activeIndex = -1;

        const getVisibleItems = () => items.filter((item) => !item.hidden);

        const setActiveIndex = (nextIndex) => {
            const visible = getVisibleItems();
            for (const item of items) {
                item.classList.remove("is-active");
                item.setAttribute("aria-selected", "false");
            }
            if (visible.length === 0 || nextIndex < 0) {
                activeIndex = -1;
                return;
            }
            activeIndex = (nextIndex + visible.length) % visible.length;
            const current = visible[activeIndex];
            current.classList.add("is-active");
            current.setAttribute("aria-selected", "true");
            current.scrollIntoView({ block: "nearest" });
        };

        const filterCities = () => {
            const q = searchInput.value.trim().toLowerCase();
            let visibleCount = 0;

            for (const item of items) {
                const hay = item.dataset.search || "";
                const matches = q === "" || hay.includes(q);
                item.hidden = !matches;
                if (matches) visibleCount += 1;
            }

            if (kickerEl) {
                kickerEl.textContent = q ? "Matching Destinations" : "Popular Destinations";
            }
            if (countEl) {
                countEl.textContent = `${visibleCount} ${visibleCount === 1 ? "city" : "cities"}`;
            }
            if (emptyEl && queryEl) {
                emptyEl.hidden = visibleCount > 0;
                queryEl.textContent = searchInput.value.trim();
            }

            setActiveIndex(-1);
        };

        const openPopover = () => {
            const wasOpen = searchForm.classList.contains("is-open");
            filterCities();
            if (!wasOpen) {
                document.dispatchEvent(new CustomEvent("stayora:popover-open", { detail: { source: "navbar" } }));
                searchForm.classList.add("is-open");
                searchInput.setAttribute("aria-expanded", "true");
            }
        };

        const closePopover = () => {
            if (!searchForm.classList.contains("is-open")) return;
            searchForm.classList.remove("is-open");
            searchInput.setAttribute("aria-expanded", "false");
            setActiveIndex(-1);
        };

        document.addEventListener("stayora:popover-open", (event) => {
            if (event.detail && event.detail.source !== "navbar") {
                closePopover();
            }
        });

        searchInput.addEventListener("focus", openPopover);
        searchInput.addEventListener("click", openPopover);
        searchInput.addEventListener("input", () => {
            if (!searchForm.classList.contains("is-open")) {
                document.dispatchEvent(new CustomEvent("stayora:popover-open", { detail: { source: "navbar" } }));
                searchForm.classList.add("is-open");
                searchInput.setAttribute("aria-expanded", "true");
            }
            filterCities();
        });

        searchInput.addEventListener("keydown", (event) => {
            if (!searchForm.classList.contains("is-open")) {
                if (event.key === "ArrowDown") {
                    openPopover();
                    setActiveIndex(0);
                    event.preventDefault();
                }
                return;
            }

            if (event.key === "ArrowDown") {
                event.preventDefault();
                setActiveIndex(activeIndex + 1);
            } else if (event.key === "ArrowUp") {
                event.preventDefault();
                const visible = getVisibleItems();
                setActiveIndex(activeIndex <= 0 ? visible.length - 1 : activeIndex - 1);
            } else if (event.key === "Enter" && activeIndex >= 0) {
                const visible = getVisibleItems();
                if (visible[activeIndex]) {
                    event.preventDefault();
                    searchInput.value = visible[activeIndex].dataset.city || "";
                    closePopover();
                    searchForm.submit();
                }
            } else if (event.key === "Escape") {
                closePopover();
            }
        });

        for (const item of items) {
            item.addEventListener("click", () => {
                searchInput.value = item.dataset.city || "";
                closePopover();
                searchForm.submit();
            });
        }

        document.addEventListener("click", (event) => {
            if (!searchForm.contains(event.target)) {
                closePopover();
            }
        });
    }
});
