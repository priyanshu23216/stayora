document.addEventListener("DOMContentLoaded", () => {
    const coverInput = document.getElementById("coverImage");
    const coverPreview = document.getElementById("coverPreview");
    const galleryInput = document.getElementById("galleryImages");
    const galleryPreview = document.getElementById("galleryPreview");
    const form = document.getElementById("newListingForm");
    const submitBtn = document.getElementById("submitListingBtn");

    function renderFilePreviews(files, container, maxCount) {
        container.textContent = "";
        const selected = Array.from(files).slice(0, maxCount);

        for (const file of selected) {
            if (!file.type.startsWith("image/")) continue;

            const reader = new FileReader();
            reader.onload = (event) => {
                const img = document.createElement("img");
                img.src = event.target.result;
                img.alt = file.name;
                container.appendChild(img);
            };
            reader.readAsDataURL(file);
        }
    }

    if (coverInput && coverPreview) {
        coverInput.addEventListener("change", () => {
            renderFilePreviews(coverInput.files, coverPreview, 1);
        });
    }

    if (galleryInput && galleryPreview) {
        galleryInput.addEventListener("change", () => {
            if (galleryInput.files.length > 6) {
                alert("You can upload up to 6 gallery images at a time. Only the first 6 have been kept.");
                const dt = new DataTransfer();
                Array.from(galleryInput.files)
                    .slice(0, 6)
                    .forEach((f) => dt.items.add(f));
                galleryInput.files = dt.files;
            }
            renderFilePreviews(galleryInput.files, galleryPreview, 6);
        });
    }

    if (form && submitBtn) {
        form.addEventListener("submit", () => {
            const isEdit = submitBtn.textContent.toLowerCase().includes("save");
            if (window.StayoraLoading) {
                const coverCount = coverInput && coverInput.files ? coverInput.files.length : 0;
                const galleryCount = galleryInput && galleryInput.files ? galleryInput.files.length : 0;
                const fileCount = coverCount + galleryCount;
                window.StayoraLoading.setButtonLoading(
                    submitBtn,
                    isEdit ? "Saving..." : "Publishing...",
                    "sm"
                );
                if (fileCount > 0) {
                    const photoWord = fileCount === 1 ? "photo" : "photos";
                    window.StayoraLoading.showStatusPill(
                        `Uploading ${fileCount} ${photoWord}...`,
                        "Optimising images for Stayora",
                        [
                            {
                                delay: 1700,
                                text: isEdit ? "Saving listing changes..." : "Publishing your stay...",
                                sub: "Almost done",
                            },
                        ]
                    );
                } else {
                    window.StayoraLoading.showStatusPill(
                        isEdit ? "Saving listing changes..." : "Publishing your stay...",
                        ""
                    );
                }
                return;
            }
            submitBtn.disabled = true;
            submitBtn.textContent = isEdit ? "Saving Changes..." : "Uploading & Publishing...";
        });
    }
});
