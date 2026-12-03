document.addEventListener("DOMContentLoaded", () => {
    const showPage = document.querySelector(".show-page");
    if (!showPage) return;

    const galleryEl = showPage.querySelector(".show-gallery");
    const propertyTitle = (showPage.querySelector(".show-title")?.textContent || "Property Photo").trim();

    let propertyPhotos = [];
    if (galleryEl && galleryEl.dataset.gallery) {
        try {
            const parsed = JSON.parse(galleryEl.dataset.gallery);
            if (Array.isArray(parsed)) {
                propertyPhotos = parsed.filter((p) => p && typeof p.src === "string" && p.src.trim() !== "");
            }
        } catch (err) {
            propertyPhotos = [];
        }
    }

    if (propertyPhotos.length === 0 && galleryEl) {
        propertyPhotos = Array.from(galleryEl.querySelectorAll(".gallery-img")).map((img, i) => ({
            src: img.getAttribute("src") || "",
            alt: img.getAttribute("alt") || `${propertyTitle} photo ${i + 1}`,
        })).filter((p) => p.src);
    }

    const lightbox = document.createElement("div");
    lightbox.className = "stayora-lightbox";
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.setAttribute("aria-label", "Fullscreen photo viewer");
    lightbox.setAttribute("aria-hidden", "true");

    lightbox.innerHTML = `
        <div class="stayora-lb-topbar">
            <div class="stayora-lb-meta">
                <span class="stayora-lb-counter" id="stayoraLbCounter">1 / 1</span>
                <span class="stayora-lb-caption" id="stayoraLbCaption"></span>
            </div>
            <button type="button" class="stayora-lb-close" id="stayoraLbClose" aria-label="Close fullscreen viewer">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
            </button>
        </div>

        <div class="stayora-lb-stage" id="stayoraLbStage">
            <button type="button" class="stayora-lb-nav stayora-lb-prev" id="stayoraLbPrev" aria-label="Previous photo">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
            </button>

            <figure class="stayora-lb-figure">
                <img src="" alt="" class="stayora-lb-img" id="stayoraLbImg">
            </figure>

            <button type="button" class="stayora-lb-nav stayora-lb-next" id="stayoraLbNext" aria-label="Next photo">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
            </button>
        </div>

        <div class="stayora-lb-strip" id="stayoraLbStrip" aria-label="Photo thumbnails"></div>
    `;

    document.body.appendChild(lightbox);

    const counterEl = document.getElementById("stayoraLbCounter");
    const captionEl = document.getElementById("stayoraLbCaption");
    const closeBtn = document.getElementById("stayoraLbClose");
    const stageEl = document.getElementById("stayoraLbStage");
    const prevBtn = document.getElementById("stayoraLbPrev");
    const nextBtn = document.getElementById("stayoraLbNext");
    const mainImg = document.getElementById("stayoraLbImg");
    const stripEl = document.getElementById("stayoraLbStrip");

    let currentPhotos = [];
    let currentIndex = 0;
    let currentTitle = propertyTitle;
    let isOpen = false;
    let lastTriggerEl = null;
    let touchStartX = 0;
    let touchStartY = 0;

    const renderStrip = () => {
        stripEl.innerHTML = "";
        if (currentPhotos.length <= 1) {
            stripEl.hidden = true;
            return;
        }
        stripEl.hidden = false;

        currentPhotos.forEach((photo, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "stayora-lb-thumb";
            btn.setAttribute("aria-label", `View photo ${idx + 1}`);
            if (idx === currentIndex) btn.classList.add("is-active");

            const thumbImg = document.createElement("img");
            thumbImg.src = photo.src;
            thumbImg.alt = photo.alt || `Thumbnail ${idx + 1}`;
            thumbImg.loading = "lazy";
            btn.appendChild(thumbImg);

            btn.addEventListener("click", (event) => {
                event.stopPropagation();
                showPhoto(idx);
            });
            stripEl.appendChild(btn);
        });
    };

    const showPhoto = (nextIdx, animateSwap = true) => {
        if (currentPhotos.length === 0) return;
        const total = currentPhotos.length;
        currentIndex = ((nextIdx % total) + total) % total;
        const photo = currentPhotos[currentIndex];

        if (animateSwap) {
            mainImg.classList.add("is-swapping");
            window.setTimeout(() => {
                mainImg.src = photo.src;
                mainImg.alt = photo.alt || currentTitle;
                mainImg.classList.remove("is-swapping");
            }, 95);
        } else {
            mainImg.src = photo.src;
            mainImg.alt = photo.alt || currentTitle;
            mainImg.classList.remove("is-swapping");
        }

        counterEl.textContent = `${currentIndex + 1} / ${total}`;
        captionEl.textContent = currentTitle;

        const hasMultiple = total > 1;
        prevBtn.hidden = !hasMultiple;
        nextBtn.hidden = !hasMultiple;

        const thumbs = stripEl.querySelectorAll(".stayora-lb-thumb");
        thumbs.forEach((thumb, idx) => {
            const active = idx === currentIndex;
            thumb.classList.toggle("is-active", active);
            if (active) {
                thumb.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
            }
        });
    };

    const openLightbox = (photos, startIndex = 0, title = propertyTitle, triggerEl = null) => {
        if (!Array.isArray(photos) || photos.length === 0) return;
        currentPhotos = photos;
        currentIndex = Math.max(0, Math.min(startIndex, photos.length - 1));
        currentTitle = title;
        lastTriggerEl = triggerEl;

        renderStrip();
        showPhoto(currentIndex, false);

        isOpen = true;
        lightbox.setAttribute("aria-hidden", "false");
        document.body.classList.add("lightbox-open");

        window.requestAnimationFrame(() => {
            lightbox.classList.add("is-open");
            closeBtn.focus({ preventScroll: true });
        });
    };

    const closeLightbox = () => {
        if (!isOpen) return;
        isOpen = false;
        lightbox.classList.remove("is-open");
        lightbox.setAttribute("aria-hidden", "true");
        document.body.classList.remove("lightbox-open");

        if (lastTriggerEl && typeof lastTriggerEl.focus === "function") {
            lastTriggerEl.focus({ preventScroll: true });
        }
    };

    closeBtn.addEventListener("click", closeLightbox);

    prevBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        showPhoto(currentIndex - 1);
    });

    nextBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        showPhoto(currentIndex + 1);
    });

    stageEl.addEventListener("click", (event) => {
        if (event.target === stageEl || event.target.classList.contains("stayora-lb-figure")) {
            closeLightbox();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (!isOpen) return;
        if (event.key === "Escape") {
            closeLightbox();
        } else if (event.key === "ArrowLeft" && currentPhotos.length > 1) {
            event.preventDefault();
            showPhoto(currentIndex - 1);
        } else if (event.key === "ArrowRight" && currentPhotos.length > 1) {
            event.preventDefault();
            showPhoto(currentIndex + 1);
        }
    });

    stageEl.addEventListener("touchstart", (event) => {
        if (!event.touches || event.touches.length !== 1) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
    }, { passive: true });

    stageEl.addEventListener("touchend", (event) => {
        if (!isOpen || currentPhotos.length <= 1 || !event.changedTouches || event.changedTouches.length !== 1) return;
        const dx = event.changedTouches[0].clientX - touchStartX;
        const dy = event.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
            showPhoto(dx < 0 ? currentIndex + 1 : currentIndex - 1);
        }
    }, { passive: true });

    if (galleryEl && propertyPhotos.length > 0) {
        const galleryTriggers = galleryEl.querySelectorAll("[data-gallery-index]");
        for (const el of galleryTriggers) {
            const idx = Number(el.dataset.galleryIndex) || 0;
            const handleOpen = () => openLightbox(propertyPhotos, idx, propertyTitle, el);
            el.addEventListener("click", handleOpen);
            el.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    handleOpen();
                }
            });
        }

        const viewAllBtn = galleryEl.querySelector(".gallery-view-all-btn");
        if (viewAllBtn) {
            viewAllBtn.addEventListener("click", (event) => {
                event.stopPropagation();
                openLightbox(propertyPhotos, 0, propertyTitle, viewAllBtn);
            });
        }
    }

    const roomCards = showPage.querySelectorAll(".room-card");
    for (const card of roomCards) {
        const roomName = (card.querySelector(".room-title")?.textContent || "Room Photo").trim();
        const imgs = Array.from(card.querySelectorAll(".room-main-img, .room-thumb-img"));
        if (imgs.length === 0) continue;

        const roomPhotos = imgs.map((img, i) => ({
            src: img.getAttribute("src") || "",
            alt: img.getAttribute("alt") || `${roomName} photo ${i + 1}`,
        })).filter((p) => p.src);

        imgs.forEach((img, idx) => {
            img.setAttribute("tabindex", "0");
            img.setAttribute("role", "button");
            img.setAttribute("aria-label", `View ${roomName} photo ${idx + 1} in fullscreen`);
            const handleOpen = () => openLightbox(roomPhotos, idx, `${propertyTitle} · ${roomName}`, img);
            img.addEventListener("click", handleOpen);
            img.addEventListener("keydown", (event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    handleOpen();
                }
            });
        });
    }

    const stickyBar = document.getElementById("mobileStickyBookBar");
    const roomsSection = document.getElementById("rooms-section");
    if (stickyBar && galleryEl && "IntersectionObserver" in window) {
        let pastGallery = false;
        let inRooms = false;

        const syncStickyBar = () => {
            const shouldShow = pastGallery && !inRooms;
            stickyBar.classList.toggle("is-visible", shouldShow);
            stickyBar.setAttribute("aria-hidden", String(!shouldShow));
        };

        const galleryObserver = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    pastGallery = !entry.isIntersecting && entry.boundingClientRect.top < 0;
                }
                syncStickyBar();
            },
            { threshold: 0.05 }
        );
        galleryObserver.observe(galleryEl);

        if (roomsSection) {
            const roomsObserver = new IntersectionObserver(
                (entries) => {
                    for (const entry of entries) {
                        inRooms = entry.isIntersecting;
                    }
                    syncStickyBar();
                },
                { threshold: 0.12 }
            );
            roomsObserver.observe(roomsSection);
        }
    }
});
