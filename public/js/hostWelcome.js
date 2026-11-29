document.addEventListener("DOMContentLoaded", () => {
    const modal = document.getElementById("hostWelcomeModal");
    const closeBtn = document.getElementById("hostWelcomeCloseBtn");
    const exploreBtn = document.getElementById("hostWelcomeExploreBtn");
    const startBtn = document.getElementById("hostWelcomeStartBtn");

    if (!modal) {
        return;
    }

    let closeTimerId = null;

    function lockBodyScroll() {
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        if (scrollbarWidth > 0) {
            document.body.style.paddingRight = `${scrollbarWidth}px`;
        }
        document.body.classList.add("apple-modal-open");
    }

    function unlockBodyScroll() {
        document.body.classList.remove("apple-modal-open");
        document.body.style.paddingRight = "";
    }

    function closeModal() {
        if (modal.hidden) return;
        modal.classList.remove("is-open");

        closeTimerId = window.setTimeout(() => {
            closeTimerId = null;
            if (!modal.classList.contains("is-open")) {
                modal.hidden = true;
                unlockBodyScroll();
            }
        }, 230);
    }

    // Smooth entrance on load with forced reflow so spring animation always plays
    if (closeTimerId) {
        window.clearTimeout(closeTimerId);
    }
    modal.hidden = false;
    lockBodyScroll();
    void modal.offsetWidth;

    window.requestAnimationFrame(() => {
        modal.classList.add("is-open");
        if (startBtn) {
            startBtn.focus({ preventScroll: true });
        }
    });

    if (closeBtn) {
        closeBtn.addEventListener("click", closeModal);
    }
    if (exploreBtn) {
        exploreBtn.addEventListener("click", closeModal);
    }

    modal.addEventListener("click", (event) => {
        if (event.target === modal) {
            closeModal();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (modal.hidden) return;

        if (event.key === "Escape") {
            closeModal();
            return;
        }

        if (event.key === "Tab") {
            const focusables = modal.querySelectorAll(
                'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
            );
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];

            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        }
    });
});
