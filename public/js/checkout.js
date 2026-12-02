// Stayora Checkout Page Script (100% CSP-compliant, no inline handlers)

const timerEl = document.getElementById("sessionTimer");
const confirmForm = document.getElementById("checkoutConfirmForm");
const agreeCheckbox = document.getElementById("poaAgreement");
const agreeErrorEl = document.getElementById("agreementError");
const confirmBtn = document.getElementById("confirmPoaBtn");
const processingOverlay = document.getElementById("processingOverlay");
const expiredBanner = document.getElementById("sessionExpiredBanner");

const openCancelBtn = document.getElementById("openCancelBtn");
const cancelModal = document.getElementById("cancelModal");
const stayOnCheckoutBtn = document.getElementById("stayOnCheckoutBtn");

// 1. Live Checkout Session Countdown Timer
if (timerEl) {
    let remainingSeconds = Number(timerEl.getAttribute("data-remaining-seconds")) || 0;

    function renderTimer() {
        const safeSeconds = Math.max(0, remainingSeconds);
        const mins = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
        const secs = String(safeSeconds % 60).padStart(2, "0");
        timerEl.textContent = `${mins}:${secs}`;

        if (safeSeconds <= 0) {
            timerEl.classList.remove("is-warning");
            timerEl.classList.add("is-expired");
            if (expiredBanner) expiredBanner.classList.remove("is-hidden");
            if (confirmBtn) confirmBtn.disabled = true;
            return false;
        }

        if (safeSeconds <= 120) {
            timerEl.classList.add("is-warning");
        }
        return true;
    }

    renderTimer();

    const intervalId = window.setInterval(() => {
        remainingSeconds -= 1;
        const stillActive = renderTimer();
        if (!stillActive) {
            window.clearInterval(intervalId);
        }
    }, 1000);
}

// 2. Agreement Validation & Submit Processing Overlay
if (agreeCheckbox && agreeErrorEl) {
    agreeCheckbox.addEventListener("change", () => {
        if (agreeCheckbox.checked) {
            agreeErrorEl.classList.add("is-hidden");
        }
    });
}

if (confirmForm) {
    confirmForm.addEventListener("submit", (event) => {
        if (agreeCheckbox && !agreeCheckbox.checked) {
            event.preventDefault();
            if (agreeErrorEl) {
                agreeErrorEl.classList.remove("is-hidden");
            }
            return;
        }

        if (confirmBtn) {
            confirmBtn.disabled = true;
        }
        if (processingOverlay) {
            processingOverlay.classList.remove("is-hidden");
        }
    });
}

// 3. Cancel Checkout Modal
if (openCancelBtn && cancelModal) {
    openCancelBtn.addEventListener("click", () => {
        cancelModal.classList.remove("is-hidden");
    });
}

if (stayOnCheckoutBtn && cancelModal) {
    stayOnCheckoutBtn.addEventListener("click", () => {
        cancelModal.classList.add("is-hidden");
    });
}

if (cancelModal) {
    cancelModal.addEventListener("click", (event) => {
        if (event.target === cancelModal) {
            cancelModal.classList.add("is-hidden");
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !cancelModal.classList.contains("is-hidden")) {
            cancelModal.classList.add("is-hidden");
        }
    });
}
