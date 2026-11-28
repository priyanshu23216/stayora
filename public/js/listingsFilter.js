// Custom Apple macOS-style popover dropdowns for Listings Filter Bar
document.addEventListener("DOMContentLoaded", () => {
    const groups = Array.from(document.querySelectorAll(".filter-group[data-filter-select]"));
    if (groups.length === 0) return;

    const closeAll = (exceptGroup = null) => {
        for (const group of groups) {
            if (group === exceptGroup) continue;
            group.classList.remove("is-open");
            const trigger = group.querySelector(".apple-select-trigger");
            if (trigger) trigger.setAttribute("aria-expanded", "false");
            for (const opt of group.querySelectorAll(".apple-select-option.is-highlighted")) {
                opt.classList.remove("is-highlighted");
            }
        }
    };

    for (const group of groups) {
        const trigger = group.querySelector(".apple-select-trigger");
        const valueEl = group.querySelector(".apple-select-value");
        const hiddenInput = group.querySelector('input[type="hidden"]');
        const options = Array.from(group.querySelectorAll(".apple-select-option"));
        const searchInput = group.querySelector(".apple-menu-search-input");
        const emptyEl = group.querySelector(".apple-menu-empty");
        const menuEl = group.querySelector(".apple-select-menu");

        if (!trigger || !valueEl || !hiddenInput) continue;

        let highlightIndex = -1;

        const getVisibleOptions = () => options.filter((opt) => !opt.hidden);

        const setHighlight = (nextIndex) => {
            const visible = getVisibleOptions();
            for (const opt of options) opt.classList.remove("is-highlighted");
            if (visible.length === 0 || nextIndex < 0) {
                highlightIndex = -1;
                return;
            }
            highlightIndex = (nextIndex + visible.length) % visible.length;
            visible[highlightIndex].classList.add("is-highlighted");
            visible[highlightIndex].scrollIntoView({ block: "nearest" });
        };

        const selectOption = (opt) => {
            const val = opt.dataset.value || "";
            const label = opt.dataset.label || opt.textContent.trim();
            const changed = valueEl.textContent !== label;

            hiddenInput.value = val;
            valueEl.textContent = label;

            if (changed) {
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
        };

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

            if (willOpen && searchInput) {
                searchInput.value = "";
                filterMenuOptions();
                window.requestAnimationFrame(() => {
                    searchInput.focus({ preventScroll: true });
                });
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
});
