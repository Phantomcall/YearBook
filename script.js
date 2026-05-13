(function () {
  const track = document.getElementById("track");
  const slides = Array.from(track.querySelectorAll(".carousel-slide"));
  const dots = document.getElementById("dots");
  const fill = document.getElementById("progressFill");
  const counterNum = document.getElementById("counterNum");
  const counterName = document.getElementById("counterName");
  const total = slides.length;
  let current = 0;

  /* student names in order */
  const names = slides.map(s => s.querySelector(".slide-name").textContent);

  /* build dots */
  slides.forEach((_, i) => {
    const d = document.createElement("button");
    d.className = "dot" + (i === 0 ? " active" : "");
    d.setAttribute("aria-label", "Go to slide " + (i + 1));
    d.addEventListener("click", () => goTo(i));
    dots.appendChild(d);
  });

  function goTo(n) {
    /* wrap */
    n = ((n % total) + total) % total;

    /* remove active from old */
    slides[current].classList.remove("is-active");
    dots.children[current].classList.remove("active");

    current = n;

    /* add active to new */
    slides[current].classList.add("is-active");
    dots.children[current].classList.add("active");

    /* slide track */
    track.style.transform = `translateX(-${current * 100}%)`;

    /* progress bar */
    fill.style.width = ((current + 1) / total) * 100 + "%";

    /* counter */
    counterNum.textContent =
      String(current + 1).padStart(2, "0") +
      " / " +
      String(total).padStart(2, "0");
    counterName.textContent = names[current];
  }

  /* initialise progress */
  fill.style.width = (1 / total) * 100 + "%";

  /* arrow buttons */
  document
    .querySelector(".carousel-btn.prev")
    .addEventListener("click", () => goTo(current - 1));
  document
    .querySelector(".carousel-btn.next")
    .addEventListener("click", () => goTo(current + 1));

  /* keyboard */
  document.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") goTo(current - 1);
    if (e.key === "ArrowRight") goTo(current + 1);
  });

  /* drag / swipe */
  const wrap = document.getElementById("trackWrap");
  let startX = 0,
    isDragging = false,
    movedX = 0;

  wrap.addEventListener("mousedown", e => {
    isDragging = true;
    startX = e.clientX;
    movedX = 0;
  });
  wrap.addEventListener("mousemove", e => {
    if (isDragging) movedX = e.clientX - startX;
  });
  wrap.addEventListener("mouseup", () => {
    if (isDragging) {
      if (movedX < -50) goTo(current + 1);
      else if (movedX > 50) goTo(current - 1);
      isDragging = false;
    }
  });
  wrap.addEventListener("mouseleave", () => {
    isDragging = false;
  });

  wrap.addEventListener(
    "touchstart",
    e => {
      startX = e.touches[0].clientX;
      movedX = 0;
    },
    { passive: true },
  );
  wrap.addEventListener(
    "touchmove",
    e => {
      movedX = e.touches[0].clientX - startX;
    },
    { passive: true },
  );
  wrap.addEventListener("touchend", () => {
    if (movedX < -50) goTo(current + 1);
    else if (movedX > 50) goTo(current - 1);
  });
})();
