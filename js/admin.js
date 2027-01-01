/* ============================================================================
   VEER HOSPITAL® — Admin Dashboard (Pure JS backed by server.js + db.json)
   ============================================================================ */
(function () {
  'use strict';

  let db = null;
  let activeTab = 'hospital';

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const loginView = document.getElementById('admin-login-view');
  const dashView = document.getElementById('admin-dashboard-view');
  const loginForm = document.getElementById('admin-login-form');
  const loginErr = document.getElementById('admin-login-error');
  const statusEl = document.getElementById('admin-status');
  const contentEl = document.getElementById('admin-content');
  const tabsEl = document.getElementById('admin-tabs');

  function showStatus(text, isError) {
    statusEl.hidden = false;
    statusEl.className = `alert ${isError ? 'alert-error' : 'alert-success'}`;
    statusEl.textContent = text;
  }

  async function api(method, payload) {
    const res = await fetch('/api/admin/content', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Request failed');
    return json;
  }

  async function loadDashboard() {
    const data = await api('GET');
    db = data;
    loginView.hidden = true;
    dashView.hidden = false;
    renderTabs();
    renderTab();
  }

  const TABS = [
    ['hospital', 'Hospital Info'],
    ['doctors', 'Doctors'],
    ['services', 'Services'],
    ['departments', 'Departments'],
    ['articles', 'Stories'],
    ['jobs', 'Careers'],
    ['testimonials', 'Testimonials'],
    ['inquiries', 'Inquiries'],
  ];

  function renderTabs() {
    tabsEl.innerHTML = TABS.map(
      ([k, label]) =>
        `<button type="button" class="filter-chip ${activeTab === k ? 'active' : ''}" data-tab="${k}">${label}</button>`
    ).join('');
    tabsEl.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-tab');
        statusEl.hidden = true;
        renderTabs();
        renderTab();
      });
    });
  }

  function renderTab() {
    if (!db) return;
    if (activeTab === 'hospital') {
      const h = db.hospital;
      contentEl.innerHTML = `
        <form id="hospital-form" class="info-card">
          <h2 style="margin:0 0 18px;color:var(--forest-800)">Hospital Information (saved to db.json)</h2>
          <div class="form-grid form-grid-2">
            <div class="field"><label>Name</label><input name="name" value="${esc(h.name)}" required></div>
            <div class="field"><label>Short Name</label><input name="shortName" value="${esc(h.shortName)}" required></div>
            <div class="field"><label>Phone</label><input name="phone" value="${esc(h.phone)}" required></div>
            <div class="field"><label>Emergency Phone</label><input name="emergencyPhone" value="${esc(h.emergencyPhone)}" required></div>
            <div class="field"><label>Email</label><input name="email" type="email" value="${esc(h.email)}" required></div>
            <div class="field"><label>Global Appointment URL</label><input name="globalAppointmentUrl" value="${esc(h.globalAppointmentUrl)}"></div>
            <div class="field"><label>Address Line 1</label><input name="addressLine1" value="${esc(h.addressLine1)}"></div>
            <div class="field"><label>Address Line 2</label><input name="addressLine2" value="${esc(h.addressLine2)}"></div>
          </div>
          <div class="field" style="margin-top:16px"><label>Emergency Hours</label><input name="emergencyHours" value="${esc(h.emergencyHours)}"></div>
          <div style="margin-top:20px"><button type="submit" class="btn btn-forest">Save to db.json</button></div>
        </form>`;
      document.getElementById('hospital-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const data = Object.fromEntries(fd.entries());
        try {
          const out = await api('PUT', { section: 'hospital', data });
          db = out.db;
          showStatus('Hospital details saved to db.json.', false);
        } catch (err) {
          showStatus(err.message, true);
        }
      });
      return;
    }

    if (activeTab === 'inquiries') {
      const list = db.inquiries || [];
      contentEl.innerHTML =
        list.length === 0
          ? '<div class="empty-state"><p style="color:var(--ink-muted)">No inquiries submitted yet.</p></div>'
          : list
              .map(
                (i) => `
              <div class="admin-item">
                <div>
                  <strong style="color:var(--forest-800)">${esc(i.subject)}</strong>
                  <p style="margin:4px 0 0;font-size:0.84rem;color:var(--ink-secondary)">${esc(i.fullName)} · ${esc(i.email)} ${i.phone ? '· ' + esc(i.phone) : ''}</p>
                  <p style="margin:6px 0 0;font-size:0.88rem">${esc(i.message)}</p>
                </div>
                <button type="button" class="btn btn-outline btn-sm" data-del="${esc(i.id)}" data-col="inquiries">Delete</button>
              </div>`
              )
              .join('');
    } else {
      const list = db[activeTab] || [];
      const titleField = (x) => x.name || x.title || x.patientLabel || x.id;
      const subField = (x) => x.specialty || x.departmentName || x.category || x.department || '';
      contentEl.innerHTML = `
        <div class="info-card" style="margin-bottom:20px">
          <p style="margin:0;font-size:0.9rem;color:var(--ink-secondary)">
            Managing <strong>${list.length}</strong> entries in <code>db.json</code> → <code>${esc(activeTab)}</code>. You can also edit <code>db.json</code> directly anytime.
          </p>
        </div>
        ${list
          .map(
            (x) => `
          <div class="admin-item">
            <div>
              <strong style="color:var(--forest-800)">${esc(titleField(x))}</strong>
              <p style="margin:3px 0 0;font-size:0.82rem;color:var(--ink-muted)">${esc(subField(x))}</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-del="${esc(x.id)}" data-col="${esc(activeTab)}">Delete</button>
          </div>`
          )
          .join('')}`;
    }

    contentEl.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Delete this entry from db.json?')) return;
        try {
          const out = await api('DELETE', {
            collection: btn.getAttribute('data-col'),
            id: btn.getAttribute('data-del'),
          });
          db = out.db;
          renderTab();
          showStatus('Deleted from db.json.', false);
        } catch (err) {
          showStatus(err.message, true);
        }
      });
    });
  }

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginErr.hidden = true;
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginForm.elements.email.value,
          password: loginForm.elements.password.value,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Sign-in failed');
      await loadDashboard();
    } catch (err) {
      loginErr.textContent = err.message;
      loginErr.hidden = false;
    }
  });

  document.getElementById('admin-logout')?.addEventListener('click', async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    dashView.hidden = true;
    loginView.hidden = false;
  });

  // Check if already authenticated
  fetch('/api/admin/auth')
    .then((r) => (r.ok ? loadDashboard() : null))
    .catch(() => null);
})();
