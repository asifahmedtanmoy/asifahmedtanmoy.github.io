/* =====================================================================
   Unified script.js
   - Profile image modal (scoped)
   - Unified gallery modal (supports multiple thumbnail classes; creates modal if missing)
   - Smooth collapsibles
   - Mobile hamburger nav (robust, supports onclick="toggleMenu(this)")
   ===================================================================== */

/* ------------ PROFILE IMAGE MODAL (scoped to #imgModal) -------------- */
(function profileModal() {
  const modal = document.getElementById('imgModal');
  const img = document.getElementById('profileImg');
  const modalImg = document.getElementById('modalImg');
  if (!modal || !img || !modalImg) return;

  const closeBtn = modal.querySelector('.close'); // scoped close inside imgModal
  const overlay = modal.querySelector('.modal-overlay');
  const shell = modal.querySelector('.modal-shell');

  const openProfile = () => {
    modal._previouslyFocused = document.activeElement;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modal.style.display = 'block';
    if (shell) shell.classList.add('visible');
    if (overlay) overlay.classList.add('visible');
    modalImg.src = img.src || '';
    modalImg.alt = img.alt || '';
    if (closeBtn) closeBtn.focus();
  };

  const closeProfile = () => {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modal.style.display = '';
    if (shell) shell.classList.remove('visible');
    if (overlay) overlay.classList.remove('visible');
    const prev = modal._previouslyFocused;
    if (prev && typeof prev.focus === 'function') prev.focus();
  };

  img.addEventListener('click', openProfile);
  img.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProfile(); }
  });

  if (closeBtn) closeBtn.addEventListener('click', closeProfile);
  if (overlay) overlay.addEventListener('click', closeProfile);

  // legacy: clicking directly on the modal container closes if target equals modal
  window.addEventListener('click', (e) => { if (e.target === modal) closeProfile(); });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal.classList.contains('open')) closeProfile(); });
})();

