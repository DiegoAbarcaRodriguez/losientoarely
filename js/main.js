// ===== CONFIG: edita aquí los datos personales =====
const CONFIG = {
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
};

// ===== Background music: starts only when she taps the music button
//      (iOS blocks autoplay without a direct tap), pauses while any
//      video is playing, and resumes after the video if she had it on =====
const BgMusic = (() => {
  const audio = document.getElementById('bg-music');
  const toggleBtn = document.getElementById('music-toggle');
  const hint = document.getElementById('music-hint');
  audio.volume = 0.5;

  let wantsMusic = false; // true once she has pressed play at least once

  function updateButton() {
    const playing = !audio.paused && !audio.ended;
    toggleBtn.textContent = playing ? '🔇' : '🎵';
    toggleBtn.setAttribute('aria-label', playing ? 'Pausar música' : 'Reproducir música');
  }

  function play() {
    const firstTime = !wantsMusic;
    wantsMusic = true;
    if (firstTime && hint) hint.classList.add('hidden');
    if (anyVideoPlaying()) return;
    audio.play().catch(() => {});
  }

  function pause() {
    audio.pause();
  }

  function attemptResume() {
    if (wantsMusic) play();
  }

  function anyVideoPlaying() {
    return Array.from(document.querySelectorAll('video')).some(
      v => !v.paused && !v.ended
    );
  }

  toggleBtn.addEventListener('click', () => {
    if (audio.paused) {
      play();
    } else {
      wantsMusic = false;
      pause();
    }
  });

  audio.addEventListener('play', updateButton);
  audio.addEventListener('pause', updateButton);
  updateButton();

  return { pause, attemptResume };
})();

// ===== Floating hearts background =====
function spawnFloatingHearts() {
  const field = document.getElementById('heart-field');
  if (!field || CONFIG.reducedMotion) return;

  const isMobile = window.innerWidth < 600;
  const maxHearts = isMobile ? 12 : 22;
  let active = 0;
  let paused = document.hidden;

  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
  });

  function spawn() {
    if (paused || active >= maxHearts) return;
    active++;
    const heart = document.createElement('div');
    heart.className = 'floating-heart';
    heart.innerHTML = '❤';
    const size = 12 + Math.random() * 18;
    heart.style.left = Math.random() * 100 + 'vw';
    heart.style.fontSize = size + 'px';
    const duration = 7 + Math.random() * 6;
    heart.style.animationDuration = duration + 's';
    field.appendChild(heart);
    setTimeout(() => {
      heart.remove();
      active--;
    }, duration * 1000 + 200);
  }

  setInterval(spawn, 900);
}

