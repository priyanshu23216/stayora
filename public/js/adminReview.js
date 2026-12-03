document.addEventListener("DOMContentLoaded", () => {
    const openBtn = document.getElementById("openRejectModalBtn");
    const modal = document.getElementById("rejectPropertyModal");
    const cancelBtn = document.getElementById("rejectModalCancel");
    const submitBtn = document.getElementById("rejectModalSubmit");
    const form = document.getElementById("rejectPropertyForm");
    const reasonInput = document.getElementById("rejectionReason");
    const charCount = document.getElementById("rejectCharCount");

    if (!openBtn || !modal || !cancelBtn || !submitBtn || !form || !reasonInput) {
        return;
    }

    function openModal() {
        modal.hidden = false;
        document.body.classList.add("stayora-modal-open");

        window.requestAnimationFrame(() => {
            modal.classList.add("is-open");
            reasonInput.focus();
        });
    }

    function closeModal() {
        modal.classList.remove("is-open");
        document.body.classList.remove("stayora-modal-open");

        window.setTimeout(() => {
            if (!modal.classList.contains("is-open")) {
                modal.hidden = true;
            }
        }, 200);
    }

    openBtn.addEventListener("click", openModal);
    cancelBtn.addEventListener("click", closeModal);

    modal.addEventListener("click", (event) => {
        if (event.target === modal) {
            closeModal();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !modal.hidden) {
            closeModal();
        }
    });

    if (charCount) {
        reasonInput.addEventListener("input", () => {
            charCount.textContent = `${reasonInput.value.length} / 500`;
        });
    }

    form.addEventListener("submit", () => {
        submitBtn.disabled = true;
        submitBtn.textContent = "Rejecting...";
    });
});
