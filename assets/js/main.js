/**
 * SVVK Heritage Portal - World-Class Motion, Interactive Search, Functional Forms & CMS Hydration
 */

const CMS_STORAGE_KEY = 'svvk_cms_content_v1';
const ENQUIRIES_STORAGE_KEY = 'svvk_enquiries_v1';
const slideshowTimers = new WeakMap();
let latestCmsData = null;

const DIRECTORY_PAGES = [
  { title: 'Home — Flagship Portal', subtitle: 'Hero, Stats, Leadership, Spotlight, Board Results & Admission Form', url: 'index.html', icon: 'fa-house', category: 'Page' },
  { title: 'About Us & School Ideals', subtitle: 'Vision, Aim, Mission, Objectives & Management Messages', url: 'about.html', icon: 'fa-landmark', category: 'Page' },
  { title: 'Infrastructure & Campus Facilities', subtitle: 'Classrooms, Science & Math Labs, Library, Yoga & Safety Certificates', url: 'infrastructure.html', icon: 'fa-building-columns', category: 'Page' },
  { title: 'Faculty & Staff Directory (36 Members)', subtitle: 'Searchable directory of Principal, TGT, PRT, NTT, PET & Physician', url: 'staff.html', icon: 'fa-chalkboard-user', category: 'Page' },
  { title: 'Student Strength & Demographics (588)', subtitle: 'Class-wise enrollment breakdown from Bal Vatika to Class 10', url: 'students.html', icon: 'fa-users', category: 'Page' },
  { title: 'Photo Gallery & Campus Life', subtitle: 'Filterable campus memories with full-screen keyboard lightbox', url: 'gallery.html', icon: 'fa-images', category: 'Page' },
  { title: 'News, Circulars & Academic Calendar', subtitle: 'Latest announcements, 2027–28 Admissions & CBSE milestones', url: 'events.html', icon: 'fa-bullhorn', category: 'Page' },
  { title: 'CBSE Mandatory Public Disclosure', subtitle: 'Appendix IX General Info, 10 Statutory PDFs & 7-Year Board Results', url: 'disclosure.html', icon: 'fa-file-shield', category: 'Page' },
  { title: 'CBSE Affiliation Status (830680)', subtitle: 'Affiliation No. 830680, School Code 45776 & Trust Records', url: 'affiliation.html', icon: 'fa-certificate', category: 'Page' },
  { title: 'Contact Us & Campus Map', subtitle: 'Helpline 8050209870, Landline 08027931778, Visiting Hours & Map', url: 'contact.html', icon: 'fa-location-dot', category: 'Page' },
  { title: 'Exact School Location (Google Maps)', subtitle: 'Open or share SVVK Hoskote exact pin on Google Maps', url: 'https://maps.app.goo.gl/kk7MsKMNNrvvaXso6', icon: 'fa-map-pin', category: 'Location', external: true },
  { title: 'Online Admission Enquiry Form (2027–28)', subtitle: 'Apply for Bal Vatika (Pre-KG/LKG/UKG) to Class 10', url: 'index.html#admission', icon: 'fa-graduation-cap', category: 'Action' },
  { title: 'Fee Structure 2026–27 (Official PDF)', subtitle: 'View or download annual fee structure document', url: 'https://vivekedu.org/documents/fee-structur-2026.pdf', icon: 'fa-file-pdf', category: 'Document', external: true },
  { title: 'Academic Calendar 2026–27 (Official PDF)', subtitle: 'Term schedules, holidays and assessment dates', url: 'https://vivekedu.org/documents/Academic-calender-2026-27.pdf', icon: 'fa-calendar-days', category: 'Document', external: true },
  { title: 'Website Admin CMS Portal', subtitle: 'Manage website content, leadership, photos, notices & enquiries', url: 'admin.html', icon: 'fa-sliders', category: 'Admin' }
];

const FACULTY_QUICK_LIST = [
  { name: 'Tejigoudar Ashwini Marigoudar', role: 'Principal · M.Sc B.Ed · 14 Years Experience' },
  { name: 'S. Nagaraja Guptha', role: 'Secretary · SVVK Trust' },
  { name: 'Bhagyashree', role: 'Wellness Teacher · MA' },
  { name: 'Jalajakshi B', role: 'Special Educator · B.A B.Ed IDD' },
  { name: 'Likhitha M G', role: 'TGT · B.E B.Ed' },
  { name: 'Dhanya Chaliyan', role: 'TGT · MA B.Ed' },
  { name: 'Sowmyashree H M', role: 'TGT · M.Sc B.Ed' },
  { name: 'Shiral Sumitra Mahesh', role: 'TGT · BA B.Ed' },
  { name: 'Arathi Baradi', role: 'TGT · B.A B.Ed' },
  { name: 'Shobha V', role: 'TGT · M A B.Ed' },
  { name: 'Swetha B P', role: 'TGT · M.A B.Ed' },
  { name: 'Santosh Kumar J D', role: 'TGT · B.Sc B.Ed' },
  { name: 'Vidya G', role: 'TGT · BA B.Ed' },
  { name: 'Shivakumar M', role: 'TGT · MA B.Ed' },
  { name: 'Ashwini A', role: 'TGT · MSC B.Ed' },
  { name: 'Manjunatha G', role: 'TGT · MA B.Ed' },
  { name: 'Ashok G N', role: 'PRT · BA B.PED' },
  { name: 'Karthik M', role: 'PRT · BA B.PED' },
  { name: 'Lokesh V', role: 'PRT · B.com B.Lib' },
  { name: 'Shilpa N', role: 'PRT · MSc B.Ed' },
  { name: 'Nalini N', role: 'PRT · BA D.Ed' }
];

document.addEventListener('DOMContentLoaded', async () => {
  initScrollProgress();
  initNavbar();
  initCounters();
  initBackgroundSlideshows();
  initSlideshows();
  initGalleryAndLightbox();
  initStaffFilter();
  initStudentWingTools();
  initDisclosureFilter();
  initNoticesFilter();
  initEnquiryForm();
  initAccordion();
  initBackToTop();
  initScrollReveal();
  initCardTiltAndSpotlight();
  initHeritageParticles();
  initCopyButtons();
  initQuickSearch();
  initLeadershipToggles();

  // Hydrate dynamic CMS updates (from local server API or localStorage fallback)
  await hydrateCMS();
});