// ===== Slider =====
const Slider = (() => {
  const track = document.getElementById('track');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const prevBtn = document.getElementById('nav-prev');
  const nextBtn = document.getElementById('nav-next');
  const dotsWrap = document.getElementById('progress-dots');
  let current = 0;

  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'dot';
    dot.type = 'button';
    dot.setAttribute('aria-label', 'Ir a diapositiva ' + (i + 1));
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  function pauseAllVideos() {
    document.querySelectorAll('video').forEach(v => v.pause());
  }

  document.querySelectorAll('video').forEach((video) => {
    video.addEventListener('play', () => BgMusic.pause());
    video.addEventListener('pause', () => BgMusic.attemptResume());
    video.addEventListener('ended', () => BgMusic.attemptResume());
  });

  // ===== Auto-advance: moves to the next slide on its own after a pause,
  //      so she can get through it even without tapping the nav buttons.
  //      Skipped on the cover (she chooses when to start), on the photo
  //      carousel (it has its own pace) and on any slide with a video
  //      (never pull her away from something she's reading/watching). =====
  const AUTO_ADVANCE_MS = 7000;
  let autoTimer = null;

  function slideHasVideoOrCarousel(slideEl) {
    return !!slideEl.querySelector('video, .carousel');
  }

  function shouldAutoAdvance(index) {
    if (index === 0 || index === slides.length - 1) return false;
    return !slideHasVideoOrCarousel(slides[index]);
  }

  function stopAuto() {
    clearTimeout(autoTimer);
  }

  function startAuto() {
    stopAuto();
    if (CONFIG.reducedMotion || document.hidden) return;
    if (!shouldAutoAdvance(current)) return;
    autoTimer = setTimeout(next, AUTO_ADVANCE_MS);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAuto();
    else startAuto();
  });

  function render() {
    track.style.transform = `translateX(-${current * 100}vw)`;
    slides.forEach((s, i) => s.classList.toggle('active', i === current));
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === slides.length - 1;
    pauseAllVideos();
    startAuto();

    if (current === 1) animateHonestyLines();
  }

  function goTo(index) {
    if (index < 0 || index >= slides.length) return;
    current = index;
    render();
  }

  function next() { goTo(current + 1); }
  function prevSlide() { goTo(current - 1); }

  prevBtn.addEventListener('click', prevSlide);
  nextBtn.addEventListener('click', next);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prevSlide();
  });

  // touch swipe
  let touchStartX = 0;
  let touchStartY = 0;
  let swiping = false;

  const sliderEl = document.getElementById('slider');
  sliderEl.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    swiping = true;
  }, { passive: true });

  sliderEl.addEventListener('touchmove', (e) => {
    if (!swiping) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) > Math.abs(dy)) {
      // horizontal swipe intent: prevent vertical page scroll interference
      e.preventDefault();
    }
  }, { passive: false });

  sliderEl.addEventListener('touchend', (e) => {
    if (!swiping) return;
    swiping = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) next(); else prevSlide();
    }
  });

  render();

  return { goTo, next, prevSlide };
})();

// ===== Honesty reveal lines =====
let honestyAnimated = false;
function animateHonestyLines() {
  if (honestyAnimated) return;
  honestyAnimated = true;
  const lines = document.querySelectorAll('#honesty-lines .line');
  lines.forEach((line, i) => {
    setTimeout(() => line.classList.add('shown'), i * 500);
  });
}

// ===== Start button =====
document.getElementById('start-btn').addEventListener('click', () => Slider.next());

// ===== Photo carousel =====
(() => {
  const track = document.getElementById('carousel-track');
  const slides = Array.from(track.children);
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const dotsWrap = document.getElementById('carousel-dots');
  let current = 0;
  let autoTimer = null;

  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'dot';
    dot.type = 'button';
    dot.addEventListener('click', () => goTo(i, true));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  function render() {
    track.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
  }

  function goTo(index, userAction) {
    current = (index + slides.length) % slides.length;
    render();
    if (userAction) restartAuto();
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  prevBtn.addEventListener('click', () => goTo(current - 1, true));
  nextBtn.addEventListener('click', () => goTo(current + 1, true));

  function startAuto() {
    if (CONFIG.reducedMotion) return;
    autoTimer = setInterval(next, 4000);
  }
  function stopAuto() { clearInterval(autoTimer); }
  function restartAuto() { stopAuto(); startAuto(); }

  const carousel = document.getElementById('carousel');
  carousel.addEventListener('mouseenter', stopAuto);
  carousel.addEventListener('mouseleave', startAuto);

  // touch swipe
  // stopPropagation keeps this gesture from also bubbling up to the main
  // slider's own swipe handler (which would otherwise also change the
  // whole slide at the same time — very noticeable on iPhone).
  let startX = 0;
  carousel.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    stopAuto();
    e.stopPropagation();
  }, { passive: true });
  carousel.addEventListener('touchmove', (e) => {
    e.stopPropagation();
  }, { passive: true });
  carousel.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) {
      if (dx < 0) next(); else prev();
    }
    startAuto();
    e.stopPropagation();
  });

  render();
  startAuto();
})();

// ===== Init =====
spawnFloatingHearts();