/* ------------ UNIFIED GALLERY MODAL (create if missing) ------------- */
(function galleryModal() {
  try {
    // helper to create the standard gallery modal HTML
    function makeGalleryModal() {
      const container = document.createElement('div');
      container.id = 'workModal';
      container.className = 'modal';
      container.innerHTML = `
        <div class="modal-overlay"></div>
        <div class="modal-shell" role="dialog" aria-modal="true" aria-label="Image gallery">
          <button class="modal-nav prev" aria-label="Previous image">‹</button>
          <div class="modal-body">
            <img class="modal-img" src="" alt="">
            <div class="modal-caption" aria-live="polite"></div>
          </div>
          <button class="modal-nav next" aria-label="Next image">›</button>
          <button class="close" aria-label="Close image modal">&times;</button>
        </div>
      `;
      document.body.appendChild(container);
      return container;
    }

    // find existing modal or create one
    let galleryModalEl = document.getElementById('workModal');
    if (!galleryModalEl) galleryModalEl = makeGalleryModal();

    // scoped elements (guarded)
    let overlay = galleryModalEl.querySelector('.modal-overlay');
    let shell = galleryModalEl.querySelector('.modal-shell');
    let modalImg = galleryModalEl.querySelector('.modal-img');
    let modalCaption = galleryModalEl.querySelector('.modal-caption');
    let closeBtn = galleryModalEl.querySelector('.close');
    let prevBtn = galleryModalEl.querySelector('.modal-nav.prev');
    let nextBtn = galleryModalEl.querySelector('.modal-nav.next');

    // if any of these critical elements are missing, abort gracefully
    if (!overlay || !shell || !modalImg) return;

    // Collect thumbnails from multiple possible classes so both pages work
    const thumbSelector = '.gallery-img, .work-img, .gallery-thumb, .work-thumb';
    const thumbs = Array.from(document.querySelectorAll(thumbSelector));

    // if no thumbs anywhere, nothing to wire
    if (!thumbs.length) return;

    // helper: get caption from data-caption, figcaption or alt
    const getCaption = (imgEl) => {
      if (!imgEl) return '';
      if (imgEl.dataset && imgEl.dataset.caption) return imgEl.dataset.caption;
      const fig = imgEl.closest('figure');
      const fc = fig ? fig.querySelector('figcaption') : null;
      if (fc && fc.textContent.trim()) return fc.textContent.trim();
      return imgEl.alt || '';
    };

    let currentIndex = 0;

    // open at index
    const openAt = (index, opener) => {
      currentIndex = (index + thumbs.length) % thumbs.length;
      const thumb = thumbs[currentIndex];
      const src = thumb.getAttribute('data-full') || thumb.src;
      const caption = getCaption(thumb);

      // store opener element to restore focus
      galleryModalEl._previouslyFocused = opener || document.activeElement;

      // show modal
      galleryModalEl.classList.add('open');
      shell.classList.add('visible');
      overlay.classList.add('visible');

      // set image + caption (fade in)
      modalImg.style.opacity = '0';
      modalImg.src = src;
      modalImg.alt = thumb.alt || '';
      modalCaption.textContent = caption;

      // focus close button for keyboard users
      if (closeBtn) closeBtn.focus();

      // fade in after load (guard the onload)
      modalImg.onload = () => { requestAnimationFrame(()=>{ modalImg.style.opacity = '1'; }); };
    };

    const closeGallery = () => {
      shell.classList.remove('visible');
      overlay.classList.remove('visible');
      modalImg.style.opacity = '0';
      setTimeout(() => {
        galleryModalEl.classList.remove('open');
        const prev = galleryModalEl._previouslyFocused;
        if (prev && typeof prev.focus === 'function') prev.focus();
      }, 220);
    };

    const showPrev = () => openAt(currentIndex - 1, galleryModalEl._previouslyFocused);
    const showNext = () => openAt(currentIndex + 1, galleryModalEl._previouslyFocused);

    // wire thumbnails (click + keyboard)
    thumbs.forEach((imgEl, idx) => {
      if (!imgEl.hasAttribute('tabindex')) imgEl.setAttribute('tabindex', '0');

      imgEl.addEventListener('click', (e) => {
        e.preventDefault();
        // defensive: if gallery modal element was removed after page load recreate it
        if (!document.getElementById('workModal')) {
          galleryModalEl = makeGalleryModal();
          // re-query scoped elements (the new modal)
          overlay = galleryModalEl.querySelector('.modal-overlay');
          shell = galleryModalEl.querySelector('.modal-shell');
          modalImg = galleryModalEl.querySelector('.modal-img');
          modalCaption = galleryModalEl.querySelector('.modal-caption');
          closeBtn = galleryModalEl.querySelector('.close');
          prevBtn = galleryModalEl.querySelector('.modal-nav.prev');
          nextBtn = galleryModalEl.querySelector('.modal-nav.next');
        }
        galleryModalEl._previouslyFocused = e.currentTarget;
        openAt(idx, e.currentTarget);
      });

      imgEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!document.getElementById('workModal')) {
            galleryModalEl = makeGalleryModal();
            overlay = galleryModalEl.querySelector('.modal-overlay');
            shell = galleryModalEl.querySelector('.modal-shell');
            modalImg = galleryModalEl.querySelector('.modal-img');
            modalCaption = galleryModalEl.querySelector('.modal-caption');
            closeBtn = galleryModalEl.querySelector('.close');
            prevBtn = galleryModalEl.querySelector('.modal-nav.prev');
            nextBtn = galleryModalEl.querySelector('.modal-nav.next');
          }
          galleryModalEl._previouslyFocused = e.currentTarget;
          openAt(idx, e.currentTarget);
        }
      });
    });

    // controls (guarded)
    if (closeBtn) closeBtn.addEventListener('click', closeGallery);
    if (prevBtn) prevBtn.addEventListener('click', (e) => { e.stopPropagation(); showPrev(); });
    if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopPropagation(); showNext(); });

    // overlay / outside click closes (guard for overlay)
    overlay.addEventListener('click', closeGallery);
    galleryModalEl.addEventListener('click', (e) => {
      if (!shell.contains(e.target)) closeGallery();
    });

    // keyboard navigation while open
    document.addEventListener('keydown', (e) => {
      if (!galleryModalEl.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); closeGallery(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); showPrev(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); showNext(); }
    });

  } catch (err) {
    // fail gracefully and report to console for debugging
    console.error('Gallery modal initialization failed:', err);
  }
})(); // end gallery modal block


