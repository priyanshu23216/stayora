(function () {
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

    function lookupCityCoords(cityName) {
        const key = String(cityName || "").trim().toLowerCase();
        if (!key) return null;
        if (CITY_COORDS[key]) return CITY_COORDS[key];
        for (const name of Object.keys(CITY_COORDS)) {
            if (key.includes(name) || name.includes(key)) {
                return CITY_COORDS[name];
            }
        }
        return null;
    }

    document.addEventListener("DOMContentLoaded", () => {
        const mapEl = document.getElementById("hostLocationPicker");
        const latInput = document.getElementById("latitude");
        const lngInput = document.getElementById("longitude");
        const cityInput = document.getElementById("city");
        const pincodeInput = document.getElementById("pincode");
        const statusEl = document.getElementById("hostMapStatus");
        const clearBtn = document.getElementById("hostMapClearBtn");

        if (!mapEl || !latInput || !lngInput || typeof window.L === "undefined") return;

        const initLat = latInput.value.trim() !== "" ? Number(latInput.value) : NaN;
        const initLng = lngInput.value.trim() !== "" ? Number(lngInput.value) : NaN;
        const hasInitialPin =
            Number.isFinite(initLat) &&
            Number.isFinite(initLng) &&
            initLat >= -90 &&
            initLat <= 90 &&
            initLng >= -180 &&
            initLng <= 180;

        const cityFallback = cityInput ? lookupCityCoords(cityInput.value) : null;
        const initialCenter = hasInitialPin
            ? [initLat, initLng]
            : cityFallback || [20.5937, 78.9629];
        const initialZoom = hasInitialPin ? 14 : cityFallback ? 12 : 5;

        const map = window.L.map(mapEl, {
            center: initialCenter,
            zoom: initialZoom,
            scrollWheelZoom: false,
            zoomControl: true,
            attributionControl: true,
        });
        map.attributionControl.setPrefix(false);

        window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 18,
            attribution: "&copy; OpenStreetMap contributors",
        }).addTo(map);

        const pinIcon = window.L.divIcon({
            className: "stayora-map-pin-icon",
            html: '<div class="stayora-map-pin-draggable"></div>',
            iconSize: [24, 24],
            iconAnchor: [12, 12],
        });

        let marker = null;
        let radiusCircle = null;
        let lastPin = pincodeInput ? pincodeInput.value.trim() : "";

        function updateStatus(lat, lng) {
            if (!statusEl) return;
            if (lat === null || lng === null) {
                statusEl.textContent = "Click anywhere on the map to pin your stay's neighbourhood.";
                statusEl.classList.remove("has-pin");
                if (clearBtn) clearBtn.hidden = true;
            } else {
                statusEl.textContent = `Pinned · ${lat.toFixed(4)}, ${lng.toFixed(4)} (drag pin to adjust)`;
                statusEl.classList.add("has-pin");
                if (clearBtn) clearBtn.hidden = false;
            }
        }

        function setPin(lat, lng, syncInputs) {
            const clampedLat = Math.max(-90, Math.min(90, lat));
            const clampedLng = Math.max(-180, Math.min(180, lng));

            if (!marker) {
                marker = window.L.marker([clampedLat, clampedLng], {
                    icon: pinIcon,
                    draggable: true,
                }).addTo(map);

                marker.on("drag", (event) => {
                    const pos = event.target.getLatLng();
                    if (radiusCircle) radiusCircle.setLatLng(pos);
                });

                marker.on("dragend", (event) => {
                    const pos = event.target.getLatLng();
                    latInput.value = pos.lat.toFixed(6);
                    lngInput.value = pos.lng.toFixed(6);
                    if (radiusCircle) radiusCircle.setLatLng(pos);
                    updateStatus(pos.lat, pos.lng);
                });
            } else {
                marker.setLatLng([clampedLat, clampedLng]);
            }

            if (!radiusCircle) {
                radiusCircle = window.L.circle([clampedLat, clampedLng], {
                    radius: 650,
                    color: "#0066cc",
                    weight: 1.5,
                    opacity: 0.5,
                    fillColor: "#0066cc",
                    fillOpacity: 0.12,
                    interactive: false,
                }).addTo(map);
            } else {
                radiusCircle.setLatLng([clampedLat, clampedLng]);
            }

            if (syncInputs) {
                latInput.value = clampedLat.toFixed(6);
                lngInput.value = clampedLng.toFixed(6);
            }
            updateStatus(clampedLat, clampedLng);
        }

        function clearPin() {
            if (marker) {
                map.removeLayer(marker);
                marker = null;
            }
            if (radiusCircle) {
                map.removeLayer(radiusCircle);
                radiusCircle = null;
            }
            latInput.value = "";
            lngInput.value = "";
            lastPin = "";
            updateStatus(null, null);
        }

        if (hasInitialPin) {
            setPin(initLat, initLng, false);
        } else {
            updateStatus(null, null);
        }

        map.on("click", (event) => {
            const { lat, lng } = event.latlng;
            setPin(lat, lng, true);
            if (map.getZoom() < 12) {
                map.setView([lat, lng], 13, { animate: true });
            }
        });

        if (clearBtn) {
            clearBtn.addEventListener("click", clearPin);
        }

        const handleManualCoordInput = () => {
            const lat = latInput.value.trim() !== "" ? Number(latInput.value) : NaN;
            const lng = lngInput.value.trim() !== "" ? Number(lngInput.value) : NaN;
            if (
                Number.isFinite(lat) &&
                Number.isFinite(lng) &&
                lat >= -90 &&
                lat <= 90 &&
                lng >= -180 &&
                lng <= 180
            ) {
                setPin(lat, lng, false);
                map.setView([lat, lng], Math.max(map.getZoom(), 13), { animate: true });
            }
        };

        latInput.addEventListener("change", handleManualCoordInput);
        lngInput.addEventListener("change", handleManualCoordInput);

        if (cityInput) {
            let cityTimer = null;
            cityInput.addEventListener("input", () => {
                if (marker) return;
                if (cityTimer) window.clearTimeout(cityTimer);
                cityTimer = window.setTimeout(() => {
                    const coords = lookupCityCoords(cityInput.value);
                    if (coords) {
                        map.flyTo(coords, 12, { duration: 0.65 });
                    }
                }, 300);
            });
        }

        if (pincodeInput) {
            let pinTimer = null;

            pincodeInput.addEventListener("input", () => {
                if (pinTimer) window.clearTimeout(pinTimer);

                const pin = pincodeInput.value.trim();
                if (!/^[1-9][0-9]{5}$/.test(pin) || pin === lastPin) return;

                pinTimer = window.setTimeout(async () => {
                    if (statusEl) {
                        statusEl.textContent = `Locating pincode ${pin}...`;
                    }

                    try {
                        const res = await fetch(`/host/geocode?pincode=${pin}`);
                        if (!res.ok) {
                            throw new Error("Geocode request failed");
                        }

                        const data = await res.json();
                        if (pincodeInput.value.trim() !== pin) return;

                        if (data.found) {
                            lastPin = pin;
                            setPin(data.lat, data.lng, true);
                            map.flyTo([data.lat, data.lng], 13, { duration: 0.7 });
                        } else if (statusEl) {
                            statusEl.textContent = "Pincode not found. Click on the map to pin manually.";
                        }
                    } catch (err) {
                        if (statusEl) {
                            statusEl.textContent = "Could not locate pincode. Click on the map to pin manually.";
                        }
                    }
                }, 350);
            });
        }
    });
})();
