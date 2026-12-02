(function () {
    function getMetaContent(name) {
        const el = document.querySelector(`meta[name="${name}"]`);
        return el ? el.getAttribute("content") || "" : "";
    }

    function syncButtonState(btn, saved) {
        btn.classList.toggle("is-saved", saved);
        btn.setAttribute("aria-pressed", String(saved));

        const labelEl = btn.querySelector(".wishlist-btn-label");
        if (labelEl) {
            labelEl.textContent = saved ? "Saved" : "Save";
        }

        const title = btn.dataset.propertyTitle || "stay";
        btn.setAttribute(
            "aria-label",
            saved ? `Remove ${title} from saved stays` : `Save ${title} to wishlist`
        );
    }

    function triggerPop(btn) {
        btn.classList.remove("is-heart-pop");
        void btn.offsetWidth;
        btn.classList.add("is-heart-pop");
    }

    function updateWishlistPageAfterRemoval(card) {
        if (!card) return;
        card.classList.add("is-removing");
        window.setTimeout(() => {
            card.remove();
            const grid = document.getElementById("wishlistGrid");
            const countEl = document.getElementById("wishlistCount");
            const emptyEl = document.getElementById("wishlistEmptyState");
            const remaining = grid ? grid.querySelectorAll(".wishlist-item-card").length : 0;

            if (countEl) {
                countEl.textContent = `${remaining} ${remaining === 1 ? "stay" : "stays"} saved`;
            }
            if (remaining === 0) {
                if (grid) grid.remove();
                if (emptyEl) emptyEl.hidden = false;
            }
        }, 260);
    }

    document.addEventListener("click", async (event) => {
        const btn = event.target.closest("button[data-wishlist-btn]");
        if (!btn) return;

        event.preventDefault();
        event.stopPropagation();

        const isAuth = getMetaContent("stayora-auth") === "1";
        if (!isAuth) {
            window.location.href = "/authenticate/login";
            return;
        }

        if (btn.dataset.busy === "1") return;

        const propertyId = btn.dataset.propertyId || "";
        if (!propertyId) return;

        const csrfToken = getMetaContent("csrf-token");
        const wasSaved = btn.classList.contains("is-saved");
        const nextSaved = !wasSaved;

        const matchingButtons = Array.from(
            document.querySelectorAll(`button[data-wishlist-btn][data-property-id="${CSS.escape(propertyId)}"]`)
        );

        matchingButtons.forEach((b) => {
            b.dataset.busy = "1";
            syncButtonState(b, nextSaved);
        });
        triggerPop(btn);

        try {
            const response = await window.fetch(
                `/guest/wishlist/${encodeURIComponent(propertyId)}/toggle`,
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "X-CSRF-Token": csrfToken,
                        Accept: "application/json",
                    },
                }
            );

            if (response.redirected || response.status === 401) {
                window.location.href = "/authenticate/login";
                return;
            }

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();
            const confirmedSaved = Boolean(data && data.saved);

            matchingButtons.forEach((b) => {
                syncButtonState(b, confirmedSaved);
            });

            if (!confirmedSaved && btn.dataset.wishlistRemoveCard === "true") {
                updateWishlistPageAfterRemoval(btn.closest(".wishlist-item-card"));
            }
        } catch (err) {
            matchingButtons.forEach((b) => {
                syncButtonState(b, wasSaved);
            });
        } finally {
            matchingButtons.forEach((b) => {
                delete b.dataset.busy;
            });
        }
    });
})();