/* ---------------- SMOOTH COLLAPSIBLES (accessible) ------------------ */
(function collapsibles() {
  const findNextContent = (startEl) => {
    let el = startEl.nextElementSibling;
    while (el) {
      if (el.classList && el.classList.contains('content')) return el;
      el = el.nextElementSibling;
    }
    return null;
  };

  const buttons = Array.from(document.querySelectorAll('.collapsible'));
  // Optional limit on open sections (Projects page: data-max-open="2" on <body>).
  // Opening one more closes the section that was opened longest ago; the two most recent stay open.
  const maxOpen = parseInt(document.body.getAttribute('data-max-open') || '0', 10);
  const openOrder = [];
  const closers = new Map();
  buttons.forEach((button) => {
    const content = findNextContent(button);
    if (!content) return;

    if (!button.hasAttribute('role')) button.setAttribute('role', 'button');
    if (!button.hasAttribute('tabindex')) button.setAttribute('tabindex', '0');
    if (!button.hasAttribute('aria-expanded')) button.setAttribute('aria-expanded', 'false');

    // initial state
    const isExpanded = button.getAttribute('aria-expanded') === 'true';
    content.setAttribute('aria-hidden', String(!isExpanded));
    content.style.overflow = 'hidden';
    content.style.transition = 'max-height 0.28s cubic-bezier(.22,.9,.32,1)';
    content.style.willChange = 'max-height';

    if (isExpanded) {
      content.hidden = false;
      content.style.maxHeight = content.scrollHeight + 'px';
      // after expand finish, let it be flexible
      content.addEventListener('transitionend', function _openEnd(e) {
        if (e.propertyName === 'max-height' && button.getAttribute('aria-expanded') === 'true') {
          content.style.maxHeight = 'none';
        }
        content.removeEventListener('transitionend', _openEnd);
      });
      button.classList.add('active');
    } else {
      content.style.maxHeight = '0px';
      content.hidden = true;
      button.classList.remove('active');
    }

    const open = () => {
      // opening: animate height only (padding appears at once, as before)
      content.style.transition = 'max-height 0.28s cubic-bezier(.22,.9,.32,1)';
      // make visible
      content.hidden = false;
      // force a computed pixel start value to ensure a clean transition
      content.style.maxHeight = content.scrollHeight + 'px';
      // allow the browser to paint and then clear to 'none' after completed
      requestAnimationFrame(() => {
        // if the element was previously 'none', keep it numeric for the animation
        // include the full height of any photo gallery that is still unfolding inside, so the panel opens to its real size in one smooth motion
        let hiddenGallery = 0;
        content.querySelectorAll('.project-gallery--static').forEach((g) => {
          hiddenGallery += Math.max(0, g.scrollHeight - g.clientHeight);
        });
        content.style.maxHeight = (content.scrollHeight + hiddenGallery) + 'px';
      });

      button.setAttribute('aria-expanded','true');
      content.setAttribute('aria-hidden','false');
      button.classList.add('active');

      const onEnd = (e) => {
        if (e.propertyName !== 'max-height') return;
        if (button.getAttribute('aria-expanded') === 'true') {
          content.style.maxHeight = 'none';
        }
        content.removeEventListener('transitionend', onEnd);
      };
      content.addEventListener('transitionend', onEnd);
    };

    const close = () => {
      // closing: shrink padding and margin together with the height, so the panel closes fully smoothly with no jump at the end
      content.style.transition = 'max-height 0.28s cubic-bezier(.22,.9,.32,1), padding 0.28s cubic-bezier(.22,.9,.32,1), margin 0.28s cubic-bezier(.22,.9,.32,1)';
      // If currently 'none', set it to actual height so collapse animates
      const computedMax = getComputedStyle(content).maxHeight;
      if (computedMax === 'none') {
        // set to current pixel height to create a numeric starting point
        content.style.maxHeight = content.scrollHeight + 'px';
        // force reflow to lock that value
        void content.offsetHeight;
      }

      // Now collapse: ensure we start from a pixel height (already set), then set to 0
      // Use rAF to ensure the style change is separated into a new frame so transition runs
      requestAnimationFrame(() => {
        // Small extra rAF helps in some browsers to ensure the transition is triggered
        requestAnimationFrame(() => {
          content.style.maxHeight = '0px';
        });
      });

      button.setAttribute('aria-expanded','false');
      content.setAttribute('aria-hidden','true');
      button.classList.remove('active');

      const onEndHide = (e) => {
        if (e.propertyName !== 'max-height') return;
        // only hide after the collapse finished
        if (button.getAttribute('aria-expanded') === 'false') content.hidden = true;
        content.removeEventListener('transitionend', onEndHide);
      };
      content.addEventListener('transitionend', onEndHide);
    };

    closers.set(button, close);
    if (button.getAttribute('aria-expanded') === 'true') openOrder.push(button);
    const forget = () => { const i = openOrder.indexOf(button); if (i > -1) openOrder.splice(i, 1); };

    const toggle = (e) => {
      if (e && (e.target.tagName === 'A' || e.target.closest && e.target.closest('a'))) return;
      const cur = button.getAttribute('aria-expanded') === 'true';
      if (cur) { close(); forget(); } else {
        open();
        forget(); openOrder.push(button);
        if (maxOpen > 0) {
          while (openOrder.length > maxOpen) {
            const oldest = openOrder.shift();
            const shut = closers.get(oldest);
            if (shut) shut();
          }
        }
        showFromTop();
        // near the end of the page the screen can only scroll once the section has grown, so check again when the opening finishes
        // (skipped if the visitor scrolls by hand in the meantime)
        let moved = false;
        const mark = () => { moved = true; };
        const evs = ['wheel', 'touchstart', 'keydown', 'mousedown'];
        evs.forEach((ev) => window.addEventListener(ev, mark, { passive: true, once: true }));
        const retry = () => { if (!moved) showFromTop(); };
        setTimeout(retry, 340);
        setTimeout(() => { retry(); evs.forEach((ev) => window.removeEventListener(ev, mark)); }, 800);
      }
    };

    // after opening, bring the section's title bar to the top of the screen, so the section is read from its beginning
    const showFromTop = () => {
      const nav = document.querySelector('nav');
      const navPos = nav ? getComputedStyle(nav).position : '';
      const offset = (navPos === 'fixed' || navPos === 'sticky') ? nav.offsetHeight + 12 : 12;
      const target = Math.max(0, button.getBoundingClientRect().top + window.scrollY - offset);
      if (Math.abs(target - window.scrollY) < 4) return;
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    };

    button.addEventListener('click', toggle);
    button.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(e); }
    });

    // on window resize keep open content flexible without jump
    window.addEventListener('resize', () => {
      if (button.getAttribute('aria-expanded') === 'true') {
        // temporarily set numeric height then allow 'none' after repaint
        content.style.maxHeight = content.scrollHeight + 'px';
        requestAnimationFrame(() => {
          content.style.maxHeight = 'none';
        });
      }
    });
  });

  // a link such as projects.html#collapsible-1 (from the Home page) opens that section and shows it from its title
  const hashId = decodeURIComponent((window.location.hash || '').slice(1));
  const target = hashId && document.getElementById(hashId);
  if (target && target.classList.contains('collapsible')) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    setTimeout(() => {
      if (target.getAttribute('aria-expanded') !== 'true') target.click();
      else {
        const nav = document.querySelector('nav');
        const off = nav ? nav.offsetHeight + 12 : 12;
        window.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - off), behavior: 'smooth' });
      }
    }, 80);
  }
})(); // end collapsibles




