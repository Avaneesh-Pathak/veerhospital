/* ============================================================================
   VEER HOSPITAL® — Full CRUD Admin Portal
   Create, Edit, Delete & Manage every section of the hospital website,
   plus Career Applications with PDF resume preview & download.
   ============================================================================ */
(function () {
  'use strict';

  let store = null;
  let activeTab = 'applications';
  let searchQuery = '';
  let editorCtx = null;

  const IMAGE_PRESETS = [
    'images/veer-building.jpg',
    'images/hospital-atrium.jpg',
    'images/lab-facility.jpg',
    'images/private-suite.jpg',
    'images/robotic-suite.jpg',
    'images/doctor-arjun.jpg',
    'images/doctor-mei.jpg',
    'images/founder-placeholder.jpg',
    'images/veer-logo.jpg',
  ];

  const TABS = [
    ['applications', 'Applications'],
    ['inquiries', 'Inquiries'],
    ['doctors', 'Doctors'],
    ['services', 'Services'],
    ['departments', 'Departments'],
    ['articles', 'Stories'],
    ['jobs', 'Careers'],
    ['testimonials', 'Testimonials'],
    ['gallery', 'Gallery'],
    ['hospital', 'Hospital Info'],
    ['homepage', 'Homepage'],
  ];

  const SCHEMAS = {
    doctors: {
      singular: 'Doctor',
      fields: [
        { name: 'name', label: 'Full Name', type: 'text', required: true },
        { name: 'title', label: 'Title / Designation', type: 'text', required: true },
        { name: 'specialty', label: 'Specialty', type: 'text', required: true },
        { name: 'departmentSlug', label: 'Department Slug', type: 'text', placeholder: 'general-medicine' },
        { name: 'experienceYears', label: 'Experience (Years)', type: 'number', min: 0 },
        { name: 'languages', label: 'Languages (comma separated)', type: 'list-comma', placeholder: 'Hindi, English' },
        { name: 'photo', label: 'Photo Path / URL', type: 'image', full: true },
        { name: 'consultationInfo', label: 'OPD / Consultation Info', type: 'text', full: true },
        { name: 'appointmentUrl', label: 'External Booking URL (optional)', type: 'text', full: true },
        { name: 'qualifications', label: 'Qualifications (one per line)', type: 'list-lines', full: true },
        { name: 'biography', label: 'Biography', type: 'textarea', full: true },
        { name: 'featured', label: 'Feature on Homepage', type: 'checkbox' },
        { name: 'published', label: 'Published (Visible on site)', type: 'checkbox', default: true },
      ],
    },
    services: {
      singular: 'Service / Facility',
      fields: [
        { name: 'name', label: 'Service Name', type: 'text', required: true },
        { name: 'departmentName', label: 'Department Label', type: 'text', required: true },
        { name: 'departmentSlug', label: 'Department Slug', type: 'text', placeholder: 'pathology' },
        { name: 'appointmentUrl', label: 'External Booking URL (optional)', type: 'text' },
        { name: 'image', label: 'Image Path / URL', type: 'image', full: true },
        { name: 'summary', label: 'Short Summary', type: 'textarea', required: true, full: true },
        { name: 'description', label: 'Full Description', type: 'textarea', required: true, full: true },
        { name: 'treatments', label: 'Treatments / Key Tests (one per line)', type: 'list-lines', full: true },
        { name: 'facilities', label: 'Facilities Included (one per line)', type: 'list-lines', full: true },
        { name: 'featured', label: 'Feature on Homepage', type: 'checkbox' },
        { name: 'published', label: 'Published (Visible on site)', type: 'checkbox', default: true },
      ],
    },
    departments: {
      singular: 'Department',
      fields: [
        { name: 'name', label: 'Department Name', type: 'text', required: true },
        { name: 'slug', label: 'URL Slug', type: 'text', placeholder: 'general-medicine' },
        { name: 'order', label: 'Display Order', type: 'number', min: 1 },
        { name: 'image', label: 'Image Path / URL', type: 'image', full: true },
        { name: 'summary', label: 'Short Summary', type: 'textarea', required: true, full: true },
        { name: 'description', label: 'Full Description', type: 'textarea', full: true },
        { name: 'featured', label: 'Feature on Homepage', type: 'checkbox', default: true },
      ],
    },
    articles: {
      singular: 'Health Story',
      fields: [
        { name: 'title', label: 'Article Title', type: 'text', required: true, full: true },
        { name: 'category', label: 'Category', type: 'text', required: true },
        { name: 'authorName', label: 'Author Name', type: 'text', required: true },
        { name: 'authorRole', label: 'Author Role', type: 'text' },
        { name: 'publishedAt', label: 'Publish Date', type: 'date' },
        { name: 'readTimeMinutes', label: 'Read Time (minutes)', type: 'number', min: 1, default: 4 },
        { name: 'image', label: 'Cover Image Path / URL', type: 'image', full: true },
        { name: 'excerpt', label: 'Short Excerpt', type: 'textarea', required: true, full: true },
        { name: 'content', label: 'Full Article Content (separate paragraphs with blank line)', type: 'textarea', rows: 6, required: true, full: true },
        { name: 'published', label: 'Published (Visible on site)', type: 'checkbox', default: true },
      ],
    },
    jobs: {
      singular: 'Job Opening',
      fields: [
        { name: 'title', label: 'Job Title', type: 'text', required: true },
        { name: 'department', label: 'Department', type: 'text', required: true },
        { name: 'location', label: 'Location', type: 'text', required: true, default: 'Uklana Mandi, Hisar, Haryana' },
        { name: 'employmentType', label: 'Employment Type', type: 'select', options: ['Full-Time', 'Part-Time', 'Contract', 'Fellowship', 'Internship'], default: 'Full-Time' },
        { name: 'applyEmail', label: 'Notification Email', type: 'email', default: 'mail@veerhospital.in', full: true },
        { name: 'summary', label: 'Role Summary', type: 'textarea', required: true, full: true },
        { name: 'requirements', label: 'Requirements (one per line)', type: 'list-lines', full: true },
        { name: 'published', label: 'Published (Open for applications)', type: 'checkbox', default: true },
      ],
    },
    testimonials: {
      singular: 'Testimonial',
      fields: [
        { name: 'patientLabel', label: 'Patient / Family Label', type: 'text', required: true },
        { name: 'department', label: 'Department', type: 'text', required: true },
        { name: 'rating', label: 'Rating (1–5)', type: 'number', min: 1, max: 5, default: 5 },
        { name: 'quote', label: 'Testimonial Quote', type: 'textarea', required: true, full: true },
        { name: 'published', label: 'Published (Visible on site)', type: 'checkbox', default: true },
      ],
    },
    gallery: {
      singular: 'Gallery Photo',
      fields: [
        { name: 'title', label: 'Photo Title', type: 'text', required: true },
        { name: 'category', label: 'Category', type: 'text', required: true },
        { name: 'imageUrl', label: 'Image Path / URL', type: 'image', required: true, full: true },
        { name: 'alt', label: 'Accessible Description (Alt Text)', type: 'text', required: true, full: true },
        { name: 'published', label: 'Published (Visible on site)', type: 'checkbox', default: true },
      ],
    },
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtBytes(bytes) {
    if (!bytes) return '';
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function fmtDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(iso);
    }
  }

  const loginView = document.getElementById('admin-login-view');
  const dashView = document.getElementById('admin-dashboard-view');
  const loginForm = document.getElementById('admin-login-form');
  const loginErr = document.getElementById('admin-login-error');
  const statusEl = document.getElementById('admin-status');
  const contentEl = document.getElementById('admin-content');
  const tabsEl = document.getElementById('admin-tabs');
  const kpiEl = document.getElementById('admin-kpi-grid');

  const editorDialog = document.getElementById('admin-editor-dialog');
  const editorForm = document.getElementById('admin-editor-form');
  const editorFields = document.getElementById('admin-editor-fields');
  const editorTitle = document.getElementById('admin-editor-title');
  const editorEyebrow = document.getElementById('admin-editor-eyebrow');
  const editorErr = document.getElementById('admin-editor-error');
  const editorSaveBtn = document.getElementById('admin-editor-save');

  // Light dismiss fallback for browsers without <dialog closedby>
  if (editorDialog && !('closedBy' in HTMLDialogElement.prototype)) {
    editorDialog.addEventListener('click', (e) => {
      const r = editorDialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        editorDialog.close();
      }
    });
  }

  function showStatus(text, isError = false) {
    statusEl.hidden = false;
    statusEl.className = `alert ${isError ? 'alert-error' : 'alert-success'}`;
    statusEl.textContent = text;
    clearTimeout(showStatus._t);
    if (!isError) {
      showStatus._t = setTimeout(() => {
        statusEl.hidden = true;
      }, 4500);
    }
  }

  async function readJsonSafe(res) {
    const text = await res.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(
        res.status === 404
          ? 'Backend API endpoint is unavailable on this deployment.'
          : 'Server returned an unexpected response.'
      );
    }
  }

  async function api(method, payload) {
    const res = await fetch('/api/admin/content', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(payload),
    });
    const json = await readJsonSafe(res);
    if (!res.ok) throw new Error(json.error || 'Request failed');
    return json;
  }

  async function loadDashboard() {
    const data = await api('GET');
    store = data;
    loginView.hidden = true;
    dashView.hidden = false;
    renderKPIs();
    renderTabs();
    renderTab();
  }

  function renderKPIs() {
    if (!store || !kpiEl) return;
    const newApps = (store.applications || []).filter((a) => (a.status || 'new') === 'new').length;
    const newInq = (store.inquiries || []).filter((i) => (i.status || 'new') === 'new').length;
    const cards = [
      { label: 'Applications', value: (store.applications || []).length, badge: newApps ? `${newApps} new` : '', tab: 'applications' },
      { label: 'Inquiries', value: (store.inquiries || []).length, badge: newInq ? `${newInq} new` : '', tab: 'inquiries' },
      { label: 'Doctors', value: (store.doctors || []).length, badge: '', tab: 'doctors' },
      { label: 'Services', value: (store.services || []).length, badge: '', tab: 'services' },
      { label: 'Departments', value: (store.departments || []).length, badge: '', tab: 'departments' },
      { label: 'Open Roles', value: (store.jobs || []).filter((j) => j.published).length, badge: '', tab: 'jobs' },
    ];
    kpiEl.innerHTML = cards
      .map(
        (c) => `
        <button type="button" class="admin-kpi-card" data-jump-tab="${c.tab}">
          <span class="admin-kpi-label">${esc(c.label)}</span>
          <span class="admin-kpi-row">
            <strong>${c.value}</strong>
            ${c.badge ? `<span class="admin-kpi-badge">${esc(c.badge)}</span>` : ''}
          </span>
        </button>`
      )
      .join('');
    kpiEl.querySelectorAll('[data-jump-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.getAttribute('data-jump-tab');
        searchQuery = '';
        renderTabs();
        renderTab();
      });
    });
  }

  function renderTabs() {
    tabsEl.innerHTML = TABS.map(([k, label]) => {
      const count = Array.isArray(store?.[k]) ? store[k].length : null;
      return `<button type="button" role="tab" aria-selected="${activeTab === k}" class="filter-chip ${
        activeTab === k ? 'active' : ''
      }" data-tab="${k}">${esc(label)}${count !== null ? ` <span class="tab-count">${count}</span>` : ''}</button>`;
    }).join('');
    tabsEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        searchQuery = '';
        statusEl.hidden = true;
        renderTabs();
        renderTab();
      });
    });
  }

  function openEditor(collection, item = null) {
    const schema = SCHEMAS[collection];
    if (!schema) return;
    editorCtx = { collection, id: item?.id || null };
    editorErr.hidden = true;
    editorEyebrow.textContent = item ? `Edit ${schema.singular}` : `Create ${schema.singular}`;
    editorTitle.textContent = item ? item.name || item.title || item.patientLabel || schema.singular : `New ${schema.singular}`;
    editorSaveBtn.textContent = item ? 'Save Changes' : `Create ${schema.singular}`;

    const presetOptions = IMAGE_PRESETS.map((p) => `<option value="${p}"></option>`).join('');

    editorFields.innerHTML =
      `<datalist id="admin-image-presets">${presetOptions}</datalist>` +
      schema.fields
        .map((f) => {
          const val = item ? item[f.name] : f.default !== undefined ? f.default : '';
          const fullStyle = f.full ? 'style="grid-column:1 / -1"' : '';
          const reqAttr = f.required ? 'required' : '';

          if (f.type === 'checkbox') {
            const checked = item ? Boolean(item[f.name]) : Boolean(f.default);
            return `
              <div class="field-check" ${fullStyle}>
                <input type="checkbox" id="ed-${f.name}" name="${f.name}" ${checked ? 'checked' : ''} />
                <label for="ed-${f.name}">${esc(f.label)}</label>
              </div>`;
          }
          if (f.type === 'textarea') {
            return `
              <div class="field" ${fullStyle}>
                <label for="ed-${f.name}">${esc(f.label)}${f.required ? ' *' : ''}</label>
                <textarea id="ed-${f.name}" name="${f.name}" rows="${f.rows || 3}" ${reqAttr} placeholder="${esc(f.placeholder || '')}">${esc(val)}</textarea>
              </div>`;
          }
          if (f.type === 'list-lines') {
            const txt = Array.isArray(val) ? val.join('\n') : String(val || '');
            return `
              <div class="field" ${fullStyle}>
                <label for="ed-${f.name}">${esc(f.label)}</label>
                <textarea id="ed-${f.name}" name="${f.name}" rows="3" placeholder="One item per line">${esc(txt)}</textarea>
              </div>`;
          }
          if (f.type === 'list-comma') {
            const txt = Array.isArray(val) ? val.join(', ') : String(val || '');
            return `
              <div class="field" ${fullStyle}>
                <label for="ed-${f.name}">${esc(f.label)}</label>
                <input id="ed-${f.name}" name="${f.name}" type="text" value="${esc(txt)}" placeholder="${esc(f.placeholder || '')}" />
              </div>`;
          }
          if (f.type === 'select') {
            return `
              <div class="field" ${fullStyle}>
                <label for="ed-${f.name}">${esc(f.label)}${f.required ? ' *' : ''}</label>
                <select id="ed-${f.name}" name="${f.name}" ${reqAttr}>
                  ${(f.options || [])
                    .map((o) => `<option value="${esc(o)}"${String(val) === o ? ' selected' : ''}>${esc(o)}</option>`)
                    .join('')}
                </select>
              </div>`;
          }
          if (f.type === 'image') {
            return `
              <div class="field" ${fullStyle}>
                <label for="ed-${f.name}">${esc(f.label)}${f.required ? ' *' : ''}</label>
                <div class="admin-image-control">
                  <img id="ed-preview-${f.name}" src="${esc(val || 'images/veer-logo.jpg')}" alt="" class="admin-img-preview" ${val ? '' : 'style="opacity:0.4"'} />
                  <div class="admin-image-inputs">
                    <input id="ed-${f.name}" name="${f.name}" type="text" list="admin-image-presets" value="${esc(val)}" ${reqAttr} placeholder="images/doctor-arjun.jpg or upload below" />
                    <div class="admin-upload-row">
                      <label class="btn btn-outline btn-sm admin-upload-btn" for="ed-file-${f.name}">
                        Upload Image (PNG / JPG / WebP)
                      </label>
                      <input id="ed-file-${f.name}" data-img-upload="${f.name}" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" class="sr-only" />
                      <span id="ed-upload-msg-${f.name}" class="admin-upload-msg" aria-live="polite">Max 5 MB · PNG, JPG, JPEG, WebP only</span>
                    </div>
                  </div>
                </div>
              </div>`;
          }
          return `
            <div class="field" ${fullStyle}>
              <label for="ed-${f.name}">${esc(f.label)}${f.required ? ' *' : ''}</label>
              <input id="ed-${f.name}" name="${f.name}" type="${f.type || 'text'}" value="${esc(val)}" ${reqAttr} ${f.min !== undefined ? `min="${f.min}"` : ''} ${f.max !== undefined ? `max="${f.max}"` : ''} placeholder="${esc(f.placeholder || '')}" />
            </div>`;
        })
        .join('');

    editorDialog.showModal();

    // Wire direct image upload & live preview for every image field
    editorFields.querySelectorAll('[data-img-upload]').forEach((fileInput) => {
      const targetName = fileInput.getAttribute('data-img-upload');
      const urlInput = document.getElementById(`ed-${targetName}`);
      const preview = document.getElementById(`ed-preview-${targetName}`);
      const msgEl = document.getElementById(`ed-upload-msg-${targetName}`);

      urlInput?.addEventListener('input', () => {
        if (preview && urlInput.value.trim()) {
          preview.src = urlInput.value.trim();
          preview.style.opacity = '1';
        }
      });

      fileInput.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const okExt = /\.(png|jpe?g|webp)$/i.test(file.name);
        const okMime = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type);
        if (!okExt || (file.type && !okMime)) {
          msgEl.textContent = 'Invalid file! Only PNG, JPG, JPEG, or WebP images are allowed.';
          msgEl.className = 'admin-upload-msg is-error';
          fileInput.value = '';
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          msgEl.textContent = `File too large (${(file.size / (1024 * 1024)).toFixed(2)} MB). Maximum is 5 MB.`;
          msgEl.className = 'admin-upload-msg is-error';
          fileInput.value = '';
          return;
        }

        msgEl.textContent = 'Uploading image…';
        msgEl.className = 'admin-upload-msg';
        const fd = new FormData();
        fd.append('image', file);
        try {
          const res = await fetch('/api/admin/upload-image', { method: 'POST', body: fd });
          const json = await readJsonSafe(res);
          if (!res.ok) throw new Error(json.error || 'Image upload failed.');
          if (urlInput) urlInput.value = json.url;
          if (preview) {
            preview.src = json.url;
            preview.style.opacity = '1';
          }
          msgEl.textContent = `Uploaded ${file.name} (${fmtBytes(file.size)}) — click Save to apply.`;
          msgEl.className = 'admin-upload-msg is-success';
        } catch (err) {
          msgEl.textContent = err.message;
          msgEl.className = 'admin-upload-msg is-error';
        } finally {
          fileInput.value = '';
        }
      });
    });
  }

  editorForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!editorCtx) return;
    const { collection, id } = editorCtx;
    const schema = SCHEMAS[collection];
    const item = id ? { id } : {};

    for (const f of schema.fields) {
      const el = editorForm.elements[f.name];
      if (!el) continue;
      if (f.type === 'checkbox') item[f.name] = el.checked;
      else if (f.type === 'number') item[f.name] = el.value === '' ? 0 : Number(el.value);
      else if (f.type === 'list-lines') {
        item[f.name] = el.value
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
      } else if (f.type === 'list-comma') {
        item[f.name] = el.value
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      } else {
        item[f.name] = el.value.trim();
      }
    }

    editorSaveBtn.disabled = true;
    editorSaveBtn.textContent = 'Saving…';
    editorErr.hidden = true;
    try {
      const out = await api('POST', { collection, item });
      store = out.db;
      editorDialog.close();
      renderKPIs();
      renderTabs();
      renderTab();
      showStatus(`${schema.singular} ${id ? 'updated' : 'created'} successfully.`);
    } catch (err) {
      editorErr.textContent = err.message;
      editorErr.hidden = false;
    } finally {
      editorSaveBtn.disabled = false;
      editorSaveBtn.textContent = id ? 'Save Changes' : `Create ${schema.singular}`;
    }
  });

  document.getElementById('admin-editor-close')?.addEventListener('click', () => editorDialog.close());
  document.getElementById('admin-editor-cancel')?.addEventListener('click', () => editorDialog.close());

  function renderHospitalTab() {
    const h = store.hospital || {};
    contentEl.innerHTML = `
      <form id="hospital-form" class="info-card">
        <div class="admin-panel-head">
          <div>
            <h2 style="margin:0;color:var(--forest-800)">Hospital Information</h2>
            <p style="margin:4px 0 0;font-size:0.86rem;color:var(--ink-muted)">Updates appear immediately across the header, footer, and contact page.</p>
          </div>
          <button type="submit" class="btn btn-forest">Save Hospital Info</button>
        </div>
        <div class="form-grid form-grid-2" style="margin-top:20px">
          <div class="field"><label for="h-name">Hospital Name</label><input id="h-name" name="name" value="${esc(h.name)}" required></div>
          <div class="field"><label for="h-shortName">Short Name</label><input id="h-shortName" name="shortName" value="${esc(h.shortName)}" required></div>
          <div class="field"><label for="h-tagline">Tagline</label><input id="h-tagline" name="tagline" value="${esc(h.tagline)}"></div>
          <div class="field"><label for="h-establishedYear">Established Year</label><input id="h-establishedYear" name="establishedYear" type="number" value="${esc(h.establishedYear)}"></div>
          <div class="field"><label for="h-phone">Primary Phone</label><input id="h-phone" name="phone" value="${esc(h.phone)}" required></div>
          <div class="field"><label for="h-emergencyPhone">Emergency Phone</label><input id="h-emergencyPhone" name="emergencyPhone" value="${esc(h.emergencyPhone)}" required></div>
          <div class="field"><label for="h-email">Official Email</label><input id="h-email" name="email" type="email" value="${esc(h.email)}" required></div>
          <div class="field"><label for="h-website">Website URL</label><input id="h-website" name="website" value="${esc(h.website)}"></div>
          <div class="field"><label for="h-addressLine1">Address Line 1</label><input id="h-addressLine1" name="addressLine1" value="${esc(h.addressLine1)}"></div>
          <div class="field"><label for="h-addressLine2">Address Line 2</label><input id="h-addressLine2" name="addressLine2" value="${esc(h.addressLine2)}"></div>
          <div class="field"><label for="h-city">City / State</label><input id="h-city" name="city" value="${esc(h.city)}"></div>
          <div class="field"><label for="h-country">Country</label><input id="h-country" name="country" value="${esc(h.country)}"></div>
          <div class="field"><label for="h-visitingHours">Visiting / OPD Hours</label><input id="h-visitingHours" name="visitingHours" value="${esc(h.visitingHours)}"></div>
          <div class="field"><label for="h-emergencyHours">Emergency Hours</label><input id="h-emergencyHours" name="emergencyHours" value="${esc(h.emergencyHours)}"></div>
          <div class="field"><label for="h-instagram">Instagram Handle</label><input id="h-instagram" name="instagram" value="${esc(h.instagram)}"></div>
          <div class="field"><label for="h-facebook">Facebook Handle</label><input id="h-facebook" name="facebook" value="${esc(h.facebook || '')}"></div>
          <div class="field"><label for="h-twitter">X / Twitter Handle</label><input id="h-twitter" name="twitter" value="${esc(h.twitter)}"></div>
          <div class="field"><label for="h-instagramUrl">Instagram URL</label><input id="h-instagramUrl" name="instagramUrl" value="${esc(h.instagramUrl || '')}" placeholder="https://www.instagram.com/..."></div>
          <div class="field"><label for="h-facebookUrl">Facebook URL</label><input id="h-facebookUrl" name="facebookUrl" value="${esc(h.facebookUrl || '')}" placeholder="https://www.facebook.com/..."></div>
          <div class="field"><label for="h-twitterUrl">X / Twitter URL</label><input id="h-twitterUrl" name="twitterUrl" value="${esc(h.twitterUrl || '')}" placeholder="https://x.com/..."></div>
          <div class="field" style="grid-column:1 / -1"><label for="h-sanskritMotto">Sanskrit Motto</label><input id="h-sanskritMotto" name="sanskritMotto" value="${esc(h.sanskritMotto)}"></div>
          <div class="field" style="grid-column:1 / -1"><label for="h-globalAppointmentUrl">Global Appointment Booking URL (optional)</label><input id="h-globalAppointmentUrl" name="globalAppointmentUrl" value="${esc(h.globalAppointmentUrl)}" placeholder="https://..."></div>
          <div class="field" style="grid-column:1 / -1"><label for="h-mapUrl">Google Maps Link URL</label><input id="h-mapUrl" name="mapUrl" value="${esc(h.mapUrl || '')}" placeholder="https://maps.app.goo.gl/..."></div>
          <div class="field" style="grid-column:1 / -1"><label for="h-description">Short Description</label><textarea id="h-description" name="description" rows="2">${esc(h.description)}</textarea></div>
          <div class="field" style="grid-column:1 / -1"><label for="h-mapEmbedNote">Campus Directions Note</label><textarea id="h-mapEmbedNote" name="mapEmbedNote" rows="2">${esc(h.mapEmbedNote)}</textarea></div>
        </div>
      </form>`;
    document.getElementById('hospital-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const data = Object.fromEntries(fd.entries());
      if (data.establishedYear) data.establishedYear = Number(data.establishedYear);
      try {
        const out = await api('PUT', { section: 'hospital', data });
        store = out.db;
        showStatus('Hospital information updated successfully.');
      } catch (err) {
        showStatus(err.message, true);
      }
    });
  }

  function renderHomepageTab() {
    const hp = store.homepage || {};
    contentEl.innerHTML = `
      <form id="homepage-form" class="info-card">
        <div class="admin-panel-head">
          <div>
            <h2 style="margin:0;color:var(--forest-800)">Homepage Content</h2>
            <p style="margin:4px 0 0;font-size:0.86rem;color:var(--ink-muted)">Customize hero messaging, mission text, and section headings.</p>
          </div>
          <button type="submit" class="btn btn-forest">Save Homepage</button>
        </div>
        <div class="form-grid form-grid-2" style="margin-top:20px">
          <div class="field" style="grid-column:1 / -1"><label for="hp-eyebrow">Hero Eyebrow</label><input id="hp-eyebrow" name="heroEyebrow" value="${esc(hp.heroEyebrow)}"></div>
          <div class="field"><label for="hp-title">Hero Title</label><input id="hp-title" name="heroTitle" value="${esc(hp.heroTitle)}"></div>
          <div class="field"><label for="hp-accent">Hero Accent Phrase</label><input id="hp-accent" name="heroTitleAccent" value="${esc(hp.heroTitleAccent)}"></div>
          <div class="field" style="grid-column:1 / -1"><label for="hp-sub">Hero Subtitle</label><textarea id="hp-sub" name="heroSubtitle" rows="2">${esc(hp.heroSubtitle)}</textarea></div>
          <div class="field"><label for="hp-cta1">Primary Button Label</label><input id="hp-cta1" name="heroPrimaryCta" value="${esc(hp.heroPrimaryCta)}"></div>
          <div class="field"><label for="hp-cta2">Secondary Link Label</label><input id="hp-cta2" name="heroSecondaryCta" value="${esc(hp.heroSecondaryCta)}"></div>
          <div class="field" style="grid-column:1 / -1"><label for="hp-introH">About Section Heading</label><input id="hp-introH" name="introHeading" value="${esc(hp.introHeading)}"></div>
          <div class="field" style="grid-column:1 / -1"><label for="hp-introB">About Section Body</label><textarea id="hp-introB" name="introBody" rows="3">${esc(hp.introBody)}</textarea></div>
          <div class="field" style="grid-column:1 / -1"><label for="hp-mission">Mission Statement</label><textarea id="hp-mission" name="missionText" rows="3">${esc(hp.missionText)}</textarea></div>
          <div class="field"><label for="hp-whyT">Why Choose Heading</label><input id="hp-whyT" name="whyChooseTitle" value="${esc(hp.whyChooseTitle)}"></div>
          <div class="field"><label for="hp-whyS">Why Choose Subtitle</label><input id="hp-whyS" name="whyChooseSubtitle" value="${esc(hp.whyChooseSubtitle)}"></div>
          <div class="field"><label for="hp-carH">Careers Heading</label><input id="hp-carH" name="careersHeading" value="${esc(hp.careersHeading)}"></div>
          <div class="field"><label for="hp-carB">Careers Body</label><input id="hp-carB" name="careersBody" value="${esc(hp.careersBody)}"></div>
        </div>
      </form>`;
    document.getElementById('homepage-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target).entries());
      try {
        const out = await api('PUT', { section: 'homepage', data });
        store = out.db;
        showStatus('Homepage content saved successfully.');
      } catch (err) {
        showStatus(err.message, true);
      }
    });
  }

  function renderApplicationsTab() {
    const all = store.applications || [];
    const q = searchQuery.trim().toLowerCase();
    const list = all.filter(
      (a) =>
        !q ||
        (a.fullName || '').toLowerCase().includes(q) ||
        (a.jobTitle || '').toLowerCase().includes(q) ||
        (a.email || '').toLowerCase().includes(q) ||
        (a.phone || '').toLowerCase().includes(q)
    );

    contentEl.innerHTML = `
      <div class="admin-toolbar">
        <input type="search" id="admin-search" class="admin-search-input" placeholder="Search applicants by name, role, phone, or email…" value="${esc(searchQuery)}" />
        <span class="chip-tag">${list.length} of ${all.length} Applications</span>
      </div>
      ${
        list.length === 0
          ? `<div class="empty-state"><p style="color:var(--ink-muted)">No career applications received yet. Applications submitted on the Careers page with PDF resumes will appear here.</p></div>`
          : list
              .map(
                (a) => `
              <article class="admin-item admin-item-rich">
                <div class="admin-item-main">
                  <div class="admin-item-title-row">
                    <strong style="color:var(--forest-800);font-size:1.05rem">${esc(a.fullName)}</strong>
                    <span class="chip-tag">${esc(a.jobTitle)}</span>
                    <span class="status-pill status-${esc(a.status || 'new')}">${esc(a.status || 'new')}</span>
                  </div>
                  <p class="admin-item-meta">
                    <a href="mailto:${esc(a.email)}">${esc(a.email)}</a> ·
                    <a href="tel:${esc(a.phone)}">${esc(a.phone)}</a>
                    ${a.city ? ` · ${esc(a.city)}` : ''}
                    ${a.qualification ? ` · ${esc(a.qualification)}` : ''}
                    ${a.experience ? ` · ${esc(a.experience)}` : ''}
                  </p>
                  ${a.currentRole ? `<p class="admin-item-sub">Current/Previous Role: ${esc(a.currentRole)}</p>` : ''}
                  ${a.coverLetter ? `<p class="admin-item-note">${esc(a.coverLetter)}</p>` : ''}
                  <p class="admin-item-foot">
                    Received: ${esc(fmtDate(a.createdAt))}
                    ${a.resumeOriginalName ? ` · Resume: <strong>${esc(a.resumeOriginalName)}</strong> (${esc(fmtBytes(a.resumeSizeBytes))})` : ''}
                  </p>
                </div>
                <div class="admin-item-actions">
                  ${
                    a.resumeFile
                      ? `<a href="/api/admin/resumes/${encodeURIComponent(a.resumeFile)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">View PDF</a>
                         <a href="/api/admin/resumes/${encodeURIComponent(a.resumeFile)}?download=1" class="btn btn-forest btn-sm">Download CV</a>`
                      : ''
                  }
                  <select class="admin-status-select" data-app-status="${esc(a.id)}" aria-label="Application status for ${esc(a.fullName)}">
                    ${['new', 'shortlisted', 'interviewed', 'hired', 'rejected']
                      .map((s) => `<option value="${s}"${(a.status || 'new') === s ? ' selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`)
                      .join('')}
                  </select>
                  <button type="button" class="btn btn-danger-outline btn-sm" data-del="${esc(a.id)}" data-col="applications">Delete</button>
                </div>
              </article>`
              )
              .join('')
      }`;

    bindSearch();
    contentEl.querySelectorAll('[data-app-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          const out = await api('PATCH', {
            collection: 'applications',
            id: sel.getAttribute('data-app-status'),
            status: sel.value,
          });
          store = out.db;
          renderKPIs();
          renderTab();
          showStatus('Application status updated.');
        } catch (err) {
          showStatus(err.message, true);
        }
      });
    });
    bindDeletes();
  }

  function renderInquiriesTab() {
    const all = store.inquiries || [];
    const q = searchQuery.trim().toLowerCase();
    const list = all.filter(
      (i) =>
        !q ||
        (i.fullName || '').toLowerCase().includes(q) ||
        (i.subject || '').toLowerCase().includes(q) ||
        (i.email || '').toLowerCase().includes(q) ||
        (i.message || '').toLowerCase().includes(q)
    );

    contentEl.innerHTML = `
      <div class="admin-toolbar">
        <input type="search" id="admin-search" class="admin-search-input" placeholder="Search inquiries…" value="${esc(searchQuery)}" />
        <span class="chip-tag">${list.length} of ${all.length} Inquiries</span>
      </div>
      ${
        list.length === 0
          ? '<div class="empty-state"><p style="color:var(--ink-muted)">No contact inquiries received yet.</p></div>'
          : list
              .map(
                (i) => `
              <article class="admin-item admin-item-rich">
                <div class="admin-item-main">
                  <div class="admin-item-title-row">
                    <strong style="color:var(--forest-800)">${esc(i.subject)}</strong>
                    <span class="status-pill status-${esc(i.status || 'new')}">${esc(i.status || 'new')}</span>
                  </div>
                  <p class="admin-item-meta">${esc(i.fullName)} · <a href="mailto:${esc(i.email)}">${esc(i.email)}</a>${i.phone ? ` · <a href="tel:${esc(i.phone)}">${esc(i.phone)}</a>` : ''}</p>
                  <p class="admin-item-note">${esc(i.message)}</p>
                  <p class="admin-item-foot">Received: ${esc(fmtDate(i.createdAt))}</p>
                </div>
                <div class="admin-item-actions">
                  <select class="admin-status-select" data-inq-status="${esc(i.id)}" aria-label="Status for inquiry">
                    ${['new', 'reviewed', 'resolved']
                      .map((s) => `<option value="${s}"${(i.status || 'new') === s ? ' selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`)
                      .join('')}
                  </select>
                  <button type="button" class="btn btn-danger-outline btn-sm" data-del="${esc(i.id)}" data-col="inquiries">Delete</button>
                </div>
              </article>`
              )
              .join('')
      }`;

    bindSearch();
    contentEl.querySelectorAll('[data-inq-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          const out = await api('PATCH', {
            collection: 'inquiries',
            id: sel.getAttribute('data-inq-status'),
            status: sel.value,
          });
          store = out.db;
          renderKPIs();
          renderTab();
          showStatus('Inquiry status updated.');
        } catch (err) {
          showStatus(err.message, true);
        }
      });
    });
    bindDeletes();
  }

  function renderCollectionTab(col) {
    const schema = SCHEMAS[col];
    const all = store[col] || [];
    const q = searchQuery.trim().toLowerCase();
    const titleOf = (x) => x.name || x.title || x.patientLabel || x.id;
    const subOf = (x) => x.specialty || x.departmentName || x.category || x.department || x.location || '';
    const thumbOf = (x) => x.photo || x.image || x.imageUrl || '';

    const list = all.filter(
      (x) => !q || titleOf(x).toLowerCase().includes(q) || subOf(x).toLowerCase().includes(q)
    );

    contentEl.innerHTML = `
      <div class="admin-toolbar">
        <input type="search" id="admin-search" class="admin-search-input" placeholder="Search ${esc(schema.singular.toLowerCase())}s…" value="${esc(searchQuery)}" />
        <div style="display:flex;gap:10px;align-items:center">
          <span class="chip-tag">${list.length} Items</span>
          <button type="button" class="btn btn-forest btn-sm" id="admin-create-btn">+ Add ${esc(schema.singular)}</button>
        </div>
      </div>
      ${
        list.length === 0
          ? `<div class="empty-state"><p style="color:var(--ink-muted)">No entries found.</p></div>`
          : list
              .map((x) => {
                const thumb = thumbOf(x);
                const statusBadge =
                  'published' in x
                    ? `<span class="status-pill ${x.published ? 'status-published' : 'status-draft'}">${x.published ? 'Published' : 'Hidden'}</span>`
                    : '';
                return `
                  <article class="admin-item">
                    <div class="admin-item-left">
                      ${thumb ? `<img src="${esc(thumb)}" alt="" class="admin-thumb" />` : ''}
                      <div>
                        <div class="admin-item-title-row">
                          <strong style="color:var(--forest-800)">${esc(titleOf(x))}</strong>
                          ${statusBadge}
                          ${x.featured ? '<span class="status-pill status-featured">Featured</span>' : ''}
                        </div>
                        <p style="margin:3px 0 0;font-size:0.84rem;color:var(--ink-muted)">${esc(subOf(x))}</p>
                      </div>
                    </div>
                    <div class="admin-item-actions">
                      <button type="button" class="btn btn-outline btn-sm" data-edit="${esc(x.id)}">Edit</button>
                      <button type="button" class="btn btn-danger-outline btn-sm" data-del="${esc(x.id)}" data-col="${esc(col)}">Delete</button>
                    </div>
                  </article>`;
              })
              .join('')
      }`;

    bindSearch();
    document.getElementById('admin-create-btn')?.addEventListener('click', () => openEditor(col, null));
    contentEl.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-edit');
        const found = (store[col] || []).find((item) => item.id === id);
        if (found) openEditor(col, found);
      });
    });
    bindDeletes();
  }

  function bindSearch() {
    const s = document.getElementById('admin-search');
    if (!s) return;
    s.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderTab();
      const next = document.getElementById('admin-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });
  }

  function bindDeletes() {
    contentEl.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Are you sure you want to permanently delete this entry?')) return;
        try {
          const out = await api('DELETE', {
            collection: btn.getAttribute('data-col'),
            id: btn.getAttribute('data-del'),
          });
          store = out.db;
          renderKPIs();
          renderTabs();
          renderTab();
          showStatus('Entry deleted successfully.');
        } catch (err) {
          showStatus(err.message, true);
        }
      });
    });
  }

  function renderTab() {
    if (!store) return;
    if (activeTab === 'hospital') renderHospitalTab();
    else if (activeTab === 'homepage') renderHomepageTab();
    else if (activeTab === 'applications') renderApplicationsTab();
    else if (activeTab === 'inquiries') renderInquiriesTab();
    else renderCollectionTab(activeTab);
  }

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginErr.hidden = true;
    const btn = document.getElementById('admin-login-btn');
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginForm.elements.email.value.trim(),
          password: loginForm.elements.password.value,
        }),
      });
      const json = await readJsonSafe(res);
      if (!res.ok) throw new Error(json.error || 'Sign-in failed');
      await loadDashboard();
    } catch (err) {
      loginErr.textContent = err.message;
      loginErr.hidden = false;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign In to Portal';
    }
  });

  document.getElementById('admin-logout')?.addEventListener('click', async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    store = null;
    dashView.hidden = true;
    loginView.hidden = false;
  });

  fetch('/api/admin/auth')
    .then((r) => (r.ok ? loadDashboard() : null))
    .catch(() => null);
})();
