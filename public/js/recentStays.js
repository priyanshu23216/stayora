(function () {
    const STORAGE_KEY = "stayora_recent_stays";
    const MAX_ITEMS = 6;

    function readRecent() {
        try {
            const raw = window.localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed.filter(
                (item) =>
                    item &&
                    typeof item.id === "string" &&
                    typeof item.title === "string" &&
                    item.id.length > 0
            );
        } catch (err) {
            return [];
        }
    }

    function writeRecent(items) {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
        } catch (err) {
        }
    }

    function recordCurrentProperty() {
        const showRoot = document.querySelector(".show-page[data-stay-id]");
        if (!showRoot) return;

        const id = showRoot.dataset.stayId || "";
        const title = showRoot.dataset.stayTitle || "";
        const image = showRoot.dataset.stayImage || "";
        const city = showRoot.dataset.stayCity || "";
        const state = showRoot.dataset.stayState || "";
        const type = showRoot.dataset.stayType || "";
        const price = Number(showRoot.dataset.stayPrice || 0);

        if (!id || !title) return;

        const current = readRecent().filter((item) => item.id !== id);
        current.unshift({ id, title, image, city, state, type, price });
        writeRecent(current);
    }

    function renderRecentStrip() {
        const section = document.getElementById("recentlyViewedSection");
        const track = document.getElementById("recentlyViewedTrack");
        const clearBtn = document.getElementById("recentlyViewedClear");
        if (!section || !track) return;

        const items = readRecent();
        if (items.length === 0) {
            section.hidden = true;
            return;
        }

        track.textContent = "";
        items.forEach((item) => {
            const card = document.createElement("a");
            card.href = `/listings/${encodeURIComponent(item.id)}`;
            card.className = "recent-stay-card";

            const thumbWrap = document.createElement("span");
            thumbWrap.className = "recent-stay-thumb-wrap";

            if (item.image) {
                const img = document.createElement("img");
                img.src = item.image;
                img.alt = item.title;
                img.className = "recent-stay-thumb";
                img.loading = "lazy";
                thumbWrap.appendChild(img);
            }

            const copy = document.createElement("span");
            copy.className = "recent-stay-copy";

            const titleEl = document.createElement("span");
            titleEl.className = "recent-stay-title";
            titleEl.textContent = item.title;

            const metaEl = document.createElement("span");
            metaEl.className = "recent-stay-meta";
            const place = [item.city, item.state].filter(Boolean).join(", ");
            const priceText =
                Number.isFinite(item.price) && item.price > 0
                    ? `₹${Math.round(item.price).toLocaleString("en-IN")}/night`
                    : "";
            metaEl.textContent = [place, priceText].filter(Boolean).join(" · ");

            copy.appendChild(titleEl);
            copy.appendChild(metaEl);
            card.appendChild(thumbWrap);
            card.appendChild(copy);
            track.appendChild(card);
        });

        section.hidden = false;

        if (clearBtn && !clearBtn.dataset.bound) {
            clearBtn.dataset.bound = "true";
            clearBtn.addEventListener("click", () => {
                try {
                    window.localStorage.removeItem(STORAGE_KEY);
                } catch (err) {
                }
                track.textContent = "";
                section.hidden = true;
            });
        }
    }

    document.addEventListener("DOMContentLoaded", () => {
        recordCurrentProperty();
        renderRecentStrip();
    });
})();