/* --------------------- MOBILE NAV (hamburger) ----------------------- */
document.addEventListener("DOMContentLoaded", () => {
  const hamburger = document.querySelector(".hamburger");
  const navLinks = document.querySelector(".nav-links");

  if (!hamburger || !navLinks) return;

  // Ensure it's keyboard accessible
  if (!hamburger.hasAttribute('role')) hamburger.setAttribute('role', 'button');
  if (!hamburger.hasAttribute('tabindex')) hamburger.setAttribute('tabindex', '0');
  if (!hamburger.hasAttribute('aria-expanded')) hamburger.setAttribute('aria-expanded', 'false');

  function openMenu() {
    hamburger.classList.add("active");
    navLinks.classList.add("show");
    hamburger.setAttribute('aria-expanded', 'true');
  }
  function closeMenu() {
    hamburger.classList.remove("active");
    navLinks.classList.remove("show");
    hamburger.setAttribute('aria-expanded', 'false');
  }
  function toggleMenu() {
    if (navLinks.classList.contains("show")) closeMenu(); else openMenu();
  }

  // iPhone-friendly: touchend with passive:false so we can prevent subsequent click
  hamburger.addEventListener("touchend", function (e) {
    e.preventDefault(); // stops a delayed click on iOS
    e.stopPropagation();
    toggleMenu();
  }, { passive: false });

  // Desktop + Android click fallback
  hamburger.addEventListener("click", function (e) {
    e.stopPropagation();
    toggleMenu();
  });

  // keyboard support
  hamburger.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleMenu();
    }
  });

  // Close menu when clicking outside (but not when clicking inside nav)
  document.addEventListener("click", function (e) {
    if (!navLinks.contains(e.target) && !hamburger.contains(e.target)) {
      closeMenu();
    }
  }, { passive: true });

  // Optional: close on Escape
  window.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMenu();
  });
});


