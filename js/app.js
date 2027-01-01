/* ============================================================================
   VEER HOSPITAL® — Frontend Application (Pure JavaScript + db.json)
   No frameworks, no build step. Works with `node server.js` or static server.
   ============================================================================ */

(function () {
  'use strict';

  const ICONS = {
    arrowRight:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    arrowUpRight:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>',
    menu:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>',
    close:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    shield:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>',
    heart:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    activity:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    wallet:
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>',
    check:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>',
    search:
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
    chevronLeft:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    chevronRight:
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
  };

  const NAV_ITEMS = [
    { href: 'index.html', label: 'Home' },
    { href: 'about.html', label: 'About' },
    { href: 'services.html', label: 'Facilities' },
    { href: 'doctors.html', label: 'Doctors' },
    { href: 'stories.html', label: 'Journal' },
    { href: 'careers.html', label: 'Careers' },
    { href: 'contact.html', label: 'Contact' },
  ];

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function currentPageName() {
    const p = window.location.pathname.split('/').pop();
    return !p || p === '' ? 'index.html' : p;
  }

  function phoneHref(phone) {
    return 'tel:' + String(phone || '').replace(/[^0-9+]/g, '');
  }

  async function loadDb() {
    try {
      const res = await fetch('/api/data', { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch {
      // Fallback to direct db.json for static previews
    }
    const res = await fetch('./db.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('Unable to load db.json');
    return await res.json();
  }

  function appointmentLink(specificUrl, globalUrl, label, cls) {
    const url = specificUrl || globalUrl || '';
    if (url && /^https?:\/\//i.test(url)) {
      return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="btn ${cls}">${esc(label || 'Book Appointment')}</a>`;
    }
    return `<a href="contact.html" class="btn ${cls}">${esc(label || 'Request Appointment')}</a>`;
  }

  function setupDrawer(triggerId, dialogId) {
    const trigger = document.getElementById(triggerId);
    const dialog = document.getElementById(dialogId);
    if (!trigger || !dialog) return;

    const closeBtn = dialog.querySelector('[data-drawer-close]');
    const open = () => {
      trigger.setAttribute('aria-expanded', 'true');
      dialog.showModal();
    };
    const close = () => {
      dialog.close();
      trigger.setAttribute('aria-expanded', 'false');
    };

    trigger.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    dialog.addEventListener('close', () => trigger.setAttribute('aria-expanded', 'false'));
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) close();
    });
    dialog.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
  }

  function renderHeaderFooter(db, isHome) {
    const h = db.hospital;
    const page = currentPageName();

    const drawerHtml = `
      <dialog id="mobile-nav-drawer" class="mobile-drawer" aria-label="Navigation drawer">
        <div class="mobile-drawer-wrap">
          <nav class="mobile-drawer-panel">
            <div class="drawer-head">
              <div class="brand">
                <img src="images/veer-logo.jpg" alt="" class="brand-logo" />
                <span class="brand-name" style="color:var(--forest-800)">${esc(h.shortName)}</span>
              </div>
              <button type="button" class="drawer-close" data-drawer-close aria-label="Close menu">${ICONS.close}</button>
            </div>
            <ul class="drawer-links">
              ${NAV_ITEMS.map(
                (item) =>
                  `<li><a href="${item.href}" class="${page === item.href ? 'active' : ''}">${item.label}</a></li>`
              ).join('')}
              <li><a href="admin.html" class="admin-link">Admin Portal</a></li>
            </ul>
            <div class="drawer-foot">
              ${appointmentLink('', h.globalAppointmentUrl, 'Request Appointment', 'btn-gold')}
              <p>24/7 Desk: <a href="${phoneHref(h.emergencyPhone)}"><strong>${esc(h.emergencyPhone)}</strong></a></p>
            </div>
          </nav>
        </div>
      </dialog>
    `;

    const navHtml = `
      <header class="hero-header site-unified-header${isHome ? '' : ' is-inner'}">
        <div class="container navbar-inner">
          <a href="index.html" class="brand">
            <img src="images/veer-logo.jpg" alt="${esc(h.name)} Logo" class="brand-logo" />
            <span class="brand-text">
              <span class="brand-name">${esc(h.name)}</span>
              <span class="brand-sub">Since ${esc(h.establishedYear)} · ${esc(h.addressLine1)}</span>
            </span>
          </a>
          <nav class="desktop-nav" aria-label="Primary navigation">
            ${NAV_ITEMS.filter((i) => i.href !== 'index.html')
              .map(
                (item) =>
                  `<a href="${item.href}" class="${page === item.href ? 'active' : ''}" ${
                    page === item.href ? 'aria-current="page"' : ''
                  }>${item.label}</a>`
              )
              .join('')}
            <a href="admin.html" class="admin-nav${page === 'admin.html' ? ' active' : ''}" ${
              page === 'admin.html' ? 'aria-current="page"' : ''
            }>Admin</a>
          </nav>
          <div class="nav-actions">
            <a href="contact.html" class="btn btn-ghost-light btn-sm nav-cta-desktop">
              <span>Request appointment</span>${ICONS.arrowUpRight}
            </a>
            <button type="button" id="unified-menu-btn" class="menu-toggle" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-nav-drawer">
              ${ICONS.menu}
            </button>
          </div>
        </div>
      </header>
      ${drawerHtml}
    `;

    const navTarget = document.getElementById('site-header');
    if (navTarget && !isHome) {
      navTarget.innerHTML = navHtml;
      setupDrawer('unified-menu-btn', 'mobile-nav-drawer');
    }

    const homeNavTarget = document.getElementById('home-overlay-nav');
    if (homeNavTarget && isHome) {
      homeNavTarget.innerHTML = navHtml;
      setupDrawer('unified-menu-btn', 'mobile-nav-drawer');
    }

    const footerTarget = document.getElementById('site-footer');
    if (footerTarget) {
      const year = new Date().getFullYear();
      footerTarget.innerHTML = `
        <footer class="site-footer">
          <div class="container">
            <div class="footer-grid">
              <div class="footer-col">
                <div class="brand">
                  <img src="images/veer-logo.jpg" alt="${esc(h.name)} Logo" class="brand-logo" />
                  <span class="brand-text">
                    <span class="brand-name" style="color:#fff">${esc(h.name)}</span>
                    <span class="brand-sub" style="color:var(--gold-light)">Since ${esc(h.establishedYear)} · ${esc(h.addressLine1)}</span>
                  </span>
                </div>
                <p style="margin:16px 0 0;font-size:0.88rem;max-width:320px;color:rgba(235,226,207,0.85)">
                  55+ years of accessible, affordable, and compassionate multi-speciality healthcare for Uklana Mandi, Hisar, and surrounding communities.
                </p>
                <p class="footer-motto">${esc(h.sanskritMotto)}</p>
              </div>
              <div class="footer-col">
                <h3>Hospital</h3>
                <ul>
                  <li><a href="index.html">Home</a></li>
                  <li><a href="about.html">About Us</a></li>
                  <li><a href="services.html">Facilities &amp; Services</a></li>
                  <li><a href="doctors.html">Doctors</a></li>
                  <li><a href="stories.html">Health Journal</a></li>
                </ul>
              </div>
              <div class="footer-col">
                <h3>Quick Links</h3>
                <ul>
                  <li><a href="careers.html">Careers</a></li>
                  <li><a href="contact.html">Contact Us</a></li>
                  <li><a href="privacy.html">Privacy Policy</a></li>
                  <li><a href="terms.html">Terms &amp; Conditions</a></li>
                  <li><a href="admin.html">Admin Dashboard</a></li>
                </ul>
              </div>
              <div class="footer-col">
                <h3>Contact &amp; Hours</h3>
                <ul>
                  <li>${esc(h.addressLine1)}, ${esc(h.addressLine2)}, ${esc(h.country)}</li>
                  <li><a href="${phoneHref(h.phone)}" style="color:#fff;font-weight:700">${esc(h.phone)}</a></li>
                  <li><a href="mailto:${esc(h.email)}">${esc(h.email)}</a></li>
                  <li style="color:rgba(235,226,207,0.78)">${esc(h.emergencyHours)}</li>
                </ul>
              </div>
            </div>
            <div class="footer-bottom">
              <span>© ${year} ${esc(h.name)}. Quality Healthcare at Affordable Prices.</span>
              <span>Instagram: ${esc(h.instagram)} · X: ${esc(h.twitter)}</span>
            </div>
          </div>
        </footer>
      `;
    }
  }

  function renderTestimonialsCarousel(container, testimonials) {
    const list = (testimonials || []).filter((t) => t.published);
    if (!container || list.length === 0) return;

    let idx = 0;
    let paused = false;
    let interacting = false;
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function draw() {
      const t = list[idx];
      container.innerHTML = `
        <div class="carousel-card" role="region" aria-roledescription="carousel" aria-label="Patient stories and testimonials" tabindex="0">
          <div class="carousel-grid">
            <div>
              <div class="carousel-eyebrow">
                <span class="carousel-rule" aria-hidden="true"></span>
                <span>${esc(t.department)}</span>
              </div>
              <blockquote class="carousel-quote">“${esc(t.quote)}”</blockquote>
              <div class="carousel-author">
                <span class="carousel-avatar" aria-hidden="true">${esc(t.patientLabel.charAt(0))}</span>
                <div>
                  <strong style="display:block;font-size:0.9rem;color:var(--forest-800)">${esc(t.patientLabel)}</strong>
                  <span style="font-size:0.78rem;color:var(--ink-muted)">${esc(t.department)} Patient</span>
                </div>
              </div>
            </div>
            ${
              list.length > 1
                ? `<div class="carousel-controls">
                    <p class="carousel-status" aria-live="polite">Story ${idx + 1} of ${list.length}</p>
                    <div class="carousel-btn-row">
                      <button type="button" class="carousel-icon-btn" data-prev aria-label="Previous testimonial">${ICONS.chevronLeft}</button>
                      <button type="button" class="carousel-icon-btn" data-next aria-label="Next testimonial">${ICONS.chevronRight}</button>
                      ${
                        !reduced
                          ? `<button type="button" class="carousel-pause-btn" data-pause aria-pressed="${paused}">${
                              paused ? 'Play' : 'Pause'
                            }</button>`
                          : ''
                      }
                    </div>
                    <div class="carousel-dots" role="group" aria-label="Select testimonial">
                      ${list
                        .map(
                          (item, i) =>
                            `<button type="button" class="carousel-dot ${
                              i === idx ? 'active' : ''
                            }" data-dot="${i}" aria-label="View story ${i + 1} from ${esc(
                              item.patientLabel
                            )}" ${i === idx ? 'aria-current="true"' : ''}></button>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
          </div>
        </div>
      `;

      const card = container.querySelector('.carousel-card');
      const prev = container.querySelector('[data-prev]');
      const next = container.querySelector('[data-next]');
      const pauseBtn = container.querySelector('[data-pause]');

      if (prev) prev.addEventListener('click', () => { idx = (idx - 1 + list.length) % list.length; draw(); });
      if (next) next.addEventListener('click', () => { idx = (idx + 1) % list.length; draw(); });
      if (pauseBtn) pauseBtn.addEventListener('click', () => { paused = !paused; draw(); });
      container.querySelectorAll('[data-dot]').forEach((dot) => {
        dot.addEventListener('click', () => { idx = Number(dot.getAttribute('data-dot')); draw(); });
      });
      if (card) {
        card.addEventListener('keydown', (e) => {
          if (e.key === 'ArrowLeft') { e.preventDefault(); idx = (idx - 1 + list.length) % list.length; draw(); }
          if (e.key === 'ArrowRight') { e.preventDefault(); idx = (idx + 1) % list.length; draw(); }
        });
      }
    }

    container.addEventListener('mouseenter', () => { interacting = true; });
    container.addEventListener('mouseleave', () => { interacting = false; });
    container.addEventListener('focusin', () => { interacting = true; });
    container.addEventListener('focusout', () => { interacting = false; });

    draw();

    if (list.length > 1 && !reduced) {
      window.setInterval(() => {
        if (!paused && !interacting) {
          idx = (idx + 1) % list.length;
          draw();
        }
      }, 6500);
    }
  }

  function renderHome(db) {
    const { hospital, homepage, departments, services, articles, testimonials } = db;
    const statsEl = document.getElementById('hero-stats');
    if (statsEl) {
      statsEl.innerHTML = homepage.stats
        .map(
          (s) =>
            `<div class="hero-stat"><p class="hero-stat-value">${esc(s.value)}</p><p class="hero-stat-label">${esc(s.label)}</p></div>`
        )
        .join('');
    }

    const timelineEl = document.getElementById('history-timeline');
    if (timelineEl) {
      timelineEl.innerHTML = homepage.timeline
        .map(
          (t) =>
            `<li class="timeline-item"><p class="timeline-date">${esc(t.date)}</p><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></li>`
        )
        .join('');
    }

    const deptEl = document.getElementById('home-departments');
    if (deptEl) {
      deptEl.innerHTML = departments
        .map(
          (d, i) => `
          <a href="services.html?department=${encodeURIComponent(d.slug)}" class="surface-card card-col">
            <div class="card-media card-media-dept">
              <img src="${esc(d.image)}" alt="${esc(d.name)}" loading="lazy" />
            </div>
            <div class="card-body">
              <span class="card-index">0${i + 1}</span>
              <h3 class="card-title">${esc(d.name)}</h3>
              <p class="card-desc">${esc(d.summary)}</p>
            </div>
          </a>`
        )
        .join('');
    }

    const svcEl = document.getElementById('home-services');
    if (svcEl) {
      svcEl.innerHTML = services
        .filter((s) => s.published)
        .map(
          (s) => `
          <a href="service.html?slug=${encodeURIComponent(s.slug)}" class="surface-card card-col">
            <div class="card-media">
              <img src="${esc(s.image)}" alt="${esc(s.name)}" loading="lazy" />
              <span class="card-badge">${esc(s.departmentName)}</span>
            </div>
            <div class="card-body">
              <h3 class="card-title">${esc(s.name)}</h3>
              <p class="card-desc">${esc(s.summary)}</p>
              <div class="card-foot">
                <span class="section-link">View service details ${ICONS.arrowRight}</span>
              </div>
            </div>
          </a>`
        )
        .join('');
    }

    renderTestimonialsCarousel(document.getElementById('home-testimonials'), testimonials);

    const pillarsEl = document.getElementById('home-pillars');
    if (pillarsEl) {
      pillarsEl.innerHTML = homepage.whyChooseItems
        .map(
          (p) => `
          <div class="pillar-card">
            <span class="pillar-icon">${ICONS[p.icon] || ICONS.shield}</span>
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.description)}</p>
          </div>`
        )
        .join('');
    }

    const artEl = document.getElementById('home-articles');
    if (artEl) {
      artEl.innerHTML = articles
        .filter((a) => a.published)
        .slice(0, 3)
        .map(
          (a) => `
          <a href="story.html?slug=${encodeURIComponent(a.slug)}" class="surface-card card-col">
            <div class="card-media">
              <img src="${esc(a.image)}" alt="${esc(a.title)}" loading="lazy" />
            </div>
            <div class="card-body">
              <div class="card-meta">
                <span class="chip-tag">${esc(a.category)}</span>
                <span>${esc(a.readTimeMinutes)} min read</span>
              </div>
              <h3 class="card-title" style="margin-top:12px">${esc(a.title)}</h3>
              <p class="card-desc">${esc(a.excerpt)}</p>
            </div>
          </a>`
        )
        .join('');
    }

    const phoneEl = document.getElementById('home-contact-phone');
    if (phoneEl) {
      phoneEl.textContent = hospital.phone;
      phoneEl.href = phoneHref(hospital.phone);
    }
    const emailEl = document.getElementById('home-contact-email');
    if (emailEl) {
      emailEl.textContent = hospital.email;
      emailEl.href = `mailto:${hospital.email}`;
    }
  }

  function renderAbout(db) {
    const galEl = document.getElementById('about-gallery');
    if (!galEl) return;
    galEl.innerHTML = db.gallery
      .filter((g) => g.published)
      .map(
        (g) => `
        <figure class="surface-card card-col" style="margin:0">
          <div class="card-media card-media-dept">
            <img src="${esc(g.imageUrl)}" alt="${esc(g.alt)}" loading="lazy" />
          </div>
          <figcaption class="card-body">
            <span class="card-index">${esc(g.category)}</span>
            <h3 class="card-title">${esc(g.title)}</h3>
          </figcaption>
        </figure>`
      )
      .join('');
  }

  function renderServicesPage(db) {
    const grid = document.getElementById('services-grid');
    const chips = document.getElementById('services-chips');
    const search = document.getElementById('service-search');
    const clearBtn = document.getElementById('service-clear');
    const countEl = document.getElementById('services-count');
    if (!grid) return;

    const services = db.services.filter((s) => s.published);
    const params = new URLSearchParams(window.location.search);
    let activeDept = params.get('department') || 'all';
    let query = '';

    function drawChips() {
      chips.innerHTML = `
        <button type="button" class="filter-chip ${activeDept === 'all' ? 'active' : ''}" aria-pressed="${activeDept === 'all'}" data-dept="all">All Departments</button>
        ${db.departments
          .map(
            (d) =>
              `<button type="button" class="filter-chip ${activeDept === d.slug ? 'active' : ''}" aria-pressed="${activeDept === d.slug}" data-dept="${esc(d.slug)}">${esc(d.name)}</button>`
          )
          .join('')}
      `;
      chips.querySelectorAll('[data-dept]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeDept = btn.getAttribute('data-dept');
          drawChips();
          drawList();
        });
      });
    }

    function drawList() {
      const q = query.trim().toLowerCase();
      const filtered = services.filter((s) => {
        const okDept = activeDept === 'all' || s.departmentSlug === activeDept;
        const okQ =
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q) ||
          s.departmentName.toLowerCase().includes(q) ||
          (s.treatments || []).some((t) => t.toLowerCase().includes(q));
        return okDept && okQ;
      });
      countEl.textContent = `Showing ${filtered.length} of ${services.length} services`;
      if (clearBtn) clearBtn.style.display = query ? 'inline-flex' : 'none';

      if (filtered.length === 0) {
        grid.className = '';
        grid.innerHTML = `<div class="empty-state"><h3 style="margin:0;color:var(--forest-800)">No matching services found</h3><p style="color:var(--ink-muted)">Try clearing your search or selecting another department.</p><button type="button" class="btn btn-forest btn-sm" id="reset-svc">Reset filters</button></div>`;
        document.getElementById('reset-svc')?.addEventListener('click', () => {
          query = '';
          activeDept = 'all';
          search.value = '';
          drawChips();
          drawList();
        });
        return;
      }

      grid.className = 'grid-2';
      grid.innerHTML = filtered
        .map(
          (s) => `
          <article class="surface-card card-col">
            <div class="card-media">
              <img src="${esc(s.image)}" alt="${esc(s.name)}" loading="lazy" />
              <span class="card-badge">${esc(s.departmentName)}</span>
            </div>
            <div class="card-body">
              <h2 class="card-title">${esc(s.name)}</h2>
              <p class="card-desc">${esc(s.summary)}</p>
              <div class="card-foot">
                <a href="service.html?slug=${encodeURIComponent(s.slug)}" class="section-link">Service Details ${ICONS.arrowRight}</a>
                ${appointmentLink(s.appointmentUrl, db.hospital.globalAppointmentUrl, 'Book', 'btn-gold btn-sm')}
              </div>
            </div>
          </article>`
        )
        .join('');
    }

    search?.addEventListener('input', (e) => { query = e.target.value; drawList(); });
    clearBtn?.addEventListener('click', () => { query = ''; search.value = ''; drawList(); });
    drawChips();
    drawList();
  }

  function renderServiceDetail(db) {
    const root = document.getElementById('service-detail-root');
    if (!root) return;
    const slug = new URLSearchParams(window.location.search).get('slug');
    const svc = db.services.find((s) => s.slug === slug && s.published) || db.services[0];
    if (!svc) {
      root.innerHTML = '<div class="container section"><p>Service not found.</p></div>';
      return;
    }
    document.title = `${svc.name} | ${db.hospital.shortName}`;
    const related = db.doctors.filter(
      (d) => d.published && (svc.relatedDoctorSlugs || []).includes(d.slug)
    );

    root.innerHTML = `
      <section class="page-hero">
        <div class="container">
          <a href="services.html" class="back-link">← Back to Services</a>
          <p class="section-eyebrow-light">${esc(svc.departmentName)}</p>
          <h1>${esc(svc.name)}</h1>
          <p class="lead">${esc(svc.summary)}</p>
          <div style="margin-top:26px">${appointmentLink(svc.appointmentUrl, db.hospital.globalAppointmentUrl, 'Book Consultation', 'btn-gold btn-lg')}</div>
        </div>
      </section>
      <section class="section">
        <div class="container detail-layout">
          <div>
            <img src="${esc(svc.image)}" alt="${esc(svc.name)}" class="detail-hero-img" />
            <h2 class="section-title" style="font-size:1.7rem;margin-top:34px">Overview</h2>
            <p style="color:var(--ink-secondary)">${esc(svc.description)}</p>
            <h2 class="section-title" style="font-size:1.7rem;margin-top:34px">Key Treatments &amp; Procedures</h2>
            <ul class="check-list check-list-2">
              ${(svc.treatments || []).map((t) => `<li><span style="color:var(--gold)">${ICONS.check}</span><span>${esc(t)}</span></li>`).join('')}
            </ul>
            <h2 class="section-title" style="font-size:1.7rem;margin-top:34px">Supporting Facilities</h2>
            <ul class="check-list check-list-2">
              ${(svc.facilities || []).map((f) => `<li style="background:#fff;font-weight:600;color:var(--forest-800)">${esc(f)}</li>`).join('')}
            </ul>
          </div>
          <aside class="sidebar-card">
            <h2 style="margin:0;font-size:1.1rem;color:var(--forest-800)">Related Specialists</h2>
            ${
              related.length === 0
                ? '<p style="font-size:0.88rem;color:var(--ink-muted)">Contact reception to be matched with a specialist.</p>'
                : related
                    .map(
                      (d) => `
                  <a href="doctor.html?slug=${encodeURIComponent(d.slug)}" class="mini-doctor">
                    <img src="${esc(d.photo)}" alt="${esc(d.name)}" />
                    <div>
                      <strong style="display:block;font-size:0.88rem;color:var(--forest-800)">${esc(d.name)}</strong>
                      <span style="font-size:0.76rem;color:var(--ink-muted)">${esc(d.title)}</span>
                    </div>
                  </a>`
                    )
                    .join('')
            }
            <div style="margin-top:20px">${appointmentLink(svc.appointmentUrl, db.hospital.globalAppointmentUrl, 'Schedule Now', 'btn-gold')}</div>
          </aside>
        </div>
      </section>
    `;
  }

  function renderDoctorsPage(db) {
    const grid = document.getElementById('doctors-grid');
    const chips = document.getElementById('doctors-chips');
    const search = document.getElementById('doctor-search');
    const clearBtn = document.getElementById('doctor-clear');
    const countEl = document.getElementById('doctors-count');
    if (!grid) return;

    const doctors = db.doctors.filter((d) => d.published);
    const specs = ['All', ...Array.from(new Set(doctors.map((d) => d.specialty))).sort()];
    let activeSpec = 'All';
    let query = '';

    function drawChips() {
      chips.innerHTML = specs
        .map(
          (s) =>
            `<button type="button" class="filter-chip ${activeSpec === s ? 'active' : ''}" aria-pressed="${activeSpec === s}" data-spec="${esc(s)}">${esc(s)}</button>`
        )
        .join('');
      chips.querySelectorAll('[data-spec]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeSpec = btn.getAttribute('data-spec');
          drawChips();
          drawList();
        });
      });
    }

    function drawList() {
      const q = query.trim().toLowerCase();
      const filtered = doctors.filter((d) => {
        const okSpec = activeSpec === 'All' || d.specialty === activeSpec;
        const okQ =
          !q ||
          d.name.toLowerCase().includes(q) ||
          d.specialty.toLowerCase().includes(q) ||
          d.title.toLowerCase().includes(q) ||
          (d.languages || []).some((l) => l.toLowerCase().includes(q));
        return okSpec && okQ;
      });
      countEl.textContent = `Showing ${filtered.length} of ${doctors.length} specialists`;
      if (clearBtn) clearBtn.style.display = query ? 'inline-flex' : 'none';

      if (filtered.length === 0) {
        grid.className = '';
        grid.innerHTML = `<div class="empty-state"><h3 style="margin:0;color:var(--forest-800)">No matching specialists found</h3><p style="color:var(--ink-muted)">Try clearing your search or selecting another specialty.</p><button type="button" class="btn btn-forest btn-sm" id="reset-doc">Reset filters</button></div>`;
        document.getElementById('reset-doc')?.addEventListener('click', () => {
          query = '';
          activeSpec = 'All';
          search.value = '';
          drawChips();
          drawList();
        });
        return;
      }

      grid.className = 'grid-3';
      grid.innerHTML = filtered
        .map(
          (d) => `
          <article class="surface-card card-col">
            <div class="card-media card-media-portrait">
              <img src="${esc(d.photo)}" alt="${esc(d.name)}" loading="lazy" />
            </div>
            <div class="card-body">
              <span class="card-index">${esc(d.specialty)} · ${esc(d.experienceYears)}+ Years</span>
              <h2 class="card-title">${esc(d.name)}</h2>
              <p class="card-desc">${esc(d.title)}</p>
              <p style="margin:8px 0 0;font-size:0.78rem;color:var(--ink-muted)">Languages: ${esc((d.languages || []).join(', '))}</p>
              <div class="card-foot">
                <a href="doctor.html?slug=${encodeURIComponent(d.slug)}" class="section-link">View Profile ${ICONS.arrowRight}</a>
                ${appointmentLink(d.appointmentUrl, db.hospital.globalAppointmentUrl, 'Book', 'btn-gold btn-sm')}
              </div>
            </div>
          </article>`
        )
        .join('');
    }

    search?.addEventListener('input', (e) => { query = e.target.value; drawList(); });
    clearBtn?.addEventListener('click', () => { query = ''; search.value = ''; drawList(); });
    drawChips();
    drawList();
  }

  function renderDoctorDetail(db) {
    const root = document.getElementById('doctor-detail-root');
    if (!root) return;
    const slug = new URLSearchParams(window.location.search).get('slug');
    const doc = db.doctors.find((d) => d.slug === slug && d.published) || db.doctors[0];
    if (!doc) return;
    document.title = `${doc.name} | ${db.hospital.shortName}`;

    const related = db.services.filter(
      (s) =>
        s.published &&
        ((s.relatedDoctorSlugs || []).includes(doc.slug) || s.departmentSlug === doc.departmentSlug)
    );

    root.innerHTML = `
      <section class="section section-ivory" style="border-bottom:1px solid var(--border-subtle)">
        <div class="container">
          <a href="doctors.html" class="section-link" style="margin-bottom:24px">← Back to Doctors Directory</a>
          <div class="split-grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">
            <div class="campus-frame" style="max-width:340px">
              <img src="${esc(doc.photo)}" alt="${esc(doc.name)}" style="aspect-ratio:4/4.6;object-position:top" />
            </div>
            <div>
              <span class="chip-tag">${esc(doc.specialty)} · ${esc(doc.experienceYears)}+ Years Experience</span>
              <h1 class="section-title" style="margin-top:14px">${esc(doc.name)}</h1>
              <p style="font-size:1.1rem;color:var(--ink-secondary);margin:8px 0 0">${esc(doc.title)}</p>
              <p style="font-size:0.9rem;color:var(--ink-muted);margin:14px 0 0">Languages: ${esc((doc.languages || []).join(', '))} · ${esc(doc.consultationInfo)}</p>
              <div style="margin-top:24px">${appointmentLink(doc.appointmentUrl, db.hospital.globalAppointmentUrl, 'Book Consultation', 'btn-gold btn-lg')}</div>
            </div>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container detail-layout">
          <div>
            <h2 class="section-title" style="font-size:1.7rem">Biography</h2>
            <p style="color:var(--ink-secondary)">${esc(doc.biography)}</p>
            <h2 class="section-title" style="font-size:1.7rem;margin-top:34px">Qualifications &amp; Training</h2>
            <ul class="check-list">
              ${(doc.qualifications || []).map((q) => `<li><span style="color:var(--gold)">${ICONS.check}</span><span>${esc(q)}</span></li>`).join('')}
            </ul>
          </div>
          <aside class="sidebar-card">
            <h2 style="margin:0;font-size:1.1rem;color:var(--forest-800)">Related Services</h2>
            ${related
              .map(
                (s) =>
                  `<a href="service.html?slug=${encodeURIComponent(s.slug)}" class="mini-doctor" style="display:block;font-weight:600;color:var(--forest-800)">${esc(s.name)}</a>`
              )
              .join('')}
          </aside>
        </div>
      </section>
    `;
  }

  function renderStoriesPage(db) {
    const grid = document.getElementById('stories-grid');
    if (!grid) return;
    grid.innerHTML = db.articles
      .filter((a) => a.published)
      .map(
        (a) => `
        <a href="story.html?slug=${encodeURIComponent(a.slug)}" class="surface-card card-col">
          <div class="card-media">
            <img src="${esc(a.image)}" alt="${esc(a.title)}" loading="lazy" />
          </div>
          <div class="card-body">
            <div class="card-meta">
              <span class="chip-tag">${esc(a.category)}</span>
              <span>${esc(a.readTimeMinutes)} min read</span>
            </div>
            <h2 class="card-title" style="margin-top:12px">${esc(a.title)}</h2>
            <p class="card-desc">${esc(a.excerpt)}</p>
            <div class="card-foot">
              <span style="font-size:0.78rem;color:var(--ink-muted)">${esc(a.authorName)}</span>
              <span class="section-link">Read ${ICONS.arrowRight}</span>
            </div>
          </div>
        </a>`
      )
      .join('');
  }

  function renderStoryDetail(db) {
    const root = document.getElementById('story-detail-root');
    if (!root) return;
    const slug = new URLSearchParams(window.location.search).get('slug');
    const a = db.articles.find((x) => x.slug === slug && x.published) || db.articles[0];
    if (!a) return;
    document.title = `${a.title} | ${db.hospital.shortName}`;

    const paragraphs = String(a.content || '').split(/\n\s*\n/).filter(Boolean);
    root.innerHTML = `
      <section class="section section-ivory" style="border-bottom:1px solid var(--border-subtle)">
        <div class="container-narrow">
          <a href="stories.html" class="section-link" style="margin-bottom:20px">← Back to All Stories</a>
          <div class="card-meta" style="justify-content:flex-start;gap:14px">
            <span class="chip-tag">${esc(a.category)}</span>
            <span>${esc(a.publishedAt)}</span>
            <span>${esc(a.readTimeMinutes)} min read</span>
          </div>
          <h1 class="section-title" style="margin-top:16px">${esc(a.title)}</h1>
          <p style="margin:14px 0 0;font-size:1.1rem;color:var(--ink-secondary)">${esc(a.excerpt)}</p>
          <p style="margin:16px 0 0;font-size:0.88rem;color:var(--forest-800)"><strong>${esc(a.authorName)}</strong> · <span style="color:var(--ink-muted)">${esc(a.authorRole)}</span></p>
        </div>
      </section>
      <section class="section">
        <div class="container-narrow">
          <img src="${esc(a.image)}" alt="${esc(a.title)}" class="detail-hero-img" />
          <div class="article-content">${paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
          <div class="cta-strip">
            <div>
              <h2 style="margin:0;font-size:1.25rem;color:var(--forest-800)">Have a question for a specialist?</h2>
              <p style="margin:4px 0 0;font-size:0.9rem;color:var(--ink-secondary)">Schedule a consultation or contact our care desk.</p>
            </div>
            ${appointmentLink('', db.hospital.globalAppointmentUrl, 'Request Appointment', 'btn-gold')}
          </div>
        </div>
      </section>
    `;
  }

  function renderCareersPage(db) {
    const listEl = document.getElementById('jobs-list');
    const countEl = document.getElementById('jobs-count');
    if (!listEl) return;
    const jobs = db.jobs.filter((j) => j.published);
    if (countEl) countEl.textContent = `${jobs.length} Open ${jobs.length === 1 ? 'Role' : 'Roles'}`;

    if (jobs.length === 0) {
      listEl.innerHTML = '<div class="empty-state"><p style="color:var(--ink-muted)">No open roles are currently published. Please check back soon.</p></div>';
      return;
    }

    listEl.innerHTML = jobs
      .map(
        (j) => `
        <article class="surface-card job-card">
          <div class="job-head">
            <div>
              <span class="card-index" style="text-transform:uppercase">${esc(j.department)}</span>
              <h3 class="card-title" style="font-size:1.4rem">${esc(j.title)}</h3>
              <div class="job-meta">
                <span>${esc(j.location)}</span>
                <span>· ${esc(j.employmentType)}</span>
              </div>
            </div>
            <a href="mailto:${esc(j.applyEmail)}?subject=${encodeURIComponent('Application: ' + j.title)}" class="btn btn-forest">Apply via Email</a>
          </div>
          <p class="card-desc" style="margin-top:16px">${esc(j.summary)}</p>
          <ul class="check-list check-list-2">
            ${(j.requirements || []).map((r) => `<li><span style="color:var(--gold)">${ICONS.check}</span><span>${esc(r)}</span></li>`).join('')}
          </ul>
        </article>`
      )
      .join('');
  }

  function setupContactPage(db) {
    const infoEl = document.getElementById('contact-info');
    if (infoEl) {
      const h = db.hospital;
      infoEl.innerHTML = `
        <div class="info-card">
          <h2 style="margin:0;font-size:1.45rem;color:var(--forest-800)">Hospital Information</h2>
          <div class="info-list">
            <div class="info-item"><span>${esc(h.addressLine1)}<br>${esc(h.addressLine2)}<br>${esc(h.city)}, ${esc(h.country)}</span></div>
            <div class="info-item"><a href="${phoneHref(h.phone)}" style="font-weight:700;color:var(--forest-800)">Phone: ${esc(h.phone)}</a></div>
            <div class="emergency-box">Emergency: ${esc(h.emergencyPhone)}</div>
            <div class="info-item"><a href="mailto:${esc(h.email)}">Email: ${esc(h.email)}</a></div>
            <div class="info-item"><span>Visiting Hours: ${esc(h.visitingHours)}<br>${esc(h.emergencyHours)}</span></div>
          </div>
        </div>
        <div class="map-note">
          <strong style="color:var(--forest-800)">Campus Location &amp; Directions</strong>
          <p style="margin:6px 0 0">${esc(h.mapEmbedNote)}</p>
        </div>
      `;
    }

    const form = document.getElementById('contact-form');
    if (!form) return;
    const summary = document.getElementById('contact-summary');
    const success = document.getElementById('contact-success');
    const submitBtn = document.getElementById('contact-submit');

    const rules = {
      fullName: (v) => (!v.trim() ? 'Enter your full name.' : v.trim().length < 2 ? 'Name must be at least 2 characters.' : ''),
      email: (v) => (!v.trim() ? 'Enter your email address.' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? 'Enter a valid email address.' : ''),
      subject: (v) => (!v.trim() ? 'Enter a subject for your inquiry.' : ''),
      message: (v) => (!v.trim() ? 'Enter your message.' : v.trim().length < 10 ? 'Message must be at least 10 characters.' : ''),
    };

    function setFieldErr(name, msg) {
      const input = form.elements[name];
      const errEl = document.getElementById(`err-${name}`);
      if (!input || !errEl) return;
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      errEl.textContent = msg;
      errEl.hidden = !msg;
    }

    Object.keys(rules).forEach((name) => {
      const input = form.elements[name];
      if (!input) return;
      input.addEventListener('blur', () => setFieldErr(name, rules[name](input.value)));
      input.addEventListener('input', () => {
        if (input.getAttribute('aria-invalid') === 'true' && !rules[name](input.value)) {
          setFieldErr(name, '');
        }
      });
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      success.hidden = true;
      summary.hidden = true;

      const errs = [];
      Object.keys(rules).forEach((name) => {
        const msg = rules[name](form.elements[name].value);
        setFieldErr(name, msg);
        if (msg) errs.push({ name, msg });
      });

      if (errs.length) {
        summary.innerHTML = `<strong>There is a problem with your inquiry</strong><ul>${errs
          .map((er) => `<li><a href="#field-${er.name}">${esc(er.msg)}</a></li>`)
          .join('')}</ul>`;
        summary.hidden = false;
        summary.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: form.elements.fullName.value,
            email: form.elements.email.value,
            phone: form.elements.phone.value,
            subject: form.elements.subject.value,
            message: form.elements.message.value,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Could not send inquiry.');
        success.textContent = json.message || 'Thank you. Your inquiry has been saved.';
        success.hidden = false;
        form.reset();
      } catch (err) {
        summary.innerHTML = `<strong>Unable to submit inquiry</strong><p style="margin:6px 0 0">${esc(err.message)}. Start the local server with <code>npm start</code> to save inquiries to <code>db.json</code>.</p>`;
        summary.hidden = false;
        summary.focus();
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Inquiry';
      }
    });
  }

  function setupScrollReveals() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );
    items.forEach((el) => io.observe(el));
  }

  async function init() {
    const pageType = document.body.dataset.page || '';
    try {
      const db = await loadDb();
      renderHeaderFooter(db, pageType === 'home');
      if (pageType === 'home') renderHome(db);
      else if (pageType === 'about') renderAbout(db);
      else if (pageType === 'services') renderServicesPage(db);
      else if (pageType === 'service-detail') renderServiceDetail(db);
      else if (pageType === 'doctors') renderDoctorsPage(db);
      else if (pageType === 'doctor-detail') renderDoctorDetail(db);
      else if (pageType === 'stories') renderStoriesPage(db);
      else if (pageType === 'story-detail') renderStoryDetail(db);
      else if (pageType === 'careers') renderCareersPage(db);
      else if (pageType === 'contact') setupContactPage(db);
      setupScrollReveals();
    } catch (err) {
      console.error('Veer Hospital init error:', err);
      setupScrollReveals();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
