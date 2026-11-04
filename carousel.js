(function () {
    const carousel = document.querySelector(".carousel");
    if (!carousel) return;

    const viewport = carousel.querySelector(".carousel-viewport");
    const track = carousel.querySelector(".carousel-track");
    const slides = Array.from(carousel.querySelectorAll(".carousel-slide"));
    const dotsWrap = carousel.querySelector(".carousel-dots");

    const AUTOPLAY_MS = 5000;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let index = 0;
    let timer = null;

    // Build dots
    const dots = slides.map(function (_, i) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", "Go to slide " + (i + 1));
        dot.addEventListener("click", function () {
            goTo(i);
            restartAutoplay();
        });
        dotsWrap.appendChild(dot);
        return dot;
    });

    function goTo(i) {
        index = (i + slides.length) % slides.length;
        track.style.transform = "translateX(-" + index * 100 + "%)";
        slides.forEach(function (slide, n) {
            slide.setAttribute("aria-hidden", n === index ? "false" : "true");
        });
        dots.forEach(function (dot, n) {
            dot.classList.toggle("active", n === index);
            dot.setAttribute("aria-selected", n === index ? "true" : "false");
        });
    }

    function next() { goTo(index + 1); }
    function prev() { goTo(index - 1); }

    function startAutoplay() {
        if (reducedMotion || timer) return;
        timer = setInterval(next, AUTOPLAY_MS);
    }

    function stopAutoplay() {
        clearInterval(timer);
        timer = null;
    }

    function restartAutoplay() {
        stopAutoplay();
        startAutoplay();
    }

    // Pause on hover / focus
    carousel.addEventListener("mouseenter", stopAutoplay);
    carousel.addEventListener("mouseleave", startAutoplay);
    carousel.addEventListener("focusin", stopAutoplay);
    carousel.addEventListener("focusout", startAutoplay);

    // Keyboard arrows
    carousel.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { next(); restartAutoplay(); }
        if (e.key === "ArrowLeft") { prev(); restartAutoplay(); }
    });

    // Touch swipe
    let startX = 0;
    viewport.addEventListener("touchstart", function (e) {
        startX = e.touches[0].clientX;
    }, { passive: true });

    viewport.addEventListener("touchend", function (e) {
        const diff = e.changedTouches[0].clientX - startX;
        if (Math.abs(diff) > 50) {
            diff < 0 ? next() : prev();
            restartAutoplay();
        }
    });

    // Pause when the tab is hidden
    document.addEventListener("visibilitychange", function () {
        document.hidden ? stopAutoplay() : startAutoplay();
    });

    goTo(0);
    startAutoplay();
})();