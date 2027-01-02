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
    instagram:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>',
    facebook:
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>',
    xSocial:
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
  };

  function socialLinksHtml(h, variant) {
    const igHandle = String(h.instagram || 'veerhospitalonline').replace(/^@/, '');
    const fbHandle = String(h.facebook || 'veerhospitalonline').replace(/^@/, '');
    const xHandle = String(h.twitter || 'veerhospital').replace(/^@/, '');
    const igUrl = h.instagramUrl || `https://www.instagram.com/${encodeURIComponent(igHandle)}`;
    const fbUrl = h.facebookUrl || `https://www.facebook.com/${encodeURIComponent(fbHandle)}`;
    const xUrl = h.twitterUrl || `https://x.com/${encodeURIComponent(xHandle)}`;
    const cls = variant === 'light' ? 'social-links is-light' : 'social-links';
    return `
      <div class="${cls}" aria-label="Veer Hospital social media links">
        <a href="${esc(igUrl)}" target="_blank" rel="noopener noreferrer" class="social-link" aria-label="Follow Veer Hospital on Instagram" title="Instagram">
          ${ICONS.instagram}<span>Instagram</span>
        </a>
        <a href="${esc(fbUrl)}" target="_blank" rel="noopener noreferrer" class="social-link" aria-label="Follow Veer Hospital on Facebook" title="Facebook">
          ${ICONS.facebook}<span>Facebook</span>
        </a>
        <a href="${esc(xUrl)}" target="_blank" rel="noopener noreferrer" class="social-link" aria-label="Follow Veer Hospital on X" title="X">
          ${ICONS.xSocial}<span>X</span>
        </a>
      </div>
    `;
  }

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
    const isStaticNetlify = /\.netlify\.app$/i.test(window.location.hostname);
    if (!isStaticNetlify) {
      try {
        const res = await fetch('/api/data');
        if (res.ok) return await res.json();
      } catch {
        // Fallback to direct db.json for static previews
      }
    }
    const res = await fetch('./db.json');
    if (!res.ok) throw new Error('Unable to load hospital data');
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
              ${window.VeerI18n ? window.VeerI18n.buildSwitcherMarkup('drawer') : ''}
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
            ${window.VeerI18n ? window.VeerI18n.buildSwitcherMarkup('desktop') : ''}
            <a href="contact.html" class="btn btn-ghost-light btn-sm nav-cta-desktop">
              <span>Appointment</span>${ICONS.arrowUpRight}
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

    if (window.VeerI18n) window.VeerI18n.initAfterHeader();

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
                ${socialLinksHtml(h, 'dark')}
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
                  <li>${
                    h.mapUrl
                      ? `<a href="${esc(h.mapUrl)}" target="_blank" rel="noopener noreferrer">${esc(h.addressLine1)}, ${esc(h.addressLine2)}, ${esc(h.country)}</a>`
                      : `${esc(h.addressLine1)}, ${esc(h.addressLine2)}, ${esc(h.country)}`
                  }</li>
                  <li><a href="${phoneHref(h.phone)}" style="color:#fff;font-weight:700">${esc(h.phone)}</a></li>
                  <li><a href="mailto:${esc(h.email)}">${esc(h.email)}</a></li>
                  <li style="color:rgba(235,226,207,0.78)">${esc(h.emergencyHours)}</li>
                </ul>
              </div>
            </div>
            <div class="footer-bottom">
              <span>© ${year} ${esc(h.name)}. Quality Healthcare at Affordable Prices.</span>
              <span>Follow us on Instagram · Facebook · X</span>
            </div>
          </div>
        </footer>
        <nav class="mobile-action-bar" aria-label="Quick hospital actions">
          <a href="${phoneHref(h.emergencyPhone)}" class="mobile-action-item is-emergency">
            ${ICONS.activity}<span>Emergency</span>
          </a>
          <a href="doctors.html" class="mobile-action-item">
            ${ICONS.shield}<span>Doctors</span>
          </a>
          <a href="services.html" class="mobile-action-item">
            ${ICONS.search}<span>Services</span>
          </a>
          <a href="contact.html" class="mobile-action-item is-primary">
            ${ICONS.check}<span>Book</span>
          </a>
        </nav>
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
    const heroForm = document.getElementById('hero-search-form');
    const heroInput = document.getElementById('hero-search-input');
    if (heroForm && heroInput) {
      heroForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = heroInput.value.trim();
        if (!q) {
          window.location.href = 'services.html';
          return;
        }
        const lower = q.toLowerCase();
        const isDocQuery =
          lower.startsWith('dr') ||
          (db.doctors || []).some(
            (d) =>
              d.published &&
              (d.name.toLowerCase().includes(lower) || d.specialty.toLowerCase().includes(lower))
          );
        window.location.href = isDocQuery
          ? `doctors.html?q=${encodeURIComponent(q)}`
          : `services.html?q=${encodeURIComponent(q)}`;
      });
    }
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
    const aboutPillars = document.getElementById('about-pillars');
    if (aboutPillars && Array.isArray(db.homepage?.whyChooseItems)) {
      aboutPillars.innerHTML = db.homepage.whyChooseItems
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
    let query = params.get('q') || '';
    if (query && search) search.value = query;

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
    let query = new URLSearchParams(window.location.search).get('q') || '';
    if (query && search) search.value = query;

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
    const jobs = (db.jobs || []).filter((j) => j.published);
    if (countEl) countEl.textContent = `${jobs.length} Open ${jobs.length === 1 ? 'Role' : 'Roles'}`;

    if (jobs.length === 0) {
      listEl.innerHTML = '<div class="empty-state"><p style="color:var(--ink-muted)">No specific roles are listed right now, but you can still submit a general application with your PDF resume.</p></div>';
    } else {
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
              <button type="button" class="btn btn-forest" data-apply-job="${esc(j.title)}" data-apply-id="${esc(j.id)}">Apply Now ${ICONS.arrowRight}</button>
            </div>
            <p class="card-desc" style="margin-top:16px">${esc(j.summary)}</p>
            <ul class="check-list check-list-2">
              ${(j.requirements || []).map((r) => `<li><span style="color:var(--gold)">${ICONS.check}</span><span>${esc(r)}</span></li>`).join('')}
            </ul>
          </article>`
        )
        .join('');
    }

    const dialog = document.getElementById('career-apply-dialog');
    const form = document.getElementById('career-apply-form');
    if (!dialog || !form) return;

    // Fallback light dismiss for browsers without <dialog closedby>
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (e) => {
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
          dialog.close();
        }
      });
    }

    const jobSelect = document.getElementById('app-job');
    const resumeInput = document.getElementById('app-resume');
    const dropzone = document.getElementById('resume-dropzone');
    const fileLabel = document.getElementById('resume-file-label');
    const errSummary = document.getElementById('career-error-summary');
    const successBox = document.getElementById('career-success');
    const fieldsWrap = document.getElementById('career-fields-wrap');
    const submitBtn = document.getElementById('career-submit-btn');
    const MAX_PDF_BYTES = 5 * 1024 * 1024;

    if (jobSelect) {
      jobSelect.innerHTML =
        `<option value="">Select a position…</option>` +
        jobs.map((j) => `<option value="${esc(j.title)}" data-job-id="${esc(j.id)}">${esc(j.title)} — ${esc(j.department)}</option>`).join('') +
        `<option value="General Application" data-job-id="general">General Application (Any Suitable Department)</option>`;
    }

    function setErr(id, msg) {
      const el = document.getElementById(`err-${id}`);
      const input = document.getElementById(id);
      if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (el) {
        el.textContent = msg;
        el.hidden = !msg;
      }
    }

    function validateResumeFile(file) {
      if (!file) return 'Please upload your CV / Resume in PDF format.';
      const isPdfName = /\.pdf$/i.test(file.name);
      const isPdfMime = !file.type || file.type === 'application/pdf';
      if (!isPdfName || !isPdfMime) {
        return 'Only PDF (.pdf) files are allowed. Please convert your CV to PDF and try again.';
      }
      if (file.size === 0) return 'The selected file is empty.';
      if (file.size > MAX_PDF_BYTES) {
        const mb = (file.size / (1024 * 1024)).toFixed(2);
        return `File is too large (${mb} MB). Maximum allowed size is 5 MB.`;
      }
      return '';
    }

    function updateFileUI(file) {
      const msg = file ? validateResumeFile(file) : '';
      if (file && !msg) {
        const sizeLabel =
          file.size >= 1024 * 1024
            ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
            : `${Math.max(1, Math.round(file.size / 1024))} KB`;
        fileLabel.innerHTML = `<strong>${esc(file.name)}</strong> (${sizeLabel}) — ready to upload`;
        dropzone.classList.add('has-file');
        dropzone.classList.remove('has-error');
        setErr('app-resume', '');
      } else {
        fileLabel.textContent = 'Click to choose your PDF resume or drag & drop here';
        dropzone.classList.remove('has-file');
        if (msg) {
          dropzone.classList.add('has-error');
          setErr('app-resume', msg);
        }
      }
    }

    function openApplyDialog(presetTitle) {
      form.reset();
      errSummary.hidden = true;
      successBox.hidden = true;
      fieldsWrap.hidden = false;
      dropzone.classList.remove('has-file', 'has-error');
      fileLabel.textContent = 'Click to choose your PDF resume or drag & drop here';
      ['app-job', 'app-fullName', 'app-phone', 'app-email', 'app-resume'].forEach((id) => setErr(id, ''));
      if (presetTitle && jobSelect) jobSelect.value = presetTitle;
      const titleEl = document.getElementById('career-dialog-title');
      if (titleEl) titleEl.textContent = presetTitle && presetTitle !== 'General Application' ? `Apply: ${presetTitle}` : 'Career Application';
      dialog.showModal();
    }

    listEl.querySelectorAll('[data-apply-job]').forEach((btn) => {
      btn.addEventListener('click', () => openApplyDialog(btn.getAttribute('data-apply-job')));
    });
    document.getElementById('general-apply-btn')?.addEventListener('click', () => openApplyDialog('General Application'));
    document.getElementById('general-apply-btn-2')?.addEventListener('click', () => openApplyDialog('General Application'));
    document.getElementById('career-dialog-close')?.addEventListener('click', () => dialog.close());
    document.getElementById('career-dialog-cancel')?.addEventListener('click', () => dialog.close());

    resumeInput?.addEventListener('change', () => updateFileUI(resumeInput.files?.[0]));

    if (dropzone && resumeInput) {
      ['dragenter', 'dragover'].forEach((ev) =>
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.add('is-dragover');
        })
      );
      ['dragleave', 'drop'].forEach((ev) =>
        dropzone.addEventListener(ev, (e) => {
          e.preventDefault();
          dropzone.classList.remove('is-dragover');
        })
      );
      dropzone.addEventListener('drop', (e) => {
        const file = e.dataTransfer?.files?.[0];
        if (!file) return;
        const dt = new DataTransfer();
        dt.items.add(file);
        resumeInput.files = dt.files;
        updateFileUI(file);
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errSummary.hidden = true;
      successBox.hidden = true;

      const errors = [];
      const jobVal = form.elements.jobTitle.value.trim();
      const fullNameVal = form.elements.fullName.value.trim();
      const phoneVal = form.elements.phone.value.trim();
      const emailVal = form.elements.email.value.trim();
      const file = resumeInput.files?.[0];

      if (!jobVal) { setErr('app-job', 'Please select a position.'); errors.push('Select a position.'); } else setErr('app-job', '');
      if (fullNameVal.length < 2) { setErr('app-fullName', 'Enter your full name.'); errors.push('Enter your full name.'); } else setErr('app-fullName', '');
      if (phoneVal.replace(/\D/g, '').length < 7) { setErr('app-phone', 'Enter a valid phone number.'); errors.push('Enter a valid phone number.'); } else setErr('app-phone', '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) { setErr('app-email', 'Enter a valid email address.'); errors.push('Enter a valid email address.'); } else setErr('app-email', '');
      const resumeErr = validateResumeFile(file);
      if (resumeErr) {
        setErr('app-resume', resumeErr);
        dropzone.classList.add('has-error');
        errors.push(resumeErr);
      } else {
        setErr('app-resume', '');
      }

      if (errors.length) {
        errSummary.innerHTML = `<strong>Please fix the following before submitting:</strong><ul>${errors.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`;
        errSummary.hidden = false;
        errSummary.focus();
        return;
      }

      const selectedOpt = jobSelect.selectedOptions?.[0];
      const fd = new FormData();
      fd.append('jobId', selectedOpt?.getAttribute('data-job-id') || 'general');
      fd.append('jobTitle', jobVal);
      fd.append('fullName', fullNameVal);
      fd.append('phone', phoneVal);
      fd.append('email', emailVal);
      fd.append('city', form.elements.city.value.trim());
      fd.append('qualification', form.elements.qualification.value.trim());
      fd.append('experience', form.elements.experience.value.trim());
      fd.append('currentRole', form.elements.currentRole.value.trim());
      fd.append('coverLetter', form.elements.coverLetter.value.trim());
      fd.append('resume', file);

      submitBtn.disabled = true;
      submitBtn.textContent = 'Uploading & Submitting…';
      try {
        const res = await fetch('/api/careers/apply', { method: 'POST', body: fd });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Could not submit your application.');
        successBox.innerHTML = `<strong>Application Submitted!</strong><p style="margin:6px 0 0">${esc(json.message)}</p><button type="button" class="btn btn-forest btn-sm" style="margin-top:14px" id="career-done-btn">Close Window</button>`;
        successBox.hidden = false;
        fieldsWrap.hidden = true;
        document.getElementById('career-done-btn')?.addEventListener('click', () => dialog.close());
      } catch (err) {
        errSummary.innerHTML = `<strong>Submission failed</strong><p style="margin:6px 0 0">${esc(err.message)}</p>`;
        errSummary.hidden = false;
        errSummary.focus();
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Application';
      }
    });
  }

  function setupContactPage(db) {
    const infoEl = document.getElementById('contact-info');
    if (infoEl) {
      const h = db.hospital;
      const mapUrl = h.mapUrl || 'https://maps.app.goo.gl/UvmpXS2vri1JwSSGA';
      const mapEmbedUrl =
        h.mapEmbedUrl ||
        'https://maps.google.com/maps?q=29.50169502813115,75.88707481029715&z=16&output=embed';
      infoEl.innerHTML = `
        <div class="info-card">
          <h2 style="margin:0;font-size:1.45rem;color:var(--forest-800)">Hospital Information</h2>
          <div class="info-list">
            <div class="info-item">
              <a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--forest-800);text-decoration:underline;text-underline-offset:3px">
                ${esc(h.addressLine1)}<br>${esc(h.addressLine2)}<br>${esc(h.city)}, ${esc(h.country)}
              </a>
            </div>
            <div class="info-item"><a href="${phoneHref(h.phone)}" style="font-weight:700;color:var(--forest-800)">Phone: ${esc(h.phone)}</a></div>
            <div class="emergency-box">Emergency: ${esc(h.emergencyPhone)}</div>
            <div class="info-item"><a href="mailto:${esc(h.email)}">Email: ${esc(h.email)}</a></div>
            <div class="info-item"><span>Visiting Hours: ${esc(h.visitingHours)}<br>${esc(h.emergencyHours)}</span></div>
          </div>
          <div style="margin-top:16px">
            <a href="${esc(mapUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Open in Google Maps ${ICONS.arrowUpRight}</a>
          </div>
          <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border-subtle)">
            <p style="margin:0 0 10px;font-size:0.8rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink-muted)">Connect With Us</p>
            ${socialLinksHtml(h, 'light')}
          </div>
        </div>
        <div class="map-note" style="padding:14px">
          <strong style="color:var(--forest-800);display:block;margin-bottom:8px">Campus Location &amp; Directions</strong>
          <div style="border-radius:14px;overflow:hidden;border:1px solid var(--border-subtle);background:#e8f1ee">
            <iframe
              src="${esc(mapEmbedUrl)}"
              title="Veer Hospital location on Google Maps"
              width="100%"
              height="240"
              style="border:0;display:block"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              allowfullscreen
            ></iframe>
          </div>
          <p style="margin:8px 0 0;font-size:0.84rem">${esc(h.mapEmbedNote)}</p>
        </div>
      `;
    }

    const form = document.getElementById('contact-form');
    if (!form) return;
    const formInner = document.getElementById('contact-form-inner');
    const summary = document.getElementById('contact-summary');
    const successCard = document.getElementById('contact-success-card');
    const successText = document.getElementById('contact-success-text');
    const refBadge = document.getElementById('contact-ref-badge');
    const sendAnotherBtn = document.getElementById('contact-send-another');
    const submitBtn = document.getElementById('contact-submit');
    const btnLabel = submitBtn?.querySelector('.btn-label');
    const charCount = document.getElementById('contact-char-count');
    const msgInput = form.elements.message;

    // Quick topic chips fill subject smoothly
    form.querySelectorAll('[data-topic]').forEach((chip) => {
      chip.addEventListener('click', () => {
        form.querySelectorAll('[data-topic]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        if (form.elements.subject) {
          form.elements.subject.value = chip.getAttribute('data-topic') || '';
          setFieldErr('subject', '');
          form.elements.subject.focus();
        }
      });
    });

    // Live character counter
    if (msgInput && charCount) {
      msgInput.addEventListener('input', () => {
        charCount.textContent = `${msgInput.value.length} / 1000`;
      });
    }

    // Reset back to form view
    sendAnotherBtn?.addEventListener('click', () => {
      if (successCard) successCard.hidden = true;
      if (formInner) formInner.hidden = false;
      form.querySelectorAll('[data-topic]').forEach((c) => c.classList.remove('active'));
      if (charCount) charCount.textContent = '0 / 1000';
      form.elements.fullName?.focus();
    });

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
      if (summary) summary.hidden = true;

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
        form.classList.remove('is-shaking');
        void form.offsetWidth;
        form.classList.add('is-shaking');
        summary.focus();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      if (btnLabel) btnLabel.textContent = 'Sending Inquiry…';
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
        const text = await res.text();
        let json = {};
        try { json = text ? JSON.parse(text) : {}; } catch { json = {}; }
        if (!res.ok) throw new Error(json.error || 'Could not send inquiry.');

        if (successText) {
          successText.textContent =
            json.message || 'Thank you. Your inquiry has been received by our reception desk.';
        }
        if (refBadge) {
          if (json.id) {
            refBadge.textContent = `Reference ID: ${json.id}`;
            refBadge.hidden = false;
          } else {
            refBadge.hidden = true;
          }
        }
        form.reset();
        if (charCount) charCount.textContent = '0 / 1000';
        if (formInner) formInner.hidden = true;
        if (successCard) {
          successCard.hidden = false;
          successCard.classList.remove('is-entered');
          void successCard.offsetWidth;
          successCard.classList.add('is-entered');
        }
      } catch (err) {
        summary.innerHTML = `<strong>Unable to submit inquiry</strong><p style="margin:6px 0 0">${esc(err.message)}. Please try again or call our reception desk directly at 01693-233223.</p>`;
        summary.hidden = false;
        summary.focus();
      } finally {
        submitBtn.disabled = false;
        submitBtn.classList.remove('is-loading');
        if (btnLabel) btnLabel.textContent = 'Send Inquiry';
      }
    });
  }

  function setupScrollReveals() {
    const reduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Top saffron scroll progress bar (GPU scaleX only, passive listener)
    if (!reduced && !document.querySelector('.scroll-progress-bar')) {
      const bar = document.createElement('div');
      bar.className = 'scroll-progress-bar';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
      let ticking = false;
      const updateBar = () => {
        const doc = document.documentElement;
        const max = doc.scrollHeight - doc.clientHeight;
        const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar.style.transform = `scaleX(${pct})`;
        ticking = false;
      };
      window.addEventListener(
        'scroll',
        () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(updateBar);
          }
        },
        { passive: true }
      );
      updateBar();
    }

    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;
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
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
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