// 1. Scroll Progress Bar + Back-to-Top Ring + Subtle Hero Parallax
function initScrollProgress() {
  const bar = document.getElementById('scrollProgress');
  const ring = document.getElementById('backToTopRing');
  const heroBg = document.querySelector('[data-parallax-bg]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const circumference = 2 * Math.PI * 20;

  if (ring) {
    ring.style.strokeDasharray = `${circumference}`;
    ring.style.strokeDashoffset = `${circumference}`;
  }

  let ticking = false;
  const update = () => {
    ticking = false;
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

    if (bar) {
      bar.style.width = `${pct * 100}%`;
    }
    if (ring) {
      ring.style.strokeDashoffset = `${circumference * (1 - pct)}`;
    }
    if (heroBg && !reduceMotion && scrollTop < 900) {
      heroBg.style.transform = `translate3d(0, ${Math.round(scrollTop * 0.14)}px, 0)`;
    }
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

// 2. Non-Blocking Scroll Reveal with Stagger Delay
function initScrollReveal() {
  const nodes = document.querySelectorAll('.reveal');
  if (!nodes.length) return;

  nodes.forEach(el => {
    const delay = el.getAttribute('data-delay');
    if (delay) el.style.setProperty('--delay', `${delay}ms`);
  });

  if (!('IntersectionObserver' in window)) {
    nodes.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
  nodes.forEach(el => observer.observe(el));
}

// 3. Navbar & Mobile Drawer
function initNavbar() {
  const nav = document.getElementById('mainNav');
  const mobileBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const closeMenuBtn = document.getElementById('closeMobileMenu');

  if (nav) {
    const onScroll = () => {
      nav.classList.toggle('is-scrolled', window.scrollY > 24);
      nav.classList.toggle('shadow-md', window.scrollY > 24);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  const openMenu = () => {
    if (!mobileMenu) return;
    mobileMenu.classList.remove('translate-x-full');
    document.body.classList.add('overflow-hidden');
  };

  const closeMenu = () => {
    if (!mobileMenu) return;
    mobileMenu.classList.add('translate-x-full');
    document.body.classList.remove('overflow-hidden');
  };

  if (mobileBtn) mobileBtn.addEventListener('click', openMenu);
  if (closeMenuBtn) closeMenuBtn.addEventListener('click', closeMenu);
  if (mobileMenu) {
    mobileMenu.addEventListener('click', (e) => {
      if (e.target === mobileMenu) closeMenu();
    });
  }
  document.querySelectorAll('.mobile-nav-link').forEach(link => {
    link.addEventListener('click', closeMenu);
  });
}

// 4. Stats Counters + Animated Progress Bars
function initCounters() {
  const counters = document.querySelectorAll('.stat-counter');
  const bars = document.querySelectorAll('[data-bar-width]');
  if (!counters.length && !bars.length) return;
  let started = false;

  const animate = (counter) => {
    const target = parseInt(counter.getAttribute('data-target') || '0', 10);
    const suffix = counter.getAttribute('data-suffix') || '';
    const startVal = parseInt(counter.getAttribute('data-start') || '0', 10);
    const duration = 1500;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = `${Math.round(startVal + (target - startVal) * eased)}${suffix}`;
      if (progress < 1) requestAnimationFrame(step);
      else counter.textContent = `${target}${suffix}`;
    };
    requestAnimationFrame(step);
  };

  const trigger = () => {
    if (started) return;
    started = true;
    counters.forEach(animate);
    bars.forEach(b => {
      b.style.width = b.getAttribute('data-bar-width');
    });
  };

  const statsSection = document.getElementById('statsSection');
  if (statsSection && 'IntersectionObserver' in window) {
    const obs = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        trigger();
        obs.disconnect();
      }
    }, { threshold: 0.18 });
    obs.observe(statsSection);
  } else {
    trigger();
  }
}

// 5. Reliable Background & Gurukul-Style Hero Slideshows (setInterval + Swipe + Progress)
function initBackgroundSlideshows() {
  document.querySelectorAll('[data-bg-slideshow]').forEach(section => {
    const prevTimer = slideshowTimers.get(section);
    if (prevTimer) clearInterval(prevTimer);

    const slides = Array.from(section.querySelectorAll('.hero-carousel-slide, .bg-slide'));
    if (!slides.length) return;

    const prevBtn = section.querySelector('[data-bg-prev]');
    const nextBtn = section.querySelector('[data-bg-next]');
    const pauseBtn = section.querySelector('[data-bg-pause]');
    const titleEl = section.querySelector('[data-bg-title]');
    const counterEl = section.querySelector('[data-bg-counter]');
    const dotsWrap = section.querySelector('[data-bg-dots]');
    const progressEl = section.querySelector('[data-bg-progress]');
    const intervalMs = parseInt(section.getAttribute('data-interval') || '4500', 10);

    let current = Math.max(0, slides.findIndex(s => s.classList.contains('is-active')));
    let isPaused = false;
    let hovering = false;
    let dots = [];

    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      slides.forEach((_, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Slide ${idx + 1}`);
        dot.onclick = () => goTo(idx);
        dotsWrap.appendChild(dot);
        dots.push(dot);
      });
    }

    function restartProgressBar() {
      if (!progressEl) return;
      progressEl.style.transition = 'none';
      progressEl.style.width = '0%';
      void progressEl.offsetWidth;
      if (!isPaused && !hovering && slides.length > 1) {
        progressEl.style.transition = `width ${intervalMs}ms linear`;
        progressEl.style.width = '100%';
      }
    }

    function render() {
      slides.forEach((s, idx) => s.classList.toggle('is-active', idx === current));
      dots.forEach((dot, idx) => {
        dot.className = idx === current
          ? 'h-1.5 w-7 sm:w-10 rounded-full bg-[#cc0000] transition-all duration-300 shadow'
          : 'h-1.5 w-4 sm:w-7 rounded-full bg-white/85 hover:bg-white transition-all duration-300 shadow-sm border border-stone-300/60';
      });
      if (titleEl) {
        titleEl.textContent = slides[current].getAttribute('data-title') || '';
      }
      if (counterEl) {
        counterEl.textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      }
      restartProgressBar();
    }

    function goTo(index) {
      current = (index + slides.length) % slides.length;
      render();
    }

    if (prevBtn) prevBtn.onclick = () => goTo(current - 1);
    if (nextBtn) nextBtn.onclick = () => goTo(current + 1);
    if (pauseBtn) {
      pauseBtn.onclick = () => {
        isPaused = !isPaused;
        pauseBtn.innerHTML = isPaused ? '<i class="fa-solid fa-play text-xs"></i>' : '<i class="fa-solid fa-pause text-xs"></i>';
        restartProgressBar();
      };
    }

    section.onmouseenter = () => { hovering = true; restartProgressBar(); };
    section.onmouseleave = () => { hovering = false; restartProgressBar(); };

    // Touch swipe support
    let touchX = null;
    section.ontouchstart = (e) => { touchX = e.touches[0].clientX; };
    section.ontouchend = (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 45) goTo(dx < 0 ? current + 1 : current - 1);
    };

    render();
    if (slides.length > 1) {
      const id = setInterval(() => {
        if (!isPaused && !hovering && !document.hidden) {
          goTo(current + 1);
        }
      }, intervalMs);
      slideshowTimers.set(section, id);
    }
  });
}

// 6. Foreground Showcase Slideshows (setInterval + Swipe + Progress Bar + Non-overlapping Controls)
function initSlideshows() {
  document.querySelectorAll('[data-slideshow]').forEach(container => {
    const prevTimer = slideshowTimers.get(container);
    if (prevTimer) clearInterval(prevTimer);

    const slides = Array.from(container.querySelectorAll('[data-slide]'));
    if (!slides.length) return;

    const prevBtn = container.querySelector('[data-slide-prev]');
    const nextBtn = container.querySelector('[data-slide-next]');
    const pauseBtn = container.querySelector('[data-slide-pause]');
    const dotsWrap = container.querySelector('[data-slide-dots]');
    const thumbs = Array.from(container.querySelectorAll('[data-thumb-index]'));
    const counterEl = container.querySelector('[data-slide-counter]');
    const titleEl = container.querySelector('[data-slide-title]');
    const descEl = container.querySelector('[data-slide-desc]');
    const tagEl = container.querySelector('[data-slide-tag]');
    const progressEl = container.querySelector('[data-slide-progress]');

    const intervalMs = parseInt(container.getAttribute('data-interval') || '4500', 10);
    let current = Math.max(0, slides.findIndex(s => s.classList.contains('is-active')));
    let isPaused = false;
    let hovering = false;

    let dots = [];
    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      slides.forEach((_, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', `Slide ${idx + 1}`);
        btn.onclick = () => goTo(idx);
        dotsWrap.appendChild(btn);
        dots.push(btn);
      });
    }

    function restartProgressBar() {
      if (!progressEl) return;
      progressEl.style.transition = 'none';
      progressEl.style.width = '0%';
      void progressEl.offsetWidth;
      if (!isPaused && !hovering && slides.length > 1 && intervalMs > 0) {
        progressEl.style.transition = `width ${intervalMs}ms linear`;
        progressEl.style.width = '100%';
      }
    }

    function render() {
      slides.forEach((s, idx) => s.classList.toggle('is-active', idx === current));
      dots.forEach((dot, idx) => {
        dot.className = idx === current
          ? 'h-1.5 w-8 rounded-full bg-brand-maroon transition-all duration-300'
          : 'h-1.5 w-4 rounded-full bg-stone-300 hover:bg-brand-maroon/60 transition-all duration-300';
      });
      thumbs.forEach(thumb => {
        const idx = parseInt(thumb.getAttribute('data-thumb-index') || '-1', 10);
        thumb.classList.toggle('is-active', idx === current);
      });
      if (counterEl) {
        counterEl.textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      }
      const active = slides[current];
      if (titleEl && active.hasAttribute('data-title')) titleEl.textContent = active.getAttribute('data-title');
      if (descEl && active.hasAttribute('data-desc')) descEl.textContent = active.getAttribute('data-desc');
      if (tagEl && active.hasAttribute('data-tag')) tagEl.textContent = active.getAttribute('data-tag');
      restartProgressBar();
    }

    function goTo(index) {
      current = (index + slides.length) % slides.length;
      render();
    }

    if (prevBtn) prevBtn.onclick = () => goTo(current - 1);
    if (nextBtn) nextBtn.onclick = () => goTo(current + 1);
    thumbs.forEach(thumb => {
      thumb.onclick = () => goTo(parseInt(thumb.getAttribute('data-thumb-index') || '0', 10));
    });
    if (pauseBtn) {
      pauseBtn.onclick = () => {
        isPaused = !isPaused;
        pauseBtn.innerHTML = isPaused ? '<i class="fa-solid fa-play text-xs"></i>' : '<i class="fa-solid fa-pause text-xs"></i>';
        restartProgressBar();
      };
    }

    container.onmouseenter = () => { hovering = true; restartProgressBar(); };
    container.onmouseleave = () => { hovering = false; restartProgressBar(); };

    // Touch swipe support on stage
    const stage = container.querySelector('.slideshow-stage');
    if (stage) {
      let touchX = null;
      stage.ontouchstart = (e) => { touchX = e.touches[0].clientX; };
      stage.ontouchend = (e) => {
        if (touchX === null) return;
        const dx = e.changedTouches[0].clientX - touchX;
        touchX = null;
        if (Math.abs(dx) > 40) goTo(dx < 0 ? current + 1 : current - 1);
      };
    }

    render();
    if (slides.length > 1 && intervalMs > 0) {
      const id = setInterval(() => {
        if (!isPaused && !hovering && !document.hidden) {
          goTo(current + 1);
        }
      }, intervalMs);
      slideshowTimers.set(container, id);
    }
  });
}

// 7. Gallery Filters & Lightbox (with Swipe, Keyboard, Counter & Filmstrip click support)
function initGalleryAndLightbox() {
  const filterBtns = document.querySelectorAll('.gallery-filter-btn');
  const modal = document.getElementById('galleryModal');
  const modalImg = document.getElementById('modalImage');
  const modalTitle = document.getElementById('modalCaption');
  const modalCounter = document.getElementById('modalCounter');
  const closeModal = document.getElementById('closeModal');
  const modalPrev = document.getElementById('modalPrev');
  const modalNext = document.getElementById('modalNext');

  let activeGallery = [];
  let activeIndex = 0;

  filterBtns.forEach(btn => {
    btn.onclick = () => {
      filterBtns.forEach(b => {
        b.classList.remove('bg-brand-saffron', 'bg-brand-maroon', 'text-white', 'shadow-md', 'border-transparent');
        b.classList.add('bg-white', 'text-stone-800', 'border-stone-200');
      });
      btn.classList.add('bg-brand-maroon', 'text-white', 'shadow-md', 'border-transparent');
      btn.classList.remove('bg-white', 'text-stone-800', 'border-stone-200');

      const filter = btn.getAttribute('data-filter');
      document.querySelectorAll('.gallery-item').forEach(item => {
        const match = (filter === 'all' || item.getAttribute('data-category') === filter);
        item.style.display = match ? '' : 'none';
      });
    };
  });

  function showLightboxAt(idx) {
    if (!modal || !modalImg || !activeGallery.length) return;
    activeIndex = (idx + activeGallery.length) % activeGallery.length;
    const entry = activeGallery[activeIndex];
    modalImg.src = entry.src;
    if (modalTitle) modalTitle.textContent = entry.title;
    if (modalCounter) modalCounter.textContent = `${activeIndex + 1} / ${activeGallery.length}`;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.classList.add('overflow-hidden');
  }

  function hideLightbox() {
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.classList.remove('overflow-hidden');
  }

  // Event delegation so dynamically CMS-rendered gallery items & filmstrip items open Lightbox
  document.addEventListener('click', (e) => {
    const card = e.target.closest('.gallery-item');
    if (card) {
      const visibleItems = Array.from(document.querySelectorAll('.gallery-item')).filter(el => el.style.display !== 'none');
      activeGallery = visibleItems.map(el => {
        const img = el.querySelector('img');
        return {
          src: img ? img.src : '',
          title: el.getAttribute('data-title') || (img ? img.alt : '')
        };
      });
      showLightboxAt(Math.max(0, visibleItems.indexOf(card)));
      return;
    }

    const trigger = e.target.closest('[data-lightbox-src]');
    if (trigger) {
      e.stopPropagation();
      const group = trigger.getAttribute('data-lightbox-group');
      const allTriggers = Array.from(document.querySelectorAll('[data-lightbox-src]'));
      const groupEls = group ? allTriggers.filter(el => el.getAttribute('data-lightbox-group') === group) : [trigger];
      activeGallery = groupEls.map(el => ({
        src: el.getAttribute('data-lightbox-src') || '',
        title: el.getAttribute('data-lightbox-title') || ''
      }));
      showLightboxAt(Math.max(0, groupEls.indexOf(trigger)));
    }
  });

  if (modalPrev) modalPrev.onclick = (e) => { e.stopPropagation(); showLightboxAt(activeIndex - 1); };
  if (modalNext) modalNext.onclick = (e) => { e.stopPropagation(); showLightboxAt(activeIndex + 1); };
  if (closeModal) closeModal.onclick = hideLightbox;
  if (modal) {
    modal.onclick = (e) => { if (e.target === modal) hideLightbox(); };
    let touchX = null;
    modal.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    modal.addEventListener('touchend', (e) => {
      if (touchX === null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 45) showLightboxAt(dx < 0 ? activeIndex + 1 : activeIndex - 1);
    }, { passive: true });
  }

  document.addEventListener('keydown', (e) => {
    if (!modal || modal.classList.contains('hidden')) return;
    if (e.key === 'Escape') hideLightbox();
    if (e.key === 'ArrowLeft') showLightboxAt(activeIndex - 1);
    if (e.key === 'ArrowRight') showLightboxAt(activeIndex + 1);
  });
}

// 8. Staff Directory Search & Filter (with ?q= URL Param & Empty State)
function initStaffFilter() {
  const searchInput = document.getElementById('staffSearch');
  const filterBtns = document.querySelectorAll('.staff-filter-btn');
  const staffCards = document.querySelectorAll('.staff-card');
  const staffCount = document.getElementById('staffCount');
  const emptyState = document.getElementById('staffEmptyState');
  const resetBtn = document.getElementById('resetStaffFilters');
  if (!staffCards.length) return;

  let currentCategory = 'all';
  let searchTerm = '';

  function filterStaff() {
    let visible = 0;
    staffCards.forEach(card => {
      const name = (card.getAttribute('data-name') || '').toLowerCase();
      const role = (card.getAttribute('data-role') || '').toLowerCase();
      const category = card.getAttribute('data-category');
      const show = (currentCategory === 'all' || category === currentCategory) &&
                   (name.includes(searchTerm) || role.includes(searchTerm));
      card.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    if (staffCount) staffCount.textContent = `${visible} faculty member${visible === 1 ? '' : 's'} showing`;
    if (emptyState) emptyState.classList.toggle('hidden', visible > 0);
  }

  if (searchInput) {
    searchInput.oninput = (e) => {
      searchTerm = e.target.value.toLowerCase().trim();
      filterStaff();
    };
  }

  filterBtns.forEach(btn => {
    btn.onclick = () => {
      filterBtns.forEach(b => {
        b.classList.remove('bg-brand-maroon', 'text-white', 'shadow-md');
        b.classList.add('bg-stone-100', 'text-stone-700', 'hover:bg-amber-50');
      });
      btn.classList.add('bg-brand-maroon', 'text-white', 'shadow-md');
      btn.classList.remove('bg-stone-100', 'text-stone-700', 'hover:bg-amber-50');
      currentCategory = btn.getAttribute('data-filter');
      filterStaff();
    };
  });

  if (resetBtn) {
    resetBtn.onclick = () => {
      searchTerm = '';
      if (searchInput) searchInput.value = '';
      const allBtn = document.querySelector('.staff-filter-btn[data-filter="all"]');
      if (allBtn) allBtn.click();
    };
  }

  // Support URL query parameter e.g. staff.html?q=Ashwini
  const params = new URLSearchParams(window.location.search);
  const q = params.get('q');
  if (q && searchInput) {
    searchInput.value = q;
    searchTerm = q.toLowerCase().trim();
    filterStaff();
  }
}

// 8B. Students Wing Interactive Filter
function initStudentWingTools() {
  const wingBtns = document.querySelectorAll('.wing-filter-btn');
  const rows = document.querySelectorAll('[data-wing-row]');
  if (!wingBtns.length || !rows.length) return;

  wingBtns.forEach(btn => {
    btn.onclick = () => {
      wingBtns.forEach(b => {
        b.classList.remove('bg-brand-maroon', 'text-white', 'shadow-md');
        b.classList.add('bg-white', 'text-stone-700', 'hover:bg-amber-50');
      });
      btn.classList.add('bg-brand-maroon', 'text-white', 'shadow-md');
      btn.classList.remove('bg-white', 'text-stone-700', 'hover:bg-amber-50');
      const wing = btn.getAttribute('data-wing');
      rows.forEach(row => {
        row.style.display = (wing === 'all' || row.getAttribute('data-wing-row') === wing) ? '' : 'none';
      });
    };
  });
}

// 8C. Disclosure Statutory Documents Live Filter
function initDisclosureFilter() {
  const input = document.getElementById('docSearch');
  const rows = document.querySelectorAll('[data-doc-row]');
  if (!input || !rows.length) return;

  input.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim();
    rows.forEach(r => {
      r.style.display = r.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });
}

// 8D. Events & Notices Live Search
function initNoticesFilter() {
  const input = document.getElementById('noticeSearch');
  if (!input) return;

  input.addEventListener('input', () => {
    const q = input.value.toLowerCase().trim();
    document.querySelectorAll('#cmsNoticesList > div').forEach(card => {
      card.style.display = card.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });
}

// 9. Functional Admission Enquiry Form (Persists to server.py + localStorage + WhatsApp Hand-off)
function initEnquiryForm() {
  const forms = document.querySelectorAll('.admission-enquiry-form');
  const successModal = document.getElementById('formSuccessModal');
  const closeSuccess = document.getElementById('closeSuccessModal');
  const refBadge = document.getElementById('enquiryRefCode');
  const waBtn = document.getElementById('enquiryWhatsAppBtn');

  forms.forEach(form => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      const original = btn.innerHTML;

      const parentName = (form.querySelector('[name="parentName"]')?.value || form.querySelectorAll('input')[0]?.value || '').trim();
      const phone = (form.querySelector('[name="phone"]')?.value || form.querySelectorAll('input')[1]?.value || '').trim();
      const childName = (form.querySelector('[name="childName"]')?.value || form.querySelectorAll('input')[2]?.value || '').trim();
      const grade = (form.querySelector('[name="grade"]')?.value || form.querySelector('select')?.value || '').trim();
      const email = (form.querySelector('[name="email"]')?.value || form.querySelector('input[type="email"]')?.value || '').trim();
      const message = (form.querySelector('[name="message"]')?.value || form.querySelector('textarea')?.value || '').trim();

      const digits = phone.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) {
        showSiteToast('Please enter a valid 10-digit phone number.', true);
        return;
      }

      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Submitting Enquiry...';

      let savedRecord = null;
      try {
        const res = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            parentName,
            phone,
            childName,
            grade,
            email,
            message,
            source: window.location.pathname.split('/').pop() || 'index.html'
          })
        });
        const out = await res.json();
        if (res.ok && out.ok) {
          savedRecord = out.enquiry;
        }
      } catch {
        // Static host fallback below
      }

      if (!savedRecord) {
        savedRecord = {
          id: `enq-${Date.now()}`,
          refCode: `SVVK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          parentName,
          phone,
          childName,
          grade,
          email,
          message,
          status: 'new',
          createdAt: new Date().toISOString()
        };
      }

      try {
        const existing = JSON.parse(localStorage.getItem(ENQUIRIES_STORAGE_KEY) || '[]');
        existing.unshift(savedRecord);
        localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(existing.slice(0, 100)));
      } catch {
        // Ignore storage errors
      }

      btn.disabled = false;
      btn.innerHTML = original;
      form.reset();

      if (refBadge) {
        refBadge.textContent = savedRecord.refCode;
      }
      if (waBtn) {
        const admissionDigits = (latestCmsData?.site?.admissionPhone || '8050209870').replace(/\D/g, '');
        const waText = `Hello SVVK Admissions, I just submitted an online enquiry (Ref: ${savedRecord.refCode}). Parent: ${parentName}, Child: ${childName}, Class: ${grade}, Phone: ${phone}.`;
        waBtn.href = `https://wa.me/91${admissionDigits}?text=${encodeURIComponent(waText)}`;
      }
      if (successModal) {
        successModal.classList.remove('hidden');
        successModal.classList.add('flex');
      } else {
        showSiteToast(`Enquiry submitted! Ref: ${savedRecord.refCode}`);
      }
    });
  });

  if (closeSuccess && successModal) {
    closeSuccess.onclick = () => {
      successModal.classList.add('hidden');
      successModal.classList.remove('flex');
    };
    successModal.onclick = (e) => {
      if (e.target === successModal) {
        successModal.classList.add('hidden');
        successModal.classList.remove('flex');
      }
    };
  }
}

