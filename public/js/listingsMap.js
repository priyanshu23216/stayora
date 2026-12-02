(function () {
    const INDIA_CENTER = [22.3, 79.4];
    const INDIA_ZOOM = 5;

    const STATE_COORDS = {
        "andhra pradesh": [15.9129, 79.74],
        "arunachal pradesh": [28.218, 94.7278],
        assam: [26.2006, 92.9376],
        bihar: [25.0961, 85.3131],
        chandigarh: [30.7333, 76.7794],
        chhattisgarh: [21.2787, 81.8661],
        "dadra and nagar haveli and daman and diu": [20.1809, 73.0169],
        delhi: [28.6139, 77.209],
        "new delhi": [28.6139, 77.209],
        goa: [15.35, 74.05],
        gujarat: [22.2587, 71.1924],
        haryana: [29.0588, 76.0856],
        "himachal pradesh": [31.95, 77.15],
        "jammu and kashmir": [33.85, 74.8],
        "jammu & kashmir": [33.85, 74.8],
        jharkhand: [23.6102, 85.2799],
        karnataka: [14.6, 76.1],
        kerala: [10.35, 76.45],
        ladakh: [34.3, 77.65],
        lakshadweep: [10.5667, 72.6417],
        "madhya pradesh": [22.9734, 78.6569],
        maharashtra: [19.4, 75.3],
        manipur: [24.6637, 93.9063],
        meghalaya: [25.467, 91.3662],
        mizoram: [23.1645, 92.9376],
        nagaland: [26.1584, 94.5624],
        odisha: [20.9517, 85.0985],
        puducherry: [11.9416, 79.8083],
        pondicherry: [11.9416, 79.8083],
        punjab: [31.1471, 75.3412],
        rajasthan: [26.6, 73.8],
        sikkim: [27.55, 88.55],
        "tamil nadu": [10.9, 78.7],
        telangana: [17.9, 79.1],
        tripura: [23.9408, 91.9882],
        "uttar pradesh": [26.85, 80.9],
        uttarakhand: [30.1, 79.2],
        "west bengal": [23.4, 87.8],
        "andaman and nicobar islands": [11.7401, 92.6586],
    };

    const CITY_COORDS = {
        goa: [15.4909, 73.8278],
        jaipur: [26.9124, 75.7873],
        manali: [32.2432, 77.1892],
        udaipur: [24.5854, 73.7125],
        mumbai: [19.076, 72.8777],
        "new delhi": [28.6139, 77.209],
        delhi: [28.6139, 77.209],
        bengaluru: [12.9716, 77.5946],
        bangalore: [12.9716, 77.5946],
        coorg: [12.3375, 75.8069],
        madikeri: [12.4244, 75.7382],
        munnar: [10.0889, 77.0595],
        rishikesh: [30.0869, 78.2676],
        shimla: [31.1048, 77.1734],
        mussoorie: [30.4598, 78.0644],
        alibaug: [18.6414, 72.8722],
        lonavala: [18.7557, 73.4091],
        leh: [34.1526, 77.5771],
        srinagar: [34.0837, 74.7973],
        ooty: [11.4102, 76.695],
        pondicherry: [11.9416, 79.8083],
        puducherry: [11.9416, 79.8083],
        kochi: [9.9312, 76.2673],
        darjeeling: [27.041, 88.2663],
        gangtok: [27.3389, 88.6065],
        agra: [27.1767, 78.0081],
        hyderabad: [17.385, 78.4867],
        varanasi: [25.3176, 82.9739],
        pune: [18.5204, 73.8567],
        chennai: [13.0827, 80.2707],
        kolkata: [22.5726, 88.3639],
        ahmedabad: [23.0225, 72.5714],
        chandigarh: [30.7333, 76.7794],
        dehradun: [30.3165, 78.0322],
        nainital: [29.3919, 79.4542],
        wayanad: [11.6854, 76.132],
        kodaikanal: [10.2381, 77.4892],
        hampi: [15.335, 76.46],
        gokarna: [14.5479, 74.3188],
        varkala: [8.7379, 76.7163],
        jodhpur: [26.2389, 73.0243],
        jaisalmer: [26.9157, 70.9083],
    };

    function escapeHtml(text) {
        return String(text || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function formatInr(amount) {
        return `₹${Math.round(Number(amount) || 0).toLocaleString("en-IN")}`;
    }

    function hashSeed(text) {
        let hash = 2166136261;
        const s = String(text || "stayora");
        for (let i = 0; i < s.length; i += 1) {
            hash ^= s.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return hash >>> 0;
    }

    function lookupStateCoords(stateName, avgLat, avgLng) {
        const key = String(stateName || "").trim().toLowerCase();
        if (STATE_COORDS[key]) return STATE_COORDS[key];
        for (const name of Object.keys(STATE_COORDS)) {
            if (key && (key.includes(name) || name.includes(key))) {
                return STATE_COORDS[name];
            }
        }
        if (Number.isFinite(avgLat) && Number.isFinite(avgLng) && !(avgLat === 0 && avgLng === 0)) {
            return [avgLat, avgLng];
        }
        return INDIA_CENTER;
    }

    function lookupCityCoords(cityName, avgLat, avgLng, stateName) {
        if (Number.isFinite(avgLat) && Number.isFinite(avgLng) && !(avgLat === 0 && avgLng === 0)) {
            return [avgLat, avgLng];
        }
        const key = String(cityName || "").trim().toLowerCase();
        if (CITY_COORDS[key]) return CITY_COORDS[key];
        for (const name of Object.keys(CITY_COORDS)) {
            if (key && (key.includes(name) || name.includes(key))) {
                return CITY_COORDS[name];
            }
        }
        return lookupStateCoords(stateName, null, null);
    }

    function resolveStayCoords(items) {
        const cityBuckets = new Map();

        return items.map((item) => {
            const hasExact =
                Number.isFinite(item.lat) &&
                Number.isFinite(item.lng) &&
                item.lat >= -90 &&
                item.lat <= 90 &&
                item.lng >= -180 &&
                item.lng <= 180 &&
                !(item.lat === 0 && item.lng === 0);

            if (hasExact) {
                const seed = hashSeed(item.id);
                const angle = (seed % 360) * (Math.PI / 180);
                const jitter = 0.0014;
                return {
                    ...item,
                    coords: [item.lat + Math.sin(angle) * jitter, item.lng + Math.cos(angle) * jitter],
                };
            }

            const cityKey = String(item.city || "india").toLowerCase();
            const indexInCity = cityBuckets.get(cityKey) || 0;
            cityBuckets.set(cityKey, indexInCity + 1);

            const base = lookupCityCoords(item.city, null, null, item.state);
            const angle = indexInCity * 2.39996;
            const ringRadius = indexInCity === 0 ? 0 : 0.011 + Math.sqrt(indexInCity) * 0.012;
            return {
                ...item,
                coords: [base[0] + Math.sin(angle) * ringRadius, base[1] + Math.cos(angle) * ringRadius],
            };
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        const section = document.querySelector(".listings-section");
        const toggle = document.getElementById("listingsViewToggle");
        const mapShell = document.getElementById("listingsMapShell");
        const mapCanvas = document.getElementById("listingsExploreMap");
        const backBtn = document.getElementById("listingsMapBackBtn");
        const backLabel = document.getElementById("listingsMapBackLabel");
        const countPill = document.getElementById("listingsMapCountPill");
        const browseLink = document.getElementById("listingsMapBrowseLink");
        const previewCard = document.getElementById("listingsMapPreview");
        const previewClose = document.getElementById("listingsMapPreviewClose");
        const previewMediaLink = document.getElementById("mapPreviewMediaLink");
        const previewImg = document.getElementById("mapPreviewImg");
        const previewType = document.getElementById("mapPreviewType");
        const previewLoc = document.getElementById("mapPreviewLoc");
        const previewTitleLink = document.getElementById("mapPreviewTitleLink");
        const previewPrice = document.getElementById("mapPreviewPrice");
        const previewCta = document.getElementById("mapPreviewCta");
        const previewHeart = document.getElementById("mapPreviewHeart");

        if (!section || !toggle || !mapShell || !mapCanvas) return;

        const viewButtons = Array.from(toggle.querySelectorAll(".listings-view-btn"));
        let currentView = "list";
        let mapInstance = null;
        let markerLayer = null;
        let activeMarker = null;
        let activePinEl = null;

        let allIndiaStatesData = null;
        const stateDataCache = new Map();
        const savedStayIds = new Set();

        let drillLevel = "india";
        let activeStateName = "";
        let activeStateHasMultiCities = false;
        let activeRequestToken = 0;

        function clearActivePin() {
            if (activePinEl) {
                activePinEl.classList.remove("is-active");
                activePinEl = null;
            }
            if (activeMarker) {
                activeMarker.setZIndexOffset(0);
                activeMarker = null;
            }
        }

        function hidePreview() {
            clearActivePin();
            if (previewCard) {
                previewCard.hidden = true;
            }
        }

        function setTopBar(options) {
            if (backBtn && backLabel) {
                if (options.backText) {
                    backLabel.textContent = options.backText;
                    backBtn.hidden = false;
                } else {
                    backBtn.hidden = true;
                }
            }
            if (countPill) {
                countPill.textContent = options.statusText || "";
            }
            if (browseLink) {
                if (options.browseText && options.browseHref) {
                    browseLink.textContent = options.browseText;
                    browseLink.href = options.browseHref;
                    browseLink.hidden = false;
                } else {
                    browseLink.hidden = true;
                }
            }
        }

        function showPreview(stay, marker, pinEl) {
            clearActivePin();
            activeMarker = marker;
            activePinEl = pinEl;
            if (activePinEl) activePinEl.classList.add("is-active");
            if (activeMarker) activeMarker.setZIndexOffset(1000);

            const stayUrl = `/listings/${encodeURIComponent(stay.id)}`;
            if (previewMediaLink) previewMediaLink.href = stayUrl;
            if (previewImg) {
                previewImg.src = stay.image;
                previewImg.alt = stay.title;
            }
            if (previewType) previewType.textContent = stay.type;
            if (previewLoc) previewLoc.textContent = [stay.city, stay.state].filter(Boolean).join(", ");
            if (previewTitleLink) {
                previewTitleLink.href = stayUrl;
                previewTitleLink.textContent = stay.title;
            }
            if (previewPrice) {
                previewPrice.textContent = formatInr(stay.price);
            }
            if (previewCta) previewCta.href = stayUrl;

            if (previewHeart) {
                const liveGridHeart = document.querySelector(
                    `.listings-grid button[data-wishlist-btn][data-property-id="${CSS.escape(stay.id)}"]`
                );
                const isSaved = liveGridHeart
                    ? liveGridHeart.classList.contains("is-saved")
                    : savedStayIds.has(stay.id);

                previewHeart.dataset.propertyId = stay.id;
                previewHeart.dataset.propertyTitle = stay.title;
                previewHeart.classList.toggle("is-saved", isSaved);
                previewHeart.setAttribute("aria-pressed", String(isSaved));
                previewHeart.setAttribute(
                    "aria-label",
                    isSaved ? `Remove ${stay.title} from saved stays` : `Save ${stay.title} to wishlist`
                );
            }

            if (previewCard) {
                previewCard.hidden = false;
            }
        }

        function ensureMapInitialized() {
            if (mapInstance || typeof window.L === "undefined") return;

            mapInstance = window.L.map(mapCanvas, {
                center: INDIA_CENTER,
                zoom: INDIA_ZOOM,
                minZoom: 4,
                scrollWheelZoom: true,
                zoomControl: true,
                attributionControl: true,
            });
            mapInstance.attributionControl.setPrefix(false);

            window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 18,
                attribution: "&copy; OpenStreetMap contributors",
            }).addTo(mapInstance);

            markerLayer = window.L.layerGroup().addTo(mapInstance);

            mapInstance.on("click", () => {
                hidePreview();
            });
        }

        function renderIndiaStates(data) {
            if (!mapInstance || !markerLayer) return;

            drillLevel = "india";
            activeStateName = "";
            activeStateHasMultiCities = false;
            hidePreview();
            markerLayer.clearLayers();

            const states = Array.isArray(data && data.states) ? data.states : [];
            const totalStays = Number(data && data.totalStays) || 0;
            const bounds = [];

            setTopBar({
                backText: "",
                statusText: `${states.length} ${states.length === 1 ? "state" : "states"} · ${totalStays.toLocaleString("en-IN")} stays across India`,
                browseText: "",
                browseHref: "",
            });

            states.forEach((st) => {
                const coords = lookupStateCoords(st.state, st.avgLat, st.avgLng);
                const labelName = escapeHtml(st.state);
                const startPrice = `${formatInr(st.minPrice)}+`;
                const tooltip = `${st.stayCount} stays in ${st.state} starting from ${formatInr(st.minPrice)}`;

                const icon = window.L.divIcon({
                    className: "stayora-state-pin-wrap",
                    html: `<button type="button" class="stayora-state-pin" title="${escapeHtml(tooltip)}"><span>${labelName}</span><span class="stayora-state-pin-dot">&middot;</span><span class="stayora-state-pin-price">${startPrice}</span></button>`,
                    iconSize: [0, 0],
                    iconAnchor: [0, 0],
                });

                const marker = window.L.marker(coords, { icon }).addTo(markerLayer);
                bounds.push(coords);

                marker.on("click", (event) => {
                    if (event && event.originalEvent) {
                        event.originalEvent.stopPropagation();
                    }
                    openStateView(st.state);
                });
            });

            window.requestAnimationFrame(() => {
                mapInstance.invalidateSize();
                if (bounds.length > 1) {
                    mapInstance.fitBounds(bounds, {
                        padding: [64, 52],
                        maxZoom: 6,
                        animate: true,
                    });
                } else if (bounds.length === 1) {
                    mapInstance.setView(bounds[0], 6, { animate: true });
                } else {
                    mapInstance.setView(INDIA_CENTER, INDIA_ZOOM, { animate: true });
                }
            });
        }

        function renderStateCities(data) {
            if (!mapInstance || !markerLayer) return;

            drillLevel = "state";
            activeStateName = data.state;
            activeStateHasMultiCities = true;
            hidePreview();
            markerLayer.clearLayers();

            const cities = Array.isArray(data.cities) ? data.cities : [];
            const bounds = [];

            setTopBar({
                backText: "All India",
                statusText: `${data.state} · ${cities.length} destinations · ${Number(data.totalInState || 0).toLocaleString("en-IN")} stays`,
                browseText: "",
                browseHref: "",
            });

            cities.forEach((ct) => {
                const coords = lookupCityCoords(ct.city, ct.avgLat, ct.avgLng, data.state);
                const cityLabel = escapeHtml(ct.city);
                const startPrice = `${formatInr(ct.minPrice)}+`;

                const icon = window.L.divIcon({
                    className: "stayora-state-pin-wrap",
                    html: `<button type="button" class="stayora-state-pin"><span>${cityLabel}</span><span class="stayora-state-pin-count">(${ct.stayCount})</span><span class="stayora-state-pin-dot">&middot;</span><span class="stayora-state-pin-price">${startPrice}</span></button>`,
                    iconSize: [0, 0],
                    iconAnchor: [0, 0],
                });

                const marker = window.L.marker(coords, { icon }).addTo(markerLayer);
                bounds.push(coords);

                marker.on("click", (event) => {
                    if (event && event.originalEvent) {
                        event.originalEvent.stopPropagation();
                    }
                    openCityStaysView(data.state, ct.city);
                });
            });

            window.requestAnimationFrame(() => {
                mapInstance.invalidateSize();
                if (bounds.length > 1) {
                    mapInstance.fitBounds(bounds, {
                        padding: [72, 72],
                        maxZoom: 9,
                        animate: true,
                    });
                } else if (bounds.length === 1) {
                    mapInstance.setView(bounds[0], 9, { animate: true });
                }
            });
        }

        function renderCityStayPins(data, fromMultiCityState) {
            if (!mapInstance || !markerLayer) return;

            drillLevel = "city";
            activeStateName = data.state;
            activeStateHasMultiCities = fromMultiCityState;
            hidePreview();
            markerLayer.clearLayers();

            if (Array.isArray(data.savedIds)) {
                data.savedIds.forEach((id) => savedStayIds.add(id));
            }

            const rawStays = Array.isArray(data.stays) ? data.stays : [];
            const stays = resolveStayCoords(rawStays);
            const bounds = [];

            const targetCity = data.city || (stays[0] && stays[0].city) || "";
            const cityInfo = Array.isArray(data.cities)
                ? data.cities.find((c) => c.city.toLowerCase() === targetCity.toLowerCase()) || data.cities[0]
                : null;
            const totalHere = cityInfo ? cityInfo.stayCount : data.totalInState || stays.length;
            const placeTitle = targetCity || data.state;

            const statusText =
                totalHere > stays.length
                    ? `${placeTitle} · Showing ${stays.length} of ${totalHere} stays`
                    : `${placeTitle} · ${stays.length} ${stays.length === 1 ? "stay" : "stays"}`;

            setTopBar({
                backText: fromMultiCityState ? data.state : "All India",
                statusText,
                browseText: targetCity ? `Browse all in ${targetCity} →` : "",
                browseHref: targetCity ? `/listings?city=${encodeURIComponent(targetCity)}` : "",
            });

            stays.forEach((stay) => {
                const priceLabel = formatInr(stay.price);
                const icon = window.L.divIcon({
                    className: "stayora-price-pin-wrap",
                    html: `<button type="button" class="stayora-price-pin">${priceLabel}</button>`,
                    iconSize: null,
                    iconAnchor: [34, 15],
                });

                const marker = window.L.marker(stay.coords, { icon }).addTo(markerLayer);
                bounds.push(stay.coords);

                marker.on("click", (event) => {
                    if (event && event.originalEvent) {
                        event.originalEvent.stopPropagation();
                    }
                    const el = marker.getElement();
                    const pinBtn = el ? el.querySelector(".stayora-price-pin") : null;
                    showPreview(stay, marker, pinBtn);
                });
            });

            window.requestAnimationFrame(() => {
                mapInstance.invalidateSize();
                if (bounds.length === 1) {
                    mapInstance.setView(bounds[0], 13, { animate: true });
                } else if (bounds.length > 1) {
                    mapInstance.fitBounds(bounds, {
                        padding: [68, 68],
                        maxZoom: 13,
                        animate: true,
                    });
                }
            });
        }

        async function loadAllIndiaStates() {
            ensureMapInitialized();
            if (!mapInstance) return;

            if (allIndiaStatesData) {
                renderIndiaStates(allIndiaStatesData);
                return;
            }

            const token = ++activeRequestToken;
            setTopBar({
                backText: "",
                statusText: "Loading All-India stays…",
                browseText: "",
                browseHref: "",
            });

            try {
                const res = await fetch("/listings/map-states", {
                    headers: { Accept: "application/json" },
                });
                if (!res.ok) throw new Error("Failed to load states");
                const data = await res.json();
                if (token !== activeRequestToken) return;
                allIndiaStatesData = data;
                if (currentView === "map") {
                    renderIndiaStates(data);
                }
            } catch (err) {
                if (token !== activeRequestToken) return;
                setTopBar({
                    backText: "",
                    statusText: "Could not load map data. Please try again.",
                    browseText: "",
                    browseHref: "",
                });
            }
        }

        async function openStateView(stateName) {
            const cacheKey = `${stateName.toLowerCase()}::all`;
            const cached = stateDataCache.get(cacheKey);
            if (cached) {
                if (cached.cities && cached.cities.length > 1) {
                    renderStateCities(cached);
                } else {
                    renderCityStayPins(cached, false);
                }
                return;
            }

            const token = ++activeRequestToken;
            setTopBar({
                backText: "All India",
                statusText: `Loading ${stateName}…`,
                browseText: "",
                browseHref: "",
            });

            try {
                const res = await fetch(`/listings/map-state-stays?state=${encodeURIComponent(stateName)}`, {
                    headers: { Accept: "application/json" },
                });
                if (!res.ok) throw new Error("Failed to load state");
                const data = await res.json();
                if (token !== activeRequestToken) return;
                stateDataCache.set(cacheKey, data);

                if (data.cities && data.cities.length > 1) {
                    renderStateCities(data);
                } else {
                    renderCityStayPins(data, false);
                }
            } catch (err) {
                if (token !== activeRequestToken) return;
                setTopBar({
                    backText: "All India",
                    statusText: `Could not load ${stateName}.`,
                    browseText: "",
                    browseHref: "",
                });
            }
        }

        async function openCityStaysView(stateName, cityName) {
            const cacheKey = `${stateName.toLowerCase()}::${cityName.toLowerCase()}`;
            const cached = stateDataCache.get(cacheKey);
            if (cached) {
                renderCityStayPins(cached, true);
                return;
            }

            const token = ++activeRequestToken;
            setTopBar({
                backText: stateName,
                statusText: `Loading ${cityName}…`,
                browseText: "",
                browseHref: "",
            });

            try {
                const res = await fetch(
                    `/listings/map-state-stays?state=${encodeURIComponent(stateName)}&city=${encodeURIComponent(cityName)}`,
                    { headers: { Accept: "application/json" } }
                );
                if (!res.ok) throw new Error("Failed to load city");
                const data = await res.json();
                if (token !== activeRequestToken) return;
                stateDataCache.set(cacheKey, data);
                renderCityStayPins(data, true);
            } catch (err) {
                if (token !== activeRequestToken) return;
                setTopBar({
                    backText: stateName,
                    statusText: `Could not load ${cityName}.`,
                    browseText: "",
                    browseHref: "",
                });
            }
        }

        function setViewMode(mode) {
            const nextMode = mode === "map" ? "map" : "list";
            currentView = nextMode;
            toggle.setAttribute("data-active", nextMode);

            viewButtons.forEach((btn) => {
                const active = btn.dataset.view === nextMode;
                btn.classList.toggle("is-active", active);
                btn.setAttribute("aria-selected", String(active));
            });

            if (nextMode === "map") {
                section.classList.add("is-map-mode");
                mapShell.hidden = false;
                if (!allIndiaStatesData) {
                    loadAllIndiaStates();
                } else {
                    ensureMapInitialized();
                    window.requestAnimationFrame(() => {
                        if (mapInstance) mapInstance.invalidateSize();
                    });
                }
            } else {
                section.classList.remove("is-map-mode");
                hidePreview();
                mapShell.hidden = true;
            }
        }

        viewButtons.forEach((btn) => {
            btn.addEventListener("click", () => {
                setViewMode(btn.dataset.view || "list");
            });
        });

        if (backBtn) {
            backBtn.addEventListener("click", () => {
                if (drillLevel === "city" && activeStateHasMultiCities && activeStateName) {
                    openStateView(activeStateName);
                } else {
                    loadAllIndiaStates();
                }
            });
        }

        if (previewHeart) {
            previewHeart.addEventListener("click", () => {
                const pid = previewHeart.dataset.propertyId;
                if (!pid) return;
                window.setTimeout(() => {
                    if (previewHeart.classList.contains("is-saved")) {
                        savedStayIds.add(pid);
                    } else {
                        savedStayIds.delete(pid);
                    }
                }, 400);
            });
        }

        if (previewClose) {
            previewClose.addEventListener("click", hidePreview);
        }

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && previewCard && !previewCard.hidden) {
                hidePreview();
            }
        });

        document.addEventListener("stayora:listings-updated", () => {
            if (currentView === "map") {
                section.classList.add("is-map-mode");
                mapShell.hidden = false;
                if (!allIndiaStatesData) {
                    loadAllIndiaStates();
                } else {
                    window.requestAnimationFrame(() => {
                        if (mapInstance) mapInstance.invalidateSize();
                    });
                }
            }
        });
    });
})();