// ===== Motion effects (added Dec 2026): fade-in on scroll, dots for the phone photo slideshows =====
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 3. reveal on scroll
  if (!reduce && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-reveal');
    var targets = document.querySelectorAll('.container > .section, .interest-card, .skill-card, .project-card');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    targets.forEach(function (t) { t.classList.add('reveal'); io.observe(t); });
  }
  // 1. dots for phone slideshows
  document.querySelectorAll('.project-gallery--static .grid').forEach(function (grid) {
    var figs = grid.querySelectorAll('figure'); if (figs.length < 2) return;
    var dots = document.createElement('div'); dots.className = 'slide-dots';
    figs.forEach(function (_, i) { var s = document.createElement('span'); if (i === 0) s.className = 'on'; dots.appendChild(s); });
    grid.after(dots);
    grid.addEventListener('scroll', function () {
      var i = Math.round(grid.scrollLeft / grid.clientWidth);
      dots.querySelectorAll('span').forEach(function (s, k) { s.classList.toggle('on', k === i); });
    }, { passive: true });
  });
})();

// Back to top button (added Dec 2026): appears after about one screen of scrolling, on every page
(function backToTop() {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  btn.setAttribute('aria-label', 'Back to top');
  btn.title = 'Back to top';
  btn.innerHTML = '<span class="to-top-arrow" aria-hidden="true"></span>';
  document.body.appendChild(btn);
  const update = () => {
    const footer = document.querySelector('footer'); // looked up each time: the script loads before the footer on these pages
    btn.classList.toggle('show', window.scrollY > window.innerHeight * 0.9);
    // when the footer comes into view, rise above it so the footer text and icons stay uncovered
    const overlap = footer ? window.innerHeight - footer.getBoundingClientRect().top : 0;
    btn.style.bottom = overlap > 0 ? (overlap + 12) + 'px' : '';
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
  btn.addEventListener('click', () => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
})();

// Footer email icon (added Dec 2026): same behaviour as the Contacts page Gmail button.
// On a computer a mailto link does nothing unless a mail program is set up, so open Gmail's compose window in a new tab instead.
// On phones the mailto link is kept, which opens the phone's mail app.
(function footerEmail() {
  const isMobile = /Mobi|Android|iPhone|iPad|iPod|Opera Mini|IEMobile/i.test(navigator.userAgent);
  if (isMobile) return;
  document.addEventListener('click', function (ev) {
    const a = ev.target.closest && ev.target.closest('.footer-contact a[href^="mailto:"]');
    if (!a) return;
    ev.preventDefault();
    const to = a.getAttribute('href').replace(/^mailto:/i, '').split(/[?&]/)[0];
    window.open('https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(to), '_blank', 'noopener');
  });
})();

// Menu bar: add a soft shadow once the page is scrolled, so it reads as floating over the content (added Dec 2026)
(function navShadow() {
  const nav = document.querySelector('nav');
  if (!nav) return;
  const update = () => nav.classList.toggle('nav-scrolled', window.scrollY > 4);
  window.addEventListener('scroll', update, { passive: true });
  update();
})();

// Scroll hint (added Dec 2026): on pages marked data-scroll-hint, the open first section can fill the screen, so one second after the page opens the bottom edge fades out with a small bouncing arrow, showing there is more below.
// It goes away for good as soon as the reader scrolls; tapping the arrow moves the page down a little. Shown on any screen, only when a section is hidden below.
(function scrollHint() {
  if (!document.body || !document.body.hasAttribute('data-scroll-hint')) return;
  let used = false;
  const markUsed = () => { used = true; };
  ['wheel', 'touchstart', 'keydown'].forEach((t) => window.addEventListener(t, markUsed, { passive: true, once: true }));
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (used) return;
      const items = Array.from(document.querySelectorAll('.section > h2, .collapsible, .interest-card, .skill-card, .featured-projects > h2, .fp-card, .tech-card, .tech-photo, .see-more-link'));
      if (!items.some((el) => el.getBoundingClientRect().top > window.innerHeight - 40)) return; // nothing hidden below the first screen
      const hint = document.createElement('div');
      hint.className = 'scroll-fade';
      hint.innerHTML = '<button type="button" class="scroll-fade-ring" aria-label="Scroll to the next section"><span class="scroll-fade-chev" aria-hidden="true"></span></button>';
      document.body.appendChild(hint);
      // if a slideshow reaches into the bottom of the screen, drop the white fade (it would wash out the slide titles)
      // and move the arrow to the corner so it does not sit on the slideshow's dots
      const slider = document.querySelector('.interest-slider');
      if (slider && slider.getBoundingClientRect().bottom > window.innerHeight - 130) hint.classList.add('scroll-fade--clear');
      const y0 = window.scrollY;
      const hide = () => {
        hint.classList.remove('show');
        window.removeEventListener('scroll', onScroll);
        setTimeout(() => hint.remove(), 500);
      };
      const onScroll = () => { if (Math.abs(window.scrollY - y0) > 40) hide(); };
      window.addEventListener('scroll', onScroll, { passive: true });
      hint.querySelector('button').addEventListener('click', () => {
        hide();
        // move down a little (about half a screen), not a full section jump
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollBy({ top: Math.round(window.innerHeight * 0.5), behavior: reduce ? 'auto' : 'smooth' });
      });
      requestAnimationFrame(() => requestAnimationFrame(() => hint.classList.add('show')));
    }, 1000);
  });
})();