// 10. Accordion & Back To Top
function initAccordion() {
  document.querySelectorAll('.accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const content = header.nextElementSibling;
      const icon = header.querySelector('.accordion-icon');
      const isOpen = !content.classList.contains('hidden');
      document.querySelectorAll('.accordion-content').forEach(c => c.classList.add('hidden'));
      document.querySelectorAll('.accordion-icon').forEach(i => i.classList.remove('rotate-180'));
      if (!isOpen) {
        content.classList.remove('hidden');
        if (icon) icon.classList.add('rotate-180');
      }
    });
  });
}

function initBackToTop() {
  const btn = document.getElementById('backToTop');
  const waBtn = document.getElementById('floatingWaBtn');
  if (!btn && !waBtn) return;
  const toggleFloating = () => {
    const show = window.scrollY > 420;
    [btn, waBtn].forEach(el => {
      if (!el) return;
      el.classList.toggle('opacity-0', !show);
      el.classList.toggle('pointer-events-none', !show);
      el.classList.toggle('translate-y-4', !show);
      el.classList.toggle('opacity-100', show);
      el.classList.toggle('translate-y-0', show);
    });
  };
  window.addEventListener('scroll', toggleFloating, { passive: true });
  toggleFloating();
  if (btn) btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// 10B. 3D Card Tilt & Radial Spotlight Micro-Interactions
function initCardTiltAndSpotlight() {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('.card-spotlight').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  document.querySelectorAll('[data-tilt]').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-y * 4.5).toFixed(2)}deg) rotateY(${(x * 4.5).toFixed(2)}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

// 10C. Ambient Golden Particles Canvas (Hardware-Accelerated, Auto-Paused Offscreen)
function initHeritageParticles() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvases = document.querySelectorAll('canvas[data-particles]');
  if (!canvases.length) return;

  canvases.forEach(canvas => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let inView = true;
    let rafId = null;
    const count = parseInt(canvas.getAttribute('data-particles') || '28', 10);
    const particles = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.parentElement.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawn() {
      particles.length = 0;
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 1 + Math.random() * 2.1,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -0.15 - Math.random() * 0.35,
          alpha: 0.18 + Math.random() * 0.45,
          gold: Math.random() > 0.35
        });
      }
    }

    function tick() {
      if (!inView || document.hidden) {
        rafId = null;
        return;
      }
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = height + 10; p.x = Math.random() * width; }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? `rgba(236, 192, 92, ${p.alpha})`
          : `rgba(245, 132, 40, ${p.alpha * 0.85})`;
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    resize();
    spawn();
    window.addEventListener('resize', () => { resize(); spawn(); }, { passive: true });

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        if (inView && !rafId) rafId = requestAnimationFrame(tick);
      }, { threshold: 0.01 });
      obs.observe(canvas);
    }
    rafId = requestAnimationFrame(tick);
  });
}

