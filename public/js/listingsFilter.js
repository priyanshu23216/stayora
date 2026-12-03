document.addEventListener("DOMContentLoaded", () => {
    const groups = Array.from(document.querySelectorAll(".filter-group[data-filter-select]"));
    if (groups.length === 0) return;

    const filterFormEl = document.querySelector(".filter-form");
    let barLiquidPill = null;
    if (filterFormEl) {
        barLiquidPill = document.createElement("span");
        barLiquidPill.className = "filter-bar-liquid-pill";
        barLiquidPill.setAttribute("aria-hidden", "true");
        filterFormEl.prepend(barLiquidPill);
    }

    const moveBarPillTo = (triggerEl) => {
        if (!barLiquidPill || !filterFormEl || !triggerEl || window.innerWidth < 768) {
            if (barLiquidPill) barLiquidPill.style.opacity = "0";
            return;
        }
        const formRect = filterFormEl.getBoundingClientRect();
        const trigRect = triggerEl.getBoundingClientRect();
        if (trigRect.width === 0 || trigRect.height === 0) return;
        barLiquidPill.style.width = `${trigRect.width}px`;
        barLiquidPill.style.height = `${trigRect.height}px`;
        barLiquidPill.style.transform = `translate3d(${trigRect.left - formRect.left}px, ${trigRect.top - formRect.top}px, 0)`;
        barLiquidPill.style.opacity = "1";
    };

    const syncBarPillToOpen = () => {
        if (!barLiquidPill) return;
        const openTrigger = filterFormEl
            ? filterFormEl.querySelector(".filter-group.is-open .stayora-select-trigger")
            : null;
        if (openTrigger && window.innerWidth >= 768) {
            moveBarPillTo(openTrigger);
        } else {
            barLiquidPill.style.opacity = "0";
        }
    };

    if (filterFormEl) {
        filterFormEl.addEventListener("pointerleave", syncBarPillToOpen);
    }

    const groupControllers = [];
    const menuPillCleaners = [];

    const closeAll = (exceptGroup = null) => {
        for (const group of groups) {
            if (group === exceptGroup) continue;
            group.classList.remove("is-open");
            const trigger = group.querySelector(".stayora-select-trigger");
            if (trigger) trigger.setAttribute("aria-expanded", "false");
            for (const opt of group.querySelectorAll(".stayora-select-option.is-highlighted")) {
                opt.classList.remove("is-highlighted");
            }
        }
        for (const clearFn of menuPillCleaners) {
            clearFn(exceptGroup);
        }
        if (!exceptGroup) {
            syncBarPillToOpen();
        }
    };

    for (const group of groups) {
        const trigger = group.querySelector(".stayora-select-trigger");
        const valueEl = group.querySelector(".stayora-select-value");
        const hiddenInput = group.querySelector('input[type="hidden"]');
        const options = Array.from(group.querySelectorAll(".stayora-select-option"));
        const searchInput = group.querySelector(".stayora-menu-search-input");
        const emptyEl = group.querySelector(".stayora-menu-empty");
        const menuEl = group.querySelector(".stayora-select-menu");
        const scrollWrap = group.querySelector(".stayora-menu-scroll");

        if (!trigger || !valueEl || !hiddenInput) continue;

        let highlightIndex = -1;
        let activeMenuPillOpt = null;
        let menuPillStretchTimer = null;

        const pillHost = scrollWrap || menuEl;
        let menuLiquidPill = null;
        if (pillHost) {
            menuLiquidPill = document.createElement("span");
            menuLiquidPill.className = "stayora-menu-liquid-pill";
            menuLiquidPill.setAttribute("aria-hidden", "true");
            pillHost.prepend(menuLiquidPill);
        }

        const clearMenuPill = () => {
            if (!menuLiquidPill) return;
            menuLiquidPill.style.opacity = "0";
            menuLiquidPill.classList.remove("is-stretching");
            activeMenuPillOpt = null;
        };

        menuPillCleaners.push((exceptGroup) => {
            if (group !== exceptGroup) clearMenuPill();
        });

        const glideMenuPillTo = (target, stretch = true) => {
            if (!menuLiquidPill || !target || target.hidden) return;
            if (target.offsetWidth === 0 || target.offsetHeight === 0) return;

            const left = target.offsetLeft;
            const top = target.offsetTop;
            const changed = activeMenuPillOpt && activeMenuPillOpt !== target;
            activeMenuPillOpt = target;

            menuLiquidPill.style.width = `${target.offsetWidth}px`;
            menuLiquidPill.style.height = `${target.offsetHeight}px`;
            menuLiquidPill.style.opacity = "1";

            if (stretch && changed) {
                menuLiquidPill.classList.add("is-stretching");
                menuLiquidPill.style.transform = `translate3d(${left}px, ${top}px, 0) scaleY(1.06) scaleX(0.985)`;
                if (menuPillStretchTimer) window.clearTimeout(menuPillStretchTimer);
                menuPillStretchTimer = window.setTimeout(() => {
                    menuLiquidPill.classList.remove("is-stretching");
                    menuLiquidPill.style.transform = `translate3d(${left}px, ${top}px, 0) scale(1)`;
                    menuPillStretchTimer = null;
                }, 130);
            } else {
                menuLiquidPill.style.transform = `translate3d(${left}px, ${top}px, 0) scale(1)`;
            }
        };

        trigger.addEventListener("pointerenter", () => moveBarPillTo(trigger));
        trigger.addEventListener("focus", () => moveBarPillTo(trigger));

        if (menuEl) {
            menuEl.addEventListener("pointermove", (event) => {
                const rect = menuEl.getBoundingClientRect();
                menuEl.style.setProperty("--fmx", `${event.clientX - rect.left}px`);
                menuEl.style.setProperty("--fmy", `${event.clientY - rect.top}px`);
                menuEl.style.setProperty("--fm-opacity", "1");
            });

            menuEl.addEventListener("pointerleave", () => {
                menuEl.style.setProperty("--fm-opacity", "0");
                if (highlightIndex < 0) {
                    clearMenuPill();
                }
            });
        }

        const getVisibleOptions = () => options.filter((opt) => !opt.hidden);

        const setHighlight = (nextIndex) => {
            const visible = getVisibleOptions();
            for (const opt of options) opt.classList.remove("is-highlighted");
            if (visible.length === 0 || nextIndex < 0) {
                highlightIndex = -1;
                clearMenuPill();
                return;
            }
            highlightIndex = (nextIndex + visible.length) % visible.length;
            visible[highlightIndex].classList.add("is-highlighted");
            visible[highlightIndex].scrollIntoView({ block: "nearest" });
            glideMenuPillTo(visible[highlightIndex], true);
        };

        const selectOption = (opt, silent = false) => {
            const val = opt.dataset.value || "";
            const label = opt.dataset.label || opt.textContent.trim();
            const changed = valueEl.textContent !== label;

            hiddenInput.value = val;
            valueEl.textContent = label;

            if (changed && !silent) {
                valueEl.classList.remove("is-changing");
                void valueEl.offsetWidth;
                valueEl.classList.add("is-changing");
            }

            const isDefault = val === "" || val === "All Types" || val === "Any Price";
            if (hiddenInput.name !== "sort") {
                group.classList.toggle("has-active-filter", !isDefault);
            }

            for (const other of options) {
                const isSelected = other === opt;
                other.classList.toggle("is-selected", isSelected);
                other.setAttribute("aria-selected", String(isSelected));
            }

            group.classList.remove("is-open");
            trigger.setAttribute("aria-expanded", "false");
            setHighlight(-1);
            syncBarPillToOpen();
        };

        const syncFromValue = (targetVal) => {
            const normalized = (targetVal || "").toLowerCase();
            const match =
                options.find((opt) => (opt.dataset.value || "").toLowerCase() === normalized) ||
                options[0];
            if (match) {
                selectOption(match, true);
            }
        };

        groupControllers.push({ name: hiddenInput.name, syncFromValue });

        const filterMenuOptions = () => {
            if (!searchInput) return;
            const q = searchInput.value.trim().toLowerCase();
            let visibleCount = 0;

            for (const opt of options) {
                const hay = opt.dataset.search || (opt.dataset.label || "").toLowerCase();
                const show = q === "" || hay.includes(q);
                opt.hidden = !show;
                if (show) visibleCount += 1;
            }

            if (emptyEl) {
                emptyEl.hidden = visibleCount > 0;
            }
            setHighlight(-1);
        };

        const toggleMenu = () => {
            const willOpen = !group.classList.contains("is-open");
            closeAll(group);
            if (willOpen) {
                document.dispatchEvent(new CustomEvent("stayora:popover-open", { detail: { source: "listings" } }));
            }
            group.classList.toggle("is-open", willOpen);
            trigger.setAttribute("aria-expanded", String(willOpen));

            if (willOpen) {
                moveBarPillTo(trigger);
                if (searchInput) {
                    searchInput.value = "";
                    filterMenuOptions();
                    window.requestAnimationFrame(() => {
                        searchInput.focus({ preventScroll: true });
                    });
                }
            } else {
                clearMenuPill();
                syncBarPillToOpen();
            }
        };

        trigger.addEventListener("click", (event) => {
            event.stopPropagation();
            toggleMenu();
        });

        trigger.addEventListener("keydown", (event) => {
            const isOpen = group.classList.contains("is-open");
            if (event.key === "ArrowDown") {
                event.preventDefault();
                if (!isOpen) toggleMenu();
                if (!searchInput) setHighlight(highlightIndex + 1);
            } else if (event.key === "ArrowUp") {
                event.preventDefault();
                if (!isOpen) toggleMenu();
                if (!searchInput) {
                    const visible = getVisibleOptions();
                    setHighlight(highlightIndex <= 0 ? visible.length - 1 : highlightIndex - 1);
                }
            } else if (event.key === "Enter" && isOpen && !searchInput && highlightIndex >= 0) {
                const visible = getVisibleOptions();
                if (visible[highlightIndex]) {
                    event.preventDefault();
                    selectOption(visible[highlightIndex]);
                }
            } else if (event.key === "Escape" && isOpen) {
                closeAll();
            }
        });

        if (menuEl) {
            menuEl.addEventListener("click", (event) => {
                event.stopPropagation();
            });
        }

        if (searchInput) {
            searchInput.addEventListener("input", filterMenuOptions);
            searchInput.addEventListener("keydown", (event) => {
                if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setHighlight(highlightIndex + 1);
                } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    const visible = getVisibleOptions();
                    setHighlight(highlightIndex <= 0 ? visible.length - 1 : highlightIndex - 1);
                } else if (event.key === "Enter") {
                    const visible = getVisibleOptions();
                    const chosen = highlightIndex >= 0 ? visible[highlightIndex] : visible[0];
                    if (chosen) {
                        event.preventDefault();
                        selectOption(chosen);
                    }
                } else if (event.key === "Escape") {
                    closeAll();
                    trigger.focus();
                }
            });
        }

        for (const opt of options) {
            opt.addEventListener("pointerenter", () => glideMenuPillTo(opt, true));
            opt.addEventListener("focus", () => glideMenuPillTo(opt, false));
            opt.addEventListener("click", (event) => {
                event.stopPropagation();
                selectOption(opt);
            });
        }
    }

    document.addEventListener("stayora:popover-open", (event) => {
        if (event.detail && event.detail.source !== "listings") {
            closeAll();
        }
    });

    document.addEventListener("click", () => closeAll());

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeAll();
        }
    });

    const listingsSection = document.querySelector(".listings-section");
    const filterForm = document.querySelector(".filter-form");
    const applyBtn = filterForm ? filterForm.querySelector(".filter-btn") : null;
    const resetLink = filterForm ? filterForm.querySelector(".filter-reset") : null;
    let activeAbortController = null;

    function createSkeletonCard() {
        const card = document.createElement("article");
        card.className = "listing-skeleton-card";
        card.setAttribute("aria-hidden", "true");

        const media = document.createElement("div");
        media.className = "skeleton-media stayora-skeleton-block";
        const badge = document.createElement("span");
        badge.className = "skeleton-badge";
        media.appendChild(badge);

        const body = document.createElement("div");
        body.className = "skeleton-body";

        const title = document.createElement("div");
        title.className = "skeleton-title stayora-skeleton-block";

        const subtitle = document.createElement("div");
        subtitle.className = "skeleton-subtitle stayora-skeleton-block";

        const footer = document.createElement("div");
        footer.className = "skeleton-footer";

        const priceStack = document.createElement("div");
        priceStack.className = "skeleton-price-stack";

        const priceLabel = document.createElement("div");
        priceLabel.className = "skeleton-price-label stayora-skeleton-block";

        const priceVal = document.createElement("div");
        priceVal.className = "skeleton-price-val stayora-skeleton-block";

        priceStack.appendChild(priceLabel);
        priceStack.appendChild(priceVal);

        const pill = document.createElement("div");
        pill.className = "skeleton-pill-btn stayora-skeleton-block";

        footer.appendChild(priceStack);
        footer.appendChild(pill);

        body.appendChild(title);
        body.appendChild(subtitle);
        body.appendChild(footer);

        card.appendChild(media);
        card.appendChild(body);
        return card;
    }

    function renderSkeletonGrid() {
        if (!listingsSection) return;
        const currentGrid = listingsSection.querySelector(".listings-grid");
        const emptyState = listingsSection.querySelector(".no-listings");
        const existingCards = currentGrid ? currentGrid.querySelectorAll(".listing-card").length : 0;
        const skeletonCount = existingCards > 0 ? Math.min(8, Math.max(4, existingCards)) : 8;

        const skeletonGrid = document.createElement("div");
        skeletonGrid.className = "listings-grid is-skeleton-grid";
        skeletonGrid.setAttribute("aria-busy", "true");

        for (let i = 0; i < skeletonCount; i += 1) {
            skeletonGrid.appendChild(createSkeletonCard());
        }

        if (currentGrid) {
            currentGrid.replaceWith(skeletonGrid);
        } else if (emptyState) {
            emptyState.replaceWith(skeletonGrid);
        } else {
            listingsSection.appendChild(skeletonGrid);
        }
    }

    function syncFilterControlsFromUrl(urlString) {
        try {
            const parsed = new URL(urlString, window.location.origin);
            const params = parsed.searchParams;
            const defaults = {
                city: "",
                type: "All Types",
                price: "Any Price",
                sort: "Low to High",
            };
            groupControllers.forEach((ctrl) => {
                const value = params.get(ctrl.name);
                ctrl.syncFromValue(value !== null ? value : defaults[ctrl.name] || "");
            });
        } catch (err) {
        }
    }

    async function loadListingsWithSkeleton(targetUrl, options = {}) {
        const { pushState = true, fromApply = false, scrollTop = false } = options;
        const loader = window.StayoraLoading;

        if (activeAbortController) {
            activeAbortController.abort();
        }
        activeAbortController = new AbortController();
        const signal = activeAbortController.signal;

        closeAll();
        if (loader) loader.startProgress();
        if (fromApply && applyBtn && loader) {
            loader.setButtonLoading(applyBtn, "Searching...", "sm");
        }

        renderSkeletonGrid();

        if (scrollTop && listingsSection) {
            listingsSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }

        const startTime = performance.now();

        try {
            const response = await window.fetch(targetUrl, {
                method: "GET",
                credentials: "same-origin",
                headers: { "X-Requested-With": "StayoraSkeleton" },
                signal,
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const finalUrl = new URL(response.url, window.location.origin);
            if (finalUrl.origin !== window.location.origin || finalUrl.pathname !== "/listings") {
                window.location.href = response.url;
                return;
            }

            const html = await response.text();
            const elapsed = performance.now() - startTime;
            if (elapsed < 180) {
                await new Promise((resolve) => window.setTimeout(resolve, 180 - elapsed));
            }
            if (signal.aborted) return;

            const doc = new DOMParser().parseFromString(html, "text/html");
            const nextContent =
                doc.querySelector(".listings-section .listings-grid") ||
                doc.querySelector(".listings-section .no-listings");
            const currentContent =
                listingsSection.querySelector(".listings-grid") ||
                listingsSection.querySelector(".no-listings");

            if (!nextContent || !currentContent) {
                window.location.href = targetUrl;
                return;
            }

            currentContent.replaceWith(nextContent);

            const nextHeading = doc.querySelector(".listings-heading");
            const currentHeading = document.querySelector(".listings-heading");
            if (nextHeading && currentHeading) {
                currentHeading.textContent = nextHeading.textContent;
            }

            const nextPagination = doc.querySelector("nav.pagination");
            const currentPagination = document.querySelector("nav.pagination");
            if (nextPagination && currentPagination) {
                currentPagination.replaceWith(nextPagination);
            }

            if (doc.title) {
                document.title = doc.title;
            }

            if (pushState) {
                window.history.pushState({ stayoraListingsUrl: targetUrl }, "", targetUrl);
            }

            syncFilterControlsFromUrl(targetUrl);

            document.dispatchEvent(new CustomEvent("stayora:listings-updated"));

            if (loader) {
                loader.observeImages(listingsSection);
                loader.doneProgress();
                if (applyBtn) loader.clearButtonLoading(applyBtn);
            }
        } catch (err) {
            if (err && err.name === "AbortError") return;
            window.location.href = targetUrl;
        }
    }

    if (filterForm) {
        filterForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const params = new URLSearchParams(new FormData(filterForm));
            const targetUrl = `/listings?${params.toString()}`;
            loadListingsWithSkeleton(targetUrl, { pushState: true, fromApply: true, scrollTop: false });
        });
    }

    if (resetLink) {
        resetLink.dataset.stayoraAsync = "true";
        resetLink.addEventListener("click", (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            loadListingsWithSkeleton("/listings", { pushState: true, fromApply: false, scrollTop: false });
        });
    }

    document.addEventListener("click", (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest("nav.pagination a.pagination-btn, .no-listings a.view-more-btn");
        if (!link) return;
        const href = link.getAttribute("href");
        if (!href || !href.startsWith("/listings")) return;
        event.preventDefault();
        loadListingsWithSkeleton(href, { pushState: true, fromApply: false, scrollTop: true });
    });

    window.addEventListener("popstate", () => {
        if (window.location.pathname === "/listings") {
            const url = `${window.location.pathname}${window.location.search}`;
            loadListingsWithSkeleton(url, { pushState: false, fromApply: false, scrollTop: false });
        }
    });

    /* Magnetic pointer-follow & cursor sheen for every button on the listings page */
    const finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (finePointer && !reduceMotion && listingsSection) {
        const MAGNETIC_SELECTOR = [
            ".listings-section .filter-btn",
            ".listings-section .filter-reset",
            ".listings-section .listings-view-btn",
            ".listings-section .listing-explore-pill",
            ".listings-section .wishlist-card-btn",
            ".listings-section .view-more-btn",
            ".listings-section .recent-stays-clear",
            ".listings-section .listings-map-back-btn",
            ".listings-section .listings-map-browse-link",
            ".listings-section .listings-map-preview-cta",
            ".listings-section .listings-map-preview-heart",
            ".listings-section .listings-map-preview-close",
            "nav.pagination .pagination-btn",
        ].join(", ");

        let activeMagneticEl = null;

        const resetMagnetic = (el) => {
            if (!el) return;
            el.style.setProperty("--btn-tx", "0px");
            el.style.setProperty("--btn-ty", "0px");
        };

        document.addEventListener("pointermove", (event) => {
            if (event.target instanceof Element) {
                const card = event.target.closest(".listings-section .listing-card");
                if (card) {
                    const cardRect = card.getBoundingClientRect();
                    if (cardRect.width > 0 && cardRect.height > 0) {
                        card.style.setProperty("--card-mx", `${(event.clientX - cardRect.left).toFixed(1)}px`);
                        card.style.setProperty("--card-my", `${(event.clientY - cardRect.top).toFixed(1)}px`);
                    }
                }
            }

            const btn = event.target instanceof Element ? event.target.closest(MAGNETIC_SELECTOR) : null;
            if (activeMagneticEl && activeMagneticEl !== btn) {
                resetMagnetic(activeMagneticEl);
                activeMagneticEl = null;
            }
            if (!btn) return;
            activeMagneticEl = btn;
            const rect = btn.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;

            const relX = event.clientX - rect.left;
            const relY = event.clientY - rect.top;
            const normX = (relX / rect.width - 0.5) * 2;
            const normY = (relY / rect.height - 0.5) * 2;
            const strength = btn.classList.contains("wishlist-card-btn") ? 3.5 : 4;

            btn.style.setProperty("--btn-mx", `${relX.toFixed(1)}px`);
            btn.style.setProperty("--btn-my", `${relY.toFixed(1)}px`);
            btn.style.setProperty("--btn-tx", `${(normX * strength).toFixed(2)}px`);
            btn.style.setProperty("--btn-ty", `${(normY * strength * 0.7).toFixed(2)}px`);
        });

        document.addEventListener("pointerout", (event) => {
            if (!activeMagneticEl) return;
            const next = event.relatedTarget instanceof Element ? event.relatedTarget.closest(MAGNETIC_SELECTOR) : null;
            if (next !== activeMagneticEl) {
                resetMagnetic(activeMagneticEl);
                activeMagneticEl = null;
            }
        });
    }
});