// Research interests slideshow (added Dec 2026): autoplay every 2 s, swipe or drag, dots, arrows, endless loop.
// Pauses while hovered, focused, touched or when the tab is hidden; no autoplay with reduced motion.
(function interestSlider() {
  const root = document.getElementById('interestSlider');
  if (!root) return;
  const track = root.querySelector('.is-track');
  const slides = Array.from(track.children);
  const dots = Array.from(root.querySelectorAll('.is-dot'));
  const n = slides.length;
  if (n < 2) return;
  const clone = slides[0].cloneNode(true); // copy of the first slide at the end, for an endless loop
  clone.setAttribute('aria-hidden', 'true'); clone.tabIndex = -1;
  track.appendChild(clone);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DELAY = 2000;
  let i = 0, timer = null, paused = false;

  const place = (idx, animate) => {
    track.classList.toggle('is-animating', !!animate);
    track.style.transform = 'translateX(' + (-idx * 100) + '%)';
  };
  const mark = () => {
    dots.forEach((d, k) => d.classList.toggle('active', k === i % n));
    root.dispatchEvent(new CustomEvent('slidechange', { detail: i % n }));
  };
  const go = (idx) => {
    if (idx < 0) { place(n, false); void track.offsetWidth; idx = n - 1; } // from first back to last via the clone
    i = idx; place(i, true); mark();
  };
  track.addEventListener('transitionend', () => {
    if (i >= n) { i = 0; place(0, false); mark(); }
  });
  const next = () => go(i + 1);
  const prev = () => go(i - 1);
  const stop = () => { clearInterval(timer); timer = null; };
  const start = () => { stop(); if (!reduce && !paused && !document.hidden) timer = setInterval(next, DELAY); };

  dots.forEach((d, k) => d.addEventListener('click', () => { go(k); start(); }));
  root.querySelector('.is-next').addEventListener('click', () => { next(); start(); });
  root.querySelector('.is-prev').addEventListener('click', () => { prev(); start(); });
  root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { paused = true; stop(); } });
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { paused = false; start(); } });
  // keyboard focus pauses too (but not the focus a tap or click leaves behind)
  root.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { paused = true; stop(); } });
  root.addEventListener('focusout', () => { if (!root.matches(':hover')) { paused = false; start(); } });
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  // swipe / drag
  let x0 = null, y0 = 0, dx = 0, dragging = false, moved = false;
  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.is-dot, .is-arrow')) return;
    x0 = e.clientX; y0 = e.clientY; dx = 0; dragging = false; moved = false; stop();
  });
  root.addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    const ddx = e.clientX - x0, ddy = e.clientY - y0;
    if (!dragging && Math.abs(ddx) > 8 && Math.abs(ddx) > Math.abs(ddy)) { dragging = true; if (i >= n) { i = 0; } }
    if (!dragging) return;
    dx = ddx; moved = true;
    track.classList.remove('is-animating');
    track.style.transform = 'translateX(calc(' + (-i * 100) + '% + ' + dx + 'px))';
  });
  const end = () => {
    if (x0 === null) return;
    x0 = null;
    if (dragging) {
      const w = root.clientWidth;
      if (dx < -Math.min(60, w * 0.15)) next();
      else if (dx > Math.min(60, w * 0.15)) prev();
      else place(i, true);
    }
    dragging = false;
    start();
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('pointerleave', end);
  // a drag should not count as a click on the slide's link
  root.addEventListener('click', (e) => { if (moved && e.target.closest('.is-slide')) { e.preventDefault(); moved = false; } }, true);

  // let the page steer the slideshow (side-by-side layout): show slide k and hold autoplay for a moment
  let hold = null;
  root.showSlide = (k) => {
    if (k !== i % n) go(k);
    stop(); clearTimeout(hold);
    hold = setTimeout(start, 4000);
  };

  place(0, false); mark(); start();
})();

// Research Interests, wide screens (added Dec 2026): the slideshow follows the card in the middle of the screen
// or the card under the mouse, and the card that matches the current slide is gently highlighted.
(function interestSync() {
  const slider = document.getElementById('interestSlider');
  const cards = Array.from(document.querySelectorAll('.interest-layout .interest-card'));
  if (!slider || !cards.length || !slider.showSlide) return;
  const wide = window.matchMedia('(min-width: 1024px)');
  slider.addEventListener('slidechange', (e) => {
    cards.forEach((c, k) => c.classList.toggle('is-current', wide.matches && k === e.detail));
  });
  let userScrolled = false;
  ['wheel', 'touchmove', 'keydown'].forEach((t) => window.addEventListener(t, () => { userScrolled = true; }, { passive: true }));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (!wide.matches || !userScrolled) return;
      entries.forEach((en) => { if (en.isIntersecting) slider.showSlide(cards.indexOf(en.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    cards.forEach((c) => io.observe(c));
  }
  cards.forEach((c, k) => c.addEventListener('mouseenter', () => { if (wide.matches) slider.showSlide(k); }));
})();