// 10D. Copy-to-Clipboard, Native Share & Global Toast
function initCopyButtons() {
  document.addEventListener('click', async (e) => {
    const shareBtn = e.target.closest('[data-share-map]');
    if (shareBtn) {
      const url = latestCmsData?.site?.mapShareUrl || 'https://maps.app.goo.gl/kk7MsKMNNrvvaXso6';
      const school = latestCmsData?.site?.schoolName || 'Sri Vivekananda Vidya Kendra';
      const shareData = {
        title: `${school} — Exact Location`,
        text: `${school}, Hoskote — Google Maps Location:`,
        url
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch {
          // User canceled or unsupported, fall through to copy
        }
      }
      try {
        await navigator.clipboard.writeText(url);
        showSiteToast('Location link copied to share!');
      } catch {
        showSiteToast(url);
      }
      return;
    }

    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const text = btn.getAttribute('data-copy');
    const label = btn.getAttribute('data-copy-label') || 'Copied to clipboard!';
    try {
      await navigator.clipboard.writeText(text);
      showSiteToast(label);
    } catch {
      showSiteToast(text);
    }
  });
}

function showSiteToast(msg, isError = false) {
  let toast = document.getElementById('svvkSiteToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'svvkSiteToast';
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'} mr-2"></i><span>${escapeHtml(msg)}</span>`;
  toast.className = `toast-animate fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] px-5 py-3 rounded-2xl font-bold text-xs shadow-2xl border flex items-center ${
    isError ? 'bg-red-800 text-white border-red-400/40' : 'bg-stone-900 text-amber-200 border-amber-400/40'
  }`;
  clearTimeout(window.__siteToastTimer);
  window.__siteToastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3400);
}

// 10E. Expand/Collapse Long Leadership Notes (Keep reading balanced)
function initLeadershipToggles() {
  document.querySelectorAll('[data-expand-message]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.previousElementSibling;
      if (!target) return;
      const expanded = target.getAttribute('data-expanded') === 'true';
      target.setAttribute('data-expanded', expanded ? 'false' : 'true');
      target.classList.toggle('max-h-56', expanded);
      target.classList.toggle('overflow-hidden', expanded);
      btn.innerHTML = expanded
        ? '<i class="fa-solid fa-chevron-down mr-1.5"></i> Read Full Message'
        : '<i class="fa-solid fa-chevron-up mr-1.5"></i> Show Less';
    });
  });
}

