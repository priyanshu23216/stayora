(function () {
    try {
        var reduced =
            window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) return;

        if (!window.sessionStorage.getItem("stayora_intro_seen")) {
            window.sessionStorage.setItem("stayora_intro_seen", "1");
            document.documentElement.classList.add("stayora-intro-pending");
        }
    } catch (err) {
    }
})();