// 10F. Global Quick Search Command Palette (Ctrl+K or Search Icon)
function initQuickSearch() {
  const modalHtml = `
    <div id="quickSearchModal" class="fixed inset-0 z-[90] bg-stone-950/75 backdrop-blur-sm hidden items-start justify-center pt-16 sm:pt-24 p-4">
      <div class="modal-animate bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-amber-300 overflow-hidden">
        <div class="p-4 sm:p-5 border-b border-stone-200 flex items-center gap-3 bg-brand-cream">
          <i class="fa-solid fa-magnifying-glass text-brand-maroon text-lg"></i>
          <input id="quickSearchInput" type="text" placeholder="Search pages, admissions, 36 faculty, board results, CBSE PDFs..." class="w-full bg-transparent text-sm sm:text-base font-medium text-stone-900 focus:outline-none">
          <button id="closeQuickSearch" type="button" aria-label="Close search" class="text-xs font-bold text-stone-500 hover:text-brand-maroon px-2.5 py-1 rounded-lg border border-stone-300 bg-white">ESC</button>
        </div>
        <div id="quickSearchResults" class="max-h-96 overflow-y-auto divide-y divide-stone-100 p-2"></div>
        <div class="px-5 py-3 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-500">
          <span><strong class="text-brand-maroon">SVVK Campus Search</strong> · Affiliation No. 830680</span>
          <span class="hidden sm:inline">Shortcut: <kbd class="px-1.5 py-0.5 bg-white border border-stone-300 rounded text-[10px]">Ctrl</kbd> + <kbd class="px-1.5 py-0.5 bg-white border border-stone-300 rounded text-[10px]">K</kbd></span>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHtml);

  const modal = document.getElementById('quickSearchModal');
  const input = document.getElementById('quickSearchInput');
  const resultsEl = document.getElementById('quickSearchResults');
  const closeBtn = document.getElementById('closeQuickSearch');

  function getSearchPool() {
    const sourceFaculty = Array.isArray(latestCmsData?.faculty) && latestCmsData.faculty.length
      ? latestCmsData.faculty
      : FACULTY_QUICK_LIST;
    const facultyItems = sourceFaculty.map(f => ({
      title: f.name,
      subtitle: f.qualification ? `${f.badge || f.role} · ${f.qualification}` : f.role,
      url: `staff.html?q=${encodeURIComponent(f.name)}`,
      icon: 'fa-user-tie',
      category: 'Faculty'
    }));
    const noticeItems = (latestCmsData?.notices || []).map(n => ({
      title: n.title,
      subtitle: `${n.badge} · ${n.date}`,
      url: 'events.html',
      icon: 'fa-bullhorn',
      category: 'Notice'
    }));
    const pages = DIRECTORY_PAGES.map(p => {
      if (latestCmsData?.documents?.feeStructure?.pdfUrl && p.title.includes('Fee Structure')) {
        return { ...p, title: latestCmsData.documents.feeStructure.title || p.title, url: latestCmsData.documents.feeStructure.pdfUrl };
      }
      if (latestCmsData?.documents?.academicCalendar?.pdfUrl && p.title.includes('Academic Calendar')) {
        return { ...p, title: latestCmsData.documents.academicCalendar.title || p.title, url: latestCmsData.documents.academicCalendar.pdfUrl };
      }
      return p;
    });
    return [...pages, ...noticeItems, ...facultyItems];
  }

  function renderResults(query) {
    const q = query.toLowerCase().trim();
    const pool = getSearchPool();
    const matches = q
      ? pool.filter(item => item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q) || item.category.toLowerCase().includes(q))
      : pool.slice(0, 8);

    if (!matches.length) {
      resultsEl.innerHTML = `<div class="p-8 text-center text-xs text-stone-500"><i class="fa-solid fa-circle-info text-brand-gold text-xl mb-2 block"></i>No matching pages, faculty, or documents found for "<strong>${escapeHtml(query)}</strong>".</div>`;
      return;
    }

    resultsEl.innerHTML = matches.slice(0, 12).map(item => `
      <a href="${escapeAttr(item.url)}" ${item.external ? 'target="_blank"' : ''} class="flex items-center justify-between gap-3 p-3 rounded-2xl hover:bg-amber-50/90 transition group">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-amber-100/80 text-brand-maroon flex items-center justify-center shrink-0 group-hover:bg-brand-maroon group-hover:text-white transition">
            <i class="fa-solid ${escapeAttr(item.icon)}"></i>
          </div>
          <div class="min-w-0">
            <h4 class="text-sm font-bold text-stone-900 truncate">${escapeHtml(item.title)}</h4>
            <p class="text-xs text-stone-500 truncate">${escapeHtml(item.subtitle)}</p>
          </div>
        </div>
        <span class="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-stone-100 text-stone-600 shrink-0">${escapeHtml(item.category)}</span>
      </a>
    `).join('');
  }

  function openSearch() {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.classList.add('overflow-hidden');
    renderResults(input.value);
    setTimeout(() => input.focus(), 40);
  }

  function closeSearch() {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.classList.remove('overflow-hidden');
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-open-search]')) {
      e.preventDefault();
      openSearch();
    }
  });
  if (closeBtn) closeBtn.onclick = closeSearch;
  modal.onclick = (e) => { if (e.target === modal) closeSearch(); };
  input.addEventListener('input', () => renderResults(input.value));

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal.classList.contains('hidden')) openSearch();
      else closeSearch();
    } else if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
      closeSearch();
    }
  });
}

// 11. CMS Client Hydration (Syncs edits from Admin Panel across all pages)
async function hydrateCMS() {
  let data = null;
  try {
    const res = await fetch('/api/content', { cache: 'no-store' });
    if (res.ok) {
      data = await res.json();
    }
  } catch {
    // Fallback below if static host
  }
  if (!data) {
    try {
      const saved = localStorage.getItem(CMS_STORAGE_KEY);
      if (saved) data = JSON.parse(saved);
    } catch {
      // Ignore invalid localStorage
    }
  }
  if (!data) {
    try {
      const staticRes = await fetch('assets/data/site-content.json', { cache: 'no-store' });
      if (staticRes.ok) data = await staticRes.json();
    } catch {
      return;
    }
  }
  if (!data) return;
  latestCmsData = data;

  // Bind scalar text fields
  document.querySelectorAll('[data-cms]').forEach(el => {
    const path = el.getAttribute('data-cms');
    const val = path.split('.').reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : null), data);
    if (typeof val === 'string' || typeof val === 'number') {
      el.textContent = String(val);
    }
  });

  // Update phone/email/whatsapp links
  if (data.site) {
    document.querySelectorAll('[data-cms-tel="admission"]').forEach(a => {
      a.href = `tel:+91${data.site.admissionPhone.replace(/\D/g, '')}`;
      a.textContent = data.site.admissionPhone;
    });
    document.querySelectorAll('[data-cms-tel="landline"]').forEach(a => {
      a.href = `tel:${data.site.landline.replace(/\D/g, '')}`;
      a.textContent = data.site.landline;
    });
    document.querySelectorAll('[data-cms-email="school"]').forEach(a => {
      a.href = `mailto:${data.site.email}`;
      a.textContent = data.site.email;
    });
    document.querySelectorAll('[data-cms-whatsapp]').forEach(a => {
      const digits = data.site.admissionPhone.replace(/\D/g, '');
      a.href = `https://wa.me/91${digits}?text=Hello%20SVVK,%20I%20am%20enquiring%20about%20admissions.`;
    });
    if (data.site.mapShareUrl) {
      const mapUrl = data.site.mapShareUrl;
      const school = data.site.schoolName || 'Sri Vivekananda Vidya Kendra, Hoskote';
      document.querySelectorAll('[data-cms-map-link]').forEach(a => {
        a.href = mapUrl;
        if (a.textContent.trim().startsWith('http')) a.textContent = mapUrl;
      });
      document.querySelectorAll('[data-cms-map-copy]').forEach(btn => {
        btn.setAttribute('data-copy', mapUrl);
      });
      document.querySelectorAll('[data-cms-map-share]').forEach(a => {
        a.href = `https://wa.me/?text=${encodeURIComponent(`${school} - Exact Location: ${mapUrl}`)}`;
      });
    }
    if (data.site.mapEmbedUrl) {
      document.querySelectorAll('[data-cms-map-embed]').forEach(iframe => {
        if (iframe.src !== data.site.mapEmbedUrl) iframe.src = data.site.mapEmbedUrl;
      });
    }
  }

  // Update Academic Calendar & Fee Structure document links
  if (data.documents) {
    ['academicCalendar', 'feeStructure'].forEach(docKey => {
      const doc = data.documents[docKey];
      if (doc && doc.pdfUrl) {
        document.querySelectorAll(`[data-cms-doc="${docKey}"]`).forEach(a => {
          a.href = doc.pdfUrl;
        });
      }
    });
  }

  // Hydrate Flagship Gurukul-Style Hero Carousel (#cmsGurukulSlides) + Page Background Slides
  const gurukulSlidesWrap = document.getElementById('cmsGurukulSlides');
  if (gurukulSlidesWrap && Array.isArray(data.backgroundSlides) && data.backgroundSlides.length) {
    const primaryImg = document.getElementById('cmsHeroFeaturedImg');
    if (primaryImg) {
      primaryImg.src = (data.hero && data.hero.featuredImage) || 'assets/images/hero-students-circle.jpg';
      primaryImg.alt = 'Sri Vivekananda Vidya Kendra Students';
    }
    // Remove previously hydrated extra slides and keep Slide 0
    gurukulSlidesWrap.querySelectorAll('[data-cms-extra-slide]').forEach(el => el.remove());
    const extraHtml = data.backgroundSlides.slice(1).map((slide) => {
      if (slide.heroSplitOnly) {
        return `
      <div data-cms-extra-slide class="hero-carousel-slide min-h-[500px] sm:min-h-[540px] lg:min-h-[580px] flex items-center bg-gradient-hero overflow-hidden" data-title="${escapeAttr(slide.title || '')}">
        <div class="max-w-7xl mx-auto w-full px-14 sm:px-20 lg:pr-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div class="lg:col-span-6 space-y-5 py-10 sm:py-12 pb-6 lg:pb-20">
            <span class="inline-flex items-center gap-2 bg-red-50 text-[#cc0000] text-xs font-extrabold px-4 py-1.5 rounded-full border border-red-200">
              <i class="fa-solid fa-award"></i> ${escapeHtml(slide.badge || 'Student Council Leadership')}
            </span>
            <h2 class="text-3xl sm:text-5xl xl:text-[3.4rem] font-extrabold text-stone-900 tracking-tight leading-[1.08]">${escapeHtml(slide.title || 'Student Leadership')}</h2>
            <p class="text-sm sm:text-base text-stone-600 font-body max-w-xl leading-relaxed">
              ${escapeHtml(slide.description || 'Representing discipline, integrity, and Swami Vivekananda’s timeless ideals across assemblies, parades, and student initiatives at SVVK Hoskote.')}
            </p>
            <div class="pt-2 flex flex-wrap items-center gap-4">
              <a href="students.html" class="inline-flex items-center gap-2.5 bg-[#cc0000] hover:bg-[#990000] text-white font-extrabold text-sm px-5 py-2.5 rounded-full shadow-lg transition">
                <span>Student Council &amp; Strength</span>
                <i class="fa-solid fa-arrow-right text-xs"></i>
              </a>
              <a href="gallery.html" class="inline-flex items-center gap-2 bg-white hover:bg-red-50 text-stone-800 hover:text-[#cc0000] font-bold text-sm px-5 py-2.5 rounded-full border border-stone-300 shadow-sm transition">
                <i class="fa-solid fa-images text-[#cc0000]"></i> Photo Gallery
              </a>
            </div>
          </div>
          <div class="lg:col-span-6 flex items-center justify-center pb-16 lg:pb-12">
            <img src="${escapeAttr(slide.src)}" alt="${escapeAttr(slide.title || 'SVVK Head Boy')}" class="max-h-[300px] sm:max-h-[390px] lg:max-h-[460px] w-auto object-contain rounded-3xl shadow-2xl border-[6px] border-white ring-1 ring-stone-200/80 bg-white">
          </div>
        </div>
      </div>`;
      }
      return `
      <div data-cms-extra-slide class="hero-carousel-slide min-h-[500px] sm:min-h-[540px] lg:min-h-[580px] flex items-center bg-stone-950 text-white" data-title="${escapeAttr(slide.title || '')}">
        <img src="${escapeAttr(slide.src)}" alt="${escapeAttr(slide.title || 'SVVK Campus')}" class="absolute inset-0 w-full h-full object-cover object-center">
        <div class="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent pointer-events-none"></div>
        <div class="max-w-7xl mx-auto w-full px-14 sm:px-20 py-14 pb-20 relative z-10">
          <div class="max-w-2xl space-y-5">
            <span class="inline-flex items-center gap-2 bg-[#cc0000] text-white text-xs font-extrabold px-4 py-1.5 rounded-full shadow-lg border border-white/35">
              <i class="fa-solid fa-star text-[#fde047]"></i> SVVK Campus Showcase
            </span>
            <h2 class="hero-slide-title text-3xl sm:text-5xl lg:text-[3.5rem] leading-[1.08]">${escapeHtml(slide.title || 'Campus Excellence')}</h2>
            <p class="hero-slide-copy text-base sm:text-lg max-w-xl leading-relaxed">
              Value-based CBSE education rooted in Swami Vivekananda’s timeless ideals — Bal Vatika to Grade 10 with 7 consecutive years of 100% Board Results.
            </p>
            <div class="pt-2 flex flex-wrap items-center gap-4">
              <a href="#admission" class="inline-flex items-center gap-2.5 bg-white hover:bg-[#fde047] text-[#cc0000] font-extrabold text-sm px-5 py-2.5 rounded-full shadow-xl transition">
                <span>Apply for Admissions 2027–28</span>
                <i class="fa-solid fa-arrow-right text-xs"></i>
              </a>
              <a href="gallery.html" class="inline-flex items-center gap-2 bg-stone-950/80 hover:bg-[#cc0000] text-white font-bold text-sm px-5 py-2.5 rounded-full border border-white/55 backdrop-blur shadow-xl transition">
                <i class="fa-solid fa-images"></i> Photo Gallery
              </a>
            </div>
          </div>
        </div>
      </div>`;
    }).join('');
    gurukulSlidesWrap.insertAdjacentHTML('beforeend', extraHtml);
    initBackgroundSlideshows();
  }

  // Hydrate Background Slideshow slides on subpages
  const bgLayer = document.getElementById('cmsBackgroundSlides');
  if (bgLayer && Array.isArray(data.backgroundSlides) && data.backgroundSlides.length) {
    const landscapeSlides = data.backgroundSlides.filter(s => !s.heroSplitOnly);
    const activeSlides = landscapeSlides.length ? landscapeSlides : data.backgroundSlides;
    bgLayer.innerHTML = activeSlides.map((slide, i) => `
      <div class="bg-slide ${i === 0 ? 'is-active' : ''}" data-title="${escapeAttr(slide.title || '')}">
        <img src="${escapeAttr(slide.src)}" alt="${escapeAttr(slide.title || 'SVVK Campus')}">
      </div>
    `).join('');
    initBackgroundSlideshows();
  }

  // Hydrate Leadership Cards & Jump Pills if edited/added/deleted in Admin
  const leadershipContainer = document.getElementById('cmsLeadershipList');
  if (leadershipContainer && Array.isArray(data.leadership)) {
    leadershipContainer.innerHTML = data.leadership.map((leader, idx) => renderLeadershipCard(leader, idx)).join('');
    initLeadershipToggles();
  }
  const leadershipNav = document.getElementById('cmsLeadershipNav');
  if (leadershipNav && Array.isArray(data.leadership)) {
    leadershipNav.innerHTML = data.leadership.map(leader => `
      <a href="#${escapeAttr(leader.id)}-message" class="px-4 py-2 rounded-full bg-amber-50 hover:bg-brand-maroon hover:text-white text-brand-maroon text-xs font-bold border border-amber-200 transition">${escapeHtml(leader.name || leader.heading)}</a>
    `).join('');
  }

  // Hydrate Student Strength (NEP 5+3+3+4 Stages) on students.html
  if (Array.isArray(data.studentStrength) && data.studentStrength.length) {
    const stageTotals = data.studentStrength.map(st => {
      const sum = (st.classes || []).reduce((acc, c) => acc + (parseInt(c.count, 10) || 0), 0);
      return { ...st, total: sum };
    });
    const grandTotal = stageTotals.reduce((acc, st) => acc + st.total, 0);

    const overviewWrap = document.getElementById('cmsStudentsOverview');
    if (overviewWrap) {
      const accentColors = ['text-brand-saffron', 'text-brand-maroon', 'text-amber-700', 'text-emerald-600'];
      overviewWrap.innerHTML = `
        <div class="card-elevate bg-gradient-royal text-white p-6 rounded-3xl shadow-lg border border-amber-900">
          <div class="font-display text-4xl sm:text-5xl font-bold text-amber-300">${grandTotal}</div>
          <p class="text-xs sm:text-sm font-bold uppercase tracking-wider text-amber-100 mt-1">Total Enrolled</p>
          <p class="text-[11px] text-amber-200/75 mt-0.5">Balavatika to Grade 10</p>
        </div>
        ${stageTotals.map((st, idx) => `
          <div class="card-elevate bg-brand-cream p-6 rounded-3xl shadow-sm border border-amber-200">
            <div class="font-display text-4xl sm:text-5xl font-bold ${accentColors[idx % accentColors.length]}">${st.total}</div>
            <p class="text-xs sm:text-sm font-bold text-stone-900 uppercase tracking-wider mt-1">${escapeHtml(st.name.replace(' Stage', ''))}</p>
            <p class="text-[11px] text-stone-500 mt-0.5">${escapeHtml(st.subtitle || '')}</p>
          </div>
        `).join('')}
      `;
    }

    const barTotalEl = document.getElementById('cmsStudentBarTotal');
    if (barTotalEl) barTotalEl.textContent = String(grandTotal);

    const barsWrap = document.getElementById('cmsStudentBars');
    if (barsWrap) {
      const barColors = ['bg-brand-saffron', 'bg-brand-maroon', 'bg-brand-gold', 'bg-emerald-600'];
      const textColors = ['text-brand-saffron', 'text-brand-maroon', 'text-amber-700', 'text-emerald-600'];
      barsWrap.innerHTML = stageTotals.map((st, idx) => {
        const pct = grandTotal > 0 ? Math.round((st.total / grandTotal) * 100) : 0;
        return `
          <div class="bg-white p-4 rounded-2xl border border-amber-200/80 space-y-2">
            <div class="flex justify-between font-bold"><span>${escapeHtml(st.name)}</span><span class="${textColors[idx % textColors.length]}">${st.total} (${pct}%)</span></div>
            <p class="text-[11px] text-stone-500">${escapeHtml(st.subtitle || '')}</p>
            <div class="h-2.5 rounded-full bg-stone-100 overflow-hidden"><div class="bar-animate h-full ${barColors[idx % barColors.length]} rounded-full" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('');
    }

    const stageFilterWrap = document.getElementById('cmsStageFilterBtns');
    if (stageFilterWrap) {
      stageFilterWrap.innerHTML = `
        <button type="button" data-wing="all" class="wing-filter-btn px-4 py-2 rounded-full text-xs font-bold bg-brand-maroon text-white shadow-md transition">All Stages (${grandTotal})</button>
        ${stageTotals.map(st => `
          <button type="button" data-wing="${escapeAttr(st.id)}" class="wing-filter-btn px-4 py-2 rounded-full text-xs font-bold bg-white text-stone-700 border border-amber-200 hover:bg-amber-50 transition">${escapeHtml(st.name.replace(' Stage', ''))} (${st.total})</button>
        `).join('')}
      `;
    }

    const tableBody = document.getElementById('cmsStudentTableBody');
    if (tableBody) {
      const icons = ['fa-shapes', 'fa-book-open', 'fa-compass', 'fa-graduation-cap'];
      tableBody.innerHTML = stageTotals.map((st, idx) => `
        <tr data-wing-row="${escapeAttr(st.id)}" class="bg-amber-50/60 font-bold text-brand-maroon">
          <td colspan="2" class="py-2.5 px-6"><i class="fa-solid ${icons[idx % icons.length]} mr-2 text-brand-saffron"></i> ${escapeHtml(st.name)} &mdash; ${escapeHtml(st.subtitle || '')}</td>
          <td class="py-2.5 px-6 text-right">${st.total}</td>
        </tr>
        ${(st.classes || []).map(c => `
          <tr data-wing-row="${escapeAttr(st.id)}">
            <td class="py-2.5 px-6 pl-10 text-stone-600">${escapeHtml(c.className)}</td>
            <td class="py-2.5 px-6">${escapeHtml(c.section || 'Standard')}</td>
            <td class="py-2.5 px-6 text-right font-semibold">${parseInt(c.count, 10) || 0}</td>
          </tr>
        `).join('')}
      `).join('');
      const grandEl = document.getElementById('cmsStudentGrandTotal');
      if (grandEl) grandEl.textContent = String(grandTotal);
      initStudentWingTools();
    }
  }

  // Hydrate Faculty Directory on staff.html
  const staffGrid = document.getElementById('staffGrid');
  if (staffGrid && Array.isArray(data.faculty) && data.faculty.length) {
    staffGrid.innerHTML = data.faculty.map((member, idx) => renderFacultyCard(member, idx)).join('');
    const filterWrap = document.getElementById('cmsStaffFilterBtns');
    if (filterWrap) {
      const counts = {
        all: data.faculty.length,
        admin: data.faculty.filter(f => f.category === 'admin').length,
        tgt: data.faculty.filter(f => f.category === 'tgt').length,
        prt: data.faculty.filter(f => f.category === 'prt').length,
        ntt: data.faculty.filter(f => f.category === 'ntt').length,
        special: data.faculty.filter(f => f.category === 'special').length
      };
      filterWrap.innerHTML = [
        `<button class="staff-filter-btn px-4 py-1.5 rounded-full text-xs font-bold transition bg-brand-maroon text-white shadow-md" data-filter="all">All Faculty (${counts.all})</button>`,
        counts.admin ? `<button class="staff-filter-btn px-4 py-1.5 rounded-full text-xs font-bold transition bg-stone-100 text-stone-700 hover:bg-amber-50" data-filter="admin">Principal (${counts.admin})</button>` : '',
        counts.tgt ? `<button class="staff-filter-btn px-4 py-1.5 rounded-full text-xs font-bold transition bg-stone-100 text-stone-700 hover:bg-amber-50" data-filter="tgt">TGT (Secondary) (${counts.tgt})</button>` : '',
        counts.prt ? `<button class="staff-filter-btn px-4 py-1.5 rounded-full text-xs font-bold transition bg-stone-100 text-stone-700 hover:bg-amber-50" data-filter="prt">PRT (Primary) (${counts.prt})</button>` : '',
        counts.ntt ? `<button class="staff-filter-btn px-4 py-1.5 rounded-full text-xs font-bold transition bg-stone-100 text-stone-700 hover:bg-amber-50" data-filter="ntt">NTT (Bal Vatika) (${counts.ntt})</button>` : '',
        counts.special ? `<button class="staff-filter-btn px-4 py-1.5 rounded-full text-xs font-bold transition bg-stone-100 text-stone-700 hover:bg-amber-50" data-filter="special">Wellness &amp; Special Educator (${counts.special})</button>` : ''
      ].filter(Boolean).join('\n        ');
    }
    const staffCountEl = document.getElementById('staffCount');
    if (staffCountEl) staffCountEl.textContent = `${data.faculty.length} faculty members showing`;
    initStaffFilter();
  }

  // Hydrate Gallery Grid if on gallery.html
  const galleryGrid = document.getElementById('cmsGalleryGrid');
  if (galleryGrid && Array.isArray(data.galleryPhotos) && data.galleryPhotos.length) {
    galleryGrid.innerHTML = data.galleryPhotos.map(item => `
      <div class="gallery-item card-elevate card-spotlight bg-brand-cream rounded-3xl overflow-hidden border border-amber-200/80 shadow-sm cursor-pointer" data-category="${escapeAttr(item.category || 'civic')}" data-title="${escapeAttr(item.title || '')}">
        <div class="h-64 overflow-hidden ${item.fit === 'contain' ? 'bg-white' : 'bg-stone-100'} img-zoom-container relative">
          <img src="${escapeAttr(item.src)}" alt="${escapeAttr(item.title || '')}" class="w-full h-full ${item.fit === 'contain' ? 'object-contain object-top' : 'object-cover'} img-zoom">
        </div>
        <div class="p-6 space-y-2">
          <span class="inline-block bg-amber-100 text-brand-maroon text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border border-amber-200">${escapeHtml(item.tag || 'Campus Event')}</span>
          <h3 class="font-extrabold text-stone-900 text-base">${escapeHtml(item.title || '')}</h3>
          <p class="text-xs text-stone-600 font-body leading-relaxed">${escapeHtml(item.description || '')}</p>
        </div>
      </div>
    `).join('');

    // Update category pill counts if present
    document.querySelectorAll('.gallery-filter-btn[data-filter]').forEach(btn => {
      const cat = btn.getAttribute('data-filter');
      const countEl = btn.querySelector('[data-filter-count]');
      if (countEl) {
        const total = cat === 'all'
          ? data.galleryPhotos.length
          : data.galleryPhotos.filter(p => p.category === cat).length;
        countEl.textContent = `(${total})`;
      }
    });
  }

  // Hydrate Home Spotlight Slideshow + Thumbs
  const spotlightStage = document.getElementById('cmsSpotlightSlides');
  const spotlightThumbs = document.getElementById('cmsSpotlightThumbs');
  if (spotlightStage && spotlightThumbs && Array.isArray(data.galleryPhotos) && data.galleryPhotos.length) {
    const subset = data.galleryPhotos.slice(0, 8);
    spotlightStage.innerHTML = subset.map((item, i) => `
      <div data-slide class="slideshow-slide ${i === 0 ? 'is-active' : ''}" data-tag="${escapeAttr(item.tag || 'Campus')}" data-title="${escapeAttr(item.title || '')}" data-desc="${escapeAttr(item.description || '')}">
        <img src="${escapeAttr(item.src)}" alt="${escapeAttr(item.title || '')}" class="object-contain ${item.fit === 'contain' ? 'bg-white' : 'bg-stone-950'}">
      </div>
    `).join('');
    spotlightThumbs.innerHTML = subset.map((item, i) => `
      <button type="button" data-thumb-index="${i}" class="slide-thumb ${i === 0 ? 'is-active' : ''} rounded-xl overflow-hidden h-14 sm:h-16 bg-stone-100">
        <img src="${escapeAttr(item.src)}" alt="${escapeAttr(item.title || '')}" class="w-full h-full ${item.fit === 'contain' ? 'object-contain bg-white' : 'object-cover'}">
      </button>
    `).join('');
    initSlideshows();
  }

  // Hydrate Continuous Filmstrip on index.html
  const filmstripTrack = document.getElementById('cmsFilmstripTrack');
  if (filmstripTrack && Array.isArray(data.galleryPhotos) && data.galleryPhotos.length) {
    const doubled = [...data.galleryPhotos, ...data.galleryPhotos];
    filmstripTrack.innerHTML = doubled.map(item => `
      <button type="button" data-lightbox-src="${escapeAttr(item.src)}" data-lightbox-title="${escapeAttr(item.title || '')}" data-lightbox-group="filmstrip" class="shrink-0 w-60 sm:w-64 mx-2.5 rounded-2xl overflow-hidden bg-white border border-amber-200/80 shadow-sm hover:shadow-xl transition group text-left">
        <div class="h-36 overflow-hidden ${item.fit === 'contain' ? 'bg-white' : 'bg-stone-100'}">
          <img src="${escapeAttr(item.src)}" alt="${escapeAttr(item.title || '')}" class="w-full h-full ${item.fit === 'contain' ? 'object-contain object-top' : 'object-cover'} group-hover:scale-105 transition-transform duration-500">
        </div>
        <div class="p-3">
          <span class="text-[10px] font-bold uppercase text-brand-saffron">${escapeHtml(item.tag || 'Campus')}</span>
          <p class="text-xs font-extrabold text-stone-900 truncate mt-0.5">${escapeHtml(item.title || '')}</p>
        </div>
      </button>
    `).join('');
  }

  // Hydrate Notices on events.html
  const noticesWrap = document.getElementById('cmsNoticesList');
  if (noticesWrap && Array.isArray(data.notices) && data.notices.length) {
    noticesWrap.innerHTML = data.notices.map((n, i) => {
      const hasAction = n.actionLabel && n.actionUrl;
      const isExternal = hasAction && /^https?:\/\//i.test(n.actionUrl);
      return `
      <div class="card-elevate card-spotlight p-7 rounded-3xl ${i === 0 ? 'bg-gradient-to-r from-amber-50 to-[#fffdf9] border-2 border-brand-gold/60 shadow-md' : 'bg-brand-cream border border-amber-200/80 shadow-sm'}">
        <div class="flex flex-wrap justify-between items-center gap-2 mb-3">
          <span class="inline-flex items-center gap-1.5 ${i === 0 ? 'bg-brand-saffron text-white' : 'bg-amber-100 text-brand-maroon border border-amber-200'} text-xs font-bold px-3 py-1 rounded-full">${escapeHtml(n.badge || 'Notice')}</span>
          <span class="text-xs text-stone-500 font-semibold">${escapeHtml(n.date || '')}</span>
        </div>
        <h3 class="font-display text-2xl font-bold text-stone-900">${escapeHtml(n.title || '')}</h3>
        <p class="text-stone-700 text-sm font-body leading-relaxed mt-2">${escapeHtml(n.body || '')}</p>
        ${hasAction ? `
          <div class="mt-4">
            <a href="${escapeAttr(n.actionUrl)}" ${isExternal ? 'target="_blank"' : ''} class="inline-flex items-center gap-2 text-xs font-bold ${i === 0 ? 'btn-shimmer bg-brand-maroon text-white px-5 py-2.5 rounded-xl shadow' : 'text-brand-maroon hover:underline'}">
              <span>${escapeHtml(n.actionLabel)}</span>
              <i class="fa-solid ${isExternal ? 'fa-arrow-up-right-from-square' : 'fa-arrow-right'} text-[10px]"></i>
            </a>
          </div>
        ` : ''}
      </div>
    `;}).join('');
  }

  initCardTiltAndSpotlight();
}

function renderLeadershipCard(leader, idx) {
  const isEven = idx % 2 === 0;
  const rawMessage = String(leader.message || '');
  const paragraphs = rawMessage
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map(p => `<p>${escapeHtml(p.trim())}</p>`)
    .join('');

  const isLong = rawMessage.length > 620;

  const quoteBlock = leader.quote ? `
    <div class="bg-gradient-royal text-white p-5 rounded-2xl shadow-md border border-amber-900/40 mt-4">
      <p class="font-display text-base sm:text-lg italic leading-relaxed text-amber-100">“${escapeHtml(leader.quote)}”</p>
      ${leader.quoteAuthor ? `<p class="text-xs font-bold text-amber-300 mt-1.5 text-right">— ${escapeHtml(leader.quoteAuthor)}</p>` : ''}
    </div>` : '';

  const imgFit = leader.id === 'headmistress' ? 'object-center aspect-[3/4]'
    : leader.id === 'treasurer' ? 'object-top aspect-[3/4]'
    : 'object-top aspect-square';

  const photoCol = `
    <div class="lg:col-span-4 flex flex-col items-center order-1 ${isEven ? 'lg:order-2' : 'lg:order-1'}">
      <div class="w-full max-w-[260px] rounded-2xl overflow-hidden shadow-lg border-4 border-white bg-white">
        <img src="${escapeAttr(leader.photo)}" alt="${escapeAttr(leader.name)}" class="w-full object-cover ${imgFit}">
        <div class="bg-gradient-maroon text-white px-4 py-3 text-center">
          <h4 class="text-sm font-extrabold tracking-wide">${escapeHtml(leader.name)}</h4>
          <p class="text-[11px] text-amber-200 font-medium">${escapeHtml(leader.role)}</p>
        </div>
      </div>
    </div>`;

  const textCol = `
    <div class="lg:col-span-8 space-y-4 order-2 ${isEven ? 'lg:order-1' : 'lg:order-2'}">
      <span class="inline-flex items-center gap-2 text-brand-maroon font-bold text-xs uppercase tracking-wider bg-white px-3.5 py-1 rounded-full shadow-sm border border-amber-200">
        <i class="fa-solid fa-feather-pointed text-brand-gold"></i> ${escapeHtml(leader.badge || 'Leadership')}
      </span>
      <h3 class="font-display text-2xl sm:text-3xl font-bold text-stone-900">${escapeHtml(leader.heading)}</h3>
      <div data-expanded="${isLong ? 'false' : 'true'}" class="text-stone-700 text-sm sm:text-base font-body leading-relaxed space-y-3 border-l-4 border-brand-maroon pl-4 ${isLong ? 'max-h-56 overflow-hidden transition-all duration-300' : ''}">
        ${paragraphs}
      </div>
      ${isLong ? `<button type="button" data-expand-message class="inline-flex items-center text-xs font-bold text-brand-maroon bg-amber-50 hover:bg-amber-100 px-3.5 py-1.5 rounded-full border border-amber-200 transition"><i class="fa-solid fa-chevron-down mr-1.5"></i> Read Full Message</button>` : ''}
      ${quoteBlock}
      <div class="pt-2">
        <h4 class="text-base font-extrabold text-stone-900">${escapeHtml(leader.name)}</h4>
        <p class="text-xs text-brand-saffron font-bold">${escapeHtml(leader.role)}</p>
        ${leader.email ? `<p class="text-xs text-stone-500 mt-0.5"><i class="fa-solid fa-envelope text-brand-gold mr-1"></i> ${escapeHtml(leader.email)}</p>` : ''}
      </div>
    </div>`;

  return `
    <div id="${escapeAttr(leader.id)}-message" class="card-elevate card-spotlight bg-gradient-to-br from-[#fdf9ef] to-white p-6 sm:p-10 rounded-3xl border border-amber-200/80 shadow-sm">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        ${textCol}
        ${photoCol}
      </div>
    </div>`;
}

function renderFacultyCard(member, idx) {
  const cat = member.category || 'prt';
  const styleMap = {
    admin: { border: 'border-2 border-brand-maroon/30 shadow-md', iconBg: 'bg-brand-maroon text-white', badgeCls: 'bg-brand-maroon text-white', icon: 'fa-user-tie', roleColor: 'text-brand-maroon' },
    tgt: { border: 'border border-amber-200/80 shadow-sm', iconBg: 'bg-amber-100 text-brand-maroon', badgeCls: 'bg-amber-100 text-amber-900', icon: 'fa-chalkboard-user', roleColor: 'text-brand-saffron' },
    prt: { border: 'border border-amber-200/80 shadow-sm', iconBg: 'bg-red-50 text-brand-maroon', badgeCls: 'bg-red-50 text-brand-maroon', icon: 'fa-book-open', roleColor: 'text-stone-500' },
    ntt: { border: 'border border-amber-200/80 shadow-sm', iconBg: 'bg-purple-50 text-purple-700', badgeCls: 'bg-purple-50 text-purple-700', icon: 'fa-shapes', roleColor: 'text-stone-500' },
    special: { border: 'border border-amber-200/80 shadow-sm', iconBg: 'bg-emerald-50 text-emerald-700', badgeCls: 'bg-emerald-50 text-emerald-700', icon: 'fa-star', roleColor: 'text-stone-500' }
  };
  const st = styleMap[cat] || styleMap.prt;
  const avatar = member.photo
    ? `<img src="${escapeAttr(member.photo)}" alt="${escapeAttr(member.name)}" class="w-12 h-12 rounded-full object-cover object-top border-2 border-brand-maroon shadow-sm">`
    : `<span class="w-10 h-10 rounded-full ${st.iconBg} flex items-center justify-center font-bold text-sm"><i class="fa-solid ${st.icon}"></i></span>`;

  return `
    <div class="staff-card card-elevate card-spotlight bg-white p-6 rounded-2xl ${st.border} flex flex-col justify-between" data-category="${escapeAttr(cat)}" data-name="${escapeAttr(member.name)}" data-role="${escapeAttr(member.badge || member.role)}">
      <div>
        <div class="flex items-center justify-between mb-3">
          ${avatar}
          <span class="text-[10px] ${st.badgeCls} font-extrabold px-2.5 py-0.5 rounded-full">${escapeHtml(member.badge || cat.toUpperCase())}</span>
        </div>
        <h3 class="font-extrabold text-stone-900 text-base">${escapeHtml(member.name)}</h3>
        <p class="text-xs ${st.roleColor} font-bold mt-0.5">${escapeHtml(member.role || '')}</p>
        <div class="mt-4 pt-3 border-t border-stone-100 text-xs text-stone-600">
          <p><strong>Qualification:</strong> ${escapeHtml(member.qualification || 'Qualified Educator')}</p>
          ${member.experience ? `<p class="mt-0.5"><strong>Experience:</strong> ${escapeHtml(member.experience)}</p>` : ''}
          <p class="text-[11px] text-stone-400 mt-0.5">Sl. No: ${idx + 1}</p>
        </div>
      </div>
    </div>`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}
