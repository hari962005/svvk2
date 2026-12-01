/**
 * SVVK Admin Panel - Edit Fields, Leadership, Student Strength, Faculty, Calendar/Fees, Enquiries & Photos
 */

const CMS_STORAGE_KEY = 'svvk_cms_content_v1';
const ENQUIRIES_STORAGE_KEY = 'svvk_enquiries_v1';
const TOKEN_KEY = 'svvk_admin_token';

let cmsData = null;
let enquiriesData = [];
let enquiriesFilter = 'all';
let enquiriesQuery = '';
let facultySearchQuery = '';
let adminToken = sessionStorage.getItem(TOKEN_KEY) || '';
let serverMode = false;

document.addEventListener('DOMContentLoaded', async () => {
  await detectServerAndLoad();
  wireAuthUI();
  wireTabs();
  wireLeadershipControls();
  wireFacultyControls();
  wireDocumentUploadForms();
  wirePhotoUploadForms();
  wireNoticeControls();
  wireEnquiriesControls();
  wirePasscodeForm();

  if (adminToken) {
    unlockPanel();
  }
});

async function detectServerAndLoad() {
  const modeEl = document.getElementById('serverModeBadge');
  try {
    const h = await fetch('/api/health', { cache: 'no-store' });
    serverMode = h.ok;
  } catch {
    serverMode = false;
  }

  if (modeEl) {
    modeEl.textContent = serverMode
      ? 'Connected to Local Server (Changes, Enquiries & Files save to disk)'
      : 'Static Browser Mode (Changes save to browser localStorage)';
  }

  try {
    const res = await fetch('/api/content', { cache: 'no-store' });
    if (res.ok) {
      cmsData = await res.json();
      localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(cmsData));
      return;
    }
  } catch {
    // Fallback below
  }

  const cached = localStorage.getItem(CMS_STORAGE_KEY);
  if (cached) {
    cmsData = JSON.parse(cached);
    return;
  }

  try {
    const staticRes = await fetch('assets/data/site-content.json', { cache: 'no-store' });
    if (staticRes.ok) {
      cmsData = await staticRes.json();
    }
  } catch {
    // Ignore
  }
}

function wireAuthUI() {
  const form = document.getElementById('adminLoginForm');
  const errEl = document.getElementById('loginError');
  const logoutBtn = document.getElementById('logoutBtn');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      const passcode = document.getElementById('adminPasscode').value.trim();

      if (serverMode) {
        try {
          const res = await fetch('/api/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ passcode })
          });
          const data = await res.json();
          if (!res.ok || !data.ok) {
            errEl.textContent = data.error || 'Incorrect passcode.';
            errEl.classList.remove('hidden');
            return;
          }
          adminToken = data.token;
          sessionStorage.setItem(TOKEN_KEY, adminToken);
          unlockPanel();
        } catch {
          errEl.textContent = 'Unable to reach admin server.';
          errEl.classList.remove('hidden');
        }
      } else {
        if (passcode === 'svvk2026') {
          adminToken = 'local-browser-session';
          sessionStorage.setItem(TOKEN_KEY, adminToken);
          unlockPanel();
        } else {
          errEl.textContent = 'Incorrect passcode (default: svvk2026).';
          errEl.classList.remove('hidden');
        }
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      sessionStorage.removeItem(TOKEN_KEY);
      adminToken = '';
      document.getElementById('adminWorkspace').classList.add('hidden');
      document.getElementById('adminLoginGate').classList.remove('hidden');
    });
  }
}

async function unlockPanel() {
  document.getElementById('adminLoginGate').classList.add('hidden');
  document.getElementById('adminWorkspace').classList.remove('hidden');
  populateEditors();
  await loadEnquiries();
}

function wireTabs() {
  const btns = document.querySelectorAll('.admin-tab-btn');
  const panels = document.querySelectorAll('.admin-tab-panel');
  btns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      btns.forEach(b => {
        b.classList.remove('bg-brand-maroon', 'text-white');
        b.classList.add('bg-white', 'text-stone-700', 'hover:bg-amber-50');
      });
      btn.classList.add('bg-brand-maroon', 'text-white');
      btn.classList.remove('bg-white', 'text-stone-700', 'hover:bg-amber-50');
      panels.forEach(p => {
        p.classList.toggle('hidden', p.id !== target);
      });
    });
  });

  if (window.location.hash) {
    const id = window.location.hash.slice(1);
    const matchingBtn = document.querySelector(`.admin-tab-btn[data-tab="${id}"]`);
    if (matchingBtn) matchingBtn.click();
  }
}

function populateEditors() {
  if (!cmsData) return;

  document.querySelectorAll('[data-bind]').forEach(input => {
    const path = input.getAttribute('data-bind').split('.');
    let val = cmsData;
    for (const k of path) val = val ? val[k] : '';
    input.value = val || '';
  });

  renderLeadershipEditor();
  renderStudentsEditor();
  renderFacultyEditor();
  updateDocumentPreviews();
  renderBackgroundSlidesEditor();
  renderGalleryEditor();
  renderNoticesEditor();
}

function readScalarEditorsIntoData() {
  document.querySelectorAll('[data-bind]').forEach(input => {
    const path = input.getAttribute('data-bind').split('.');
    let obj = cmsData;
    for (let i = 0; i < path.length - 1; i++) {
      if (!obj[path[i]]) obj[path[i]] = {};
      obj = obj[path[i]];
    }
    obj[path[path.length - 1]] = input.value.trim();
  });
}

function moveArrayItem(arr, fromIdx, toIdx) {
  if (!Array.isArray(arr) || toIdx < 0 || toIdx >= arr.length) return;
  const [item] = arr.splice(fromIdx, 1);
  arr.splice(toIdx, 0, item);
}

// ================= LEADERSHIP (EDIT, ADD, DELETE, REORDER) =================
function wireLeadershipControls() {
  const addBtn = document.getElementById('addLeaderBtn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      if (!cmsData.leadership) cmsData.leadership = [];
      cmsData.leadership.push({
        id: `leader-${Date.now()}`,
        badge: 'School Leadership',
        heading: 'Message from Leadership',
        name: 'New Leader Name',
        role: 'Designation, SVVK Trust / School',
        email: '',
        photo: 'assets/images/school-logo.png',
        message: 'Enter leadership message here.',
        quote: '',
        quoteAuthor: ''
      });
      renderLeadershipEditor();
      showToast('Added new leadership card. Edit details and click Save Changes.');
    });
  }
}

function renderLeadershipEditor() {
  const wrap = document.getElementById('leadershipEditorList');
  if (!wrap || !cmsData.leadership) return;

  wrap.innerHTML = cmsData.leadership.map((leader, idx) => `
    <div class="p-6 rounded-2xl bg-brand-cream border border-amber-200 space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-amber-200/70">
        <div class="flex items-center gap-3">
          <img src="${esc(leader.photo || 'assets/images/school-logo.png')}" alt="${esc(leader.name)}" class="w-14 h-14 rounded-xl object-cover border-2 border-white shadow">
          <div>
            <h4 class="font-bold text-stone-900">${esc(leader.name)}</h4>
            <p class="text-xs text-brand-saffron font-semibold">${esc(leader.heading)}</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" data-move-leader="${idx}" data-dir="-1" class="px-2.5 py-2 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-600 hover:bg-amber-50" title="Move Up"><i class="fa-solid fa-arrow-up"></i></button>
          <button type="button" data-move-leader="${idx}" data-dir="1" class="px-2.5 py-2 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-600 hover:bg-amber-50" title="Move Down"><i class="fa-solid fa-arrow-down"></i></button>
          <label class="inline-flex items-center gap-2 bg-white hover:bg-amber-50 text-brand-maroon text-xs font-bold px-3.5 py-2 rounded-xl border border-amber-300 cursor-pointer">
            <i class="fa-solid fa-image"></i> Change Portrait
            <input type="file" accept="image/*" class="hidden leader-photo-input" data-idx="${idx}">
          </label>
          <button type="button" data-del-leader="${idx}" class="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-700 hover:text-white text-xs font-bold transition" title="Delete Leadership Member">
            <i class="fa-solid fa-trash mr-1"></i> Delete
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-bold text-stone-700 mb-1">Section Badge</label>
          <input type="text" data-leader-idx="${idx}" data-field="badge" value="${esc(leader.badge)}" class="leader-input w-full text-sm px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white">
        </div>
        <div>
          <label class="block text-xs font-bold text-stone-700 mb-1">Heading</label>
          <input type="text" data-leader-idx="${idx}" data-field="heading" value="${esc(leader.heading)}" class="leader-input w-full text-sm px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white">
        </div>
        <div>
          <label class="block text-xs font-bold text-stone-700 mb-1">Email (Optional)</label>
          <input type="email" data-leader-idx="${idx}" data-field="email" value="${esc(leader.email || '')}" class="leader-input w-full text-sm px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white">
        </div>
        <div>
          <label class="block text-xs font-bold text-stone-700 mb-1">Full Name / Title</label>
          <input type="text" data-leader-idx="${idx}" data-field="name" value="${esc(leader.name)}" class="leader-input w-full text-sm px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white">
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-bold text-stone-700 mb-1">Role / Qualification</label>
          <input type="text" data-leader-idx="${idx}" data-field="role" value="${esc(leader.role)}" class="leader-input w-full text-sm px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white">
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold text-stone-700 mb-1">Message / Note (blank line separates paragraphs)</label>
        <textarea rows="5" data-leader-idx="${idx}" data-field="message" class="leader-input w-full text-sm px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white">${esc(leader.message)}</textarea>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold text-stone-700 mb-1">Highlight Quote (Optional)</label>
          <input type="text" data-leader-idx="${idx}" data-field="quote" value="${esc(leader.quote || '')}" class="leader-input w-full text-sm px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white">
        </div>
        <div>
          <label class="block text-xs font-bold text-stone-700 mb-1">Quote Attribution (Optional)</label>
          <input type="text" data-leader-idx="${idx}" data-field="quoteAuthor" value="${esc(leader.quoteAuthor || '')}" class="leader-input w-full text-sm px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white">
        </div>
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.leader-input').forEach(el => {
    el.addEventListener('input', () => {
      const idx = parseInt(el.getAttribute('data-leader-idx'), 10);
      const field = el.getAttribute('data-field');
      cmsData.leadership[idx][field] = el.value;
    });
  });

  wrap.querySelectorAll('[data-move-leader]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-move-leader'), 10);
      const dir = parseInt(btn.getAttribute('data-dir'), 10);
      moveArrayItem(cmsData.leadership, idx, idx + dir);
      renderLeadershipEditor();
    });
  });

  wrap.querySelectorAll('[data-del-leader]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-del-leader'), 10);
      cmsData.leadership.splice(idx, 1);
      renderLeadershipEditor();
      showToast('Leadership card removed. Click Save Changes to publish.');
    });
  });

  wrap.querySelectorAll('.leader-photo-input').forEach(input => {
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      const idx = parseInt(input.getAttribute('data-idx'), 10);
      const savedPath = await uploadPhotoFile(file);
      if (savedPath) {
        cmsData.leadership[idx].photo = savedPath;
        await saveCMSContent();
        renderLeadershipEditor();
      }
    });
  });
}

// ================= STUDENT STRENGTH EDITOR (NEP STAGES) =================
function renderStudentsEditor() {
  const wrap = document.getElementById('studentsEditorList');
  const totalEl = document.getElementById('adminStudentGrandTotal');
  if (!wrap || !Array.isArray(cmsData.studentStrength)) return;

  let grandTotal = 0;
  wrap.innerHTML = cmsData.studentStrength.map((stage, sIdx) => {
    const stageTotal = (stage.classes || []).reduce((acc, c) => acc + (parseInt(c.count, 10) || 0), 0);
    grandTotal += stageTotal;
    return `
      <div class="p-5 rounded-2xl bg-brand-cream border border-amber-200 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-amber-200/80">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
            <input type="text" value="${esc(stage.name)}" data-stage-idx="${sIdx}" data-stage-field="name" class="stage-meta-input text-sm font-bold px-3 py-2 rounded-xl border border-stone-300 bg-white">
            <input type="text" value="${esc(stage.subtitle || '')}" data-stage-idx="${sIdx}" data-stage-field="subtitle" class="stage-meta-input text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">
          </div>
          <div class="flex items-center gap-3 shrink-0">
            <span class="text-xs font-extrabold text-brand-maroon bg-white px-3 py-1.5 rounded-xl border border-amber-200">Stage Total: <strong data-stage-total="${sIdx}">${stageTotal}</strong></span>
            <button type="button" data-add-class="${sIdx}" class="bg-brand-saffron text-white text-xs font-bold px-3 py-1.5 rounded-xl"><i class="fa-solid fa-plus mr-1"></i>Add Class</button>
          </div>
        </div>

        <div class="space-y-2">
          ${(stage.classes || []).map((cls, cIdx) => `
            <div class="grid grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-xl border border-stone-200">
              <div class="col-span-5">
                <input type="text" value="${esc(cls.className)}" data-s="${sIdx}" data-c="${cIdx}" data-cf="className" placeholder="Class / Grade" class="stu-cls-input w-full text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-stone-200">
              </div>
              <div class="col-span-4">
                <input type="text" value="${esc(cls.section || '')}" data-s="${sIdx}" data-c="${cIdx}" data-cf="section" placeholder="Section" class="stu-cls-input w-full text-xs px-2.5 py-1.5 rounded-lg border border-stone-200">
              </div>
              <div class="col-span-2">
                <input type="number" min="0" value="${parseInt(cls.count, 10) || 0}" data-s="${sIdx}" data-c="${cIdx}" data-cf="count" class="stu-cls-input w-full text-xs font-bold text-right px-2.5 py-1.5 rounded-lg border border-stone-300">
              </div>
              <div class="col-span-1 text-right">
                <button type="button" data-del-class="${sIdx}:${cIdx}" class="text-red-600 hover:text-red-800 p-1.5" title="Remove row"><i class="fa-solid fa-trash text-xs"></i></button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  if (totalEl) totalEl.textContent = String(grandTotal);

  function refreshTotals() {
    let g = 0;
    cmsData.studentStrength.forEach((st, idx) => {
      const sum = (st.classes || []).reduce((acc, c) => acc + (parseInt(c.count, 10) || 0), 0);
      g += sum;
      const stEl = wrap.querySelector(`[data-stage-total="${idx}"]`);
      if (stEl) stEl.textContent = String(sum);
    });
    if (totalEl) totalEl.textContent = String(g);
    if (cmsData.stats) {
      cmsData.stats.students = String(g);
      const statInp = document.querySelector('[data-bind="stats.students"]');
      if (statInp) statInp.value = String(g);
    }
  }

  wrap.querySelectorAll('.stage-meta-input').forEach(inp => {
    inp.addEventListener('input', () => {
      const idx = parseInt(inp.getAttribute('data-stage-idx'), 10);
      const field = inp.getAttribute('data-stage-field');
      cmsData.studentStrength[idx][field] = inp.value;
    });
  });

  wrap.querySelectorAll('.stu-cls-input').forEach(inp => {
    inp.addEventListener('input', () => {
      const s = parseInt(inp.getAttribute('data-s'), 10);
      const c = parseInt(inp.getAttribute('data-c'), 10);
      const field = inp.getAttribute('data-cf');
      cmsData.studentStrength[s].classes[c][field] = field === 'count' ? (parseInt(inp.value, 10) || 0) : inp.value;
      if (field === 'count') refreshTotals();
    });
  });

  wrap.querySelectorAll('[data-add-class]').forEach(btn => {
    btn.addEventListener('click', () => {
      const s = parseInt(btn.getAttribute('data-add-class'), 10);
      if (!cmsData.studentStrength[s].classes) cmsData.studentStrength[s].classes = [];
      cmsData.studentStrength[s].classes.push({ className: 'New Grade', section: 'Standard', count: 0 });
      renderStudentsEditor();
    });
  });

  wrap.querySelectorAll('[data-del-class]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [s, c] = btn.getAttribute('data-del-class').split(':').map(Number);
      cmsData.studentStrength[s].classes.splice(c, 1);
      renderStudentsEditor();
      refreshTotals();
    });
  });
}

// ================= FACULTY DIRECTORY EDITOR (ADD, EDIT, DELETE, REORDER) =================
function wireFacultyControls() {
  const form = document.getElementById('addFacultyForm');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!cmsData.faculty) cmsData.faculty = [];
      const name = document.getElementById('facNewName').value.trim();
      const category = document.getElementById('facNewCategory').value;
      const badge = document.getElementById('facNewBadge').value.trim() || category.toUpperCase();
      const role = document.getElementById('facNewRole').value.trim() || 'Educator';
      const qualification = document.getElementById('facNewQual').value.trim() || 'B.Ed';
      const photoInput = document.getElementById('facNewPhoto');

      if (!name) return;
      let photoPath = '';
      if (photoInput && photoInput.files[0]) {
        photoPath = (await uploadPhotoFile(photoInput.files[0])) || '';
      }

      cmsData.faculty.push({
        id: `fac-${Date.now()}`,
        name,
        category,
        badge,
        role,
        qualification,
        photo: photoPath
      });
      syncFacultyStatCount();
      await saveCMSContent();
      renderFacultyEditor();
      form.reset();
    });
  }

  const searchInp = document.getElementById('adminFacultySearch');
  if (searchInp) {
    searchInp.addEventListener('input', () => {
      facultySearchQuery = searchInp.value.toLowerCase().trim();
      renderFacultyEditor();
    });
  }
}

function syncFacultyStatCount() {
  if (!cmsData.stats || !Array.isArray(cmsData.faculty)) return;
  const count = String(cmsData.faculty.length);
  cmsData.stats.faculty = count;
  const statInp = document.querySelector('[data-bind="stats.faculty"]');
  if (statInp) statInp.value = count;
}

function renderFacultyEditor() {
  const wrap = document.getElementById('facultyEditorList');
  const countEl = document.getElementById('adminFacultyCount');
  if (!wrap || !Array.isArray(cmsData.faculty)) return;
  if (countEl) countEl.textContent = String(cmsData.faculty.length);

  const list = cmsData.faculty
    .map((m, idx) => ({ m, idx }))
    .filter(({ m }) => {
      if (!facultySearchQuery) return true;
      return `${m.name} ${m.role} ${m.badge} ${m.qualification} ${m.experience || ''}`.toLowerCase().includes(facultySearchQuery);
    });

  wrap.innerHTML = list.map(({ m, idx }) => `
    <div class="p-4 rounded-2xl bg-brand-cream border border-amber-200 space-y-3">
      <div class="flex items-center justify-between gap-2 pb-2 border-b border-amber-200/70">
        <div class="flex items-center gap-2.5">
          ${m.photo
            ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}" class="w-10 h-10 rounded-full object-cover border border-brand-maroon">`
            : `<span class="w-10 h-10 rounded-full bg-amber-100 text-brand-maroon flex items-center justify-center font-bold text-xs">#${idx + 1}</span>`
          }
          <strong class="text-xs text-stone-900">${esc(m.name)}</strong>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" data-move-fac="${idx}" data-dir="-1" class="px-2 py-1 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-600"><i class="fa-solid fa-arrow-up"></i></button>
          <button type="button" data-move-fac="${idx}" data-dir="1" class="px-2 py-1 rounded-lg bg-white border border-stone-200 text-[11px] font-bold text-stone-600"><i class="fa-solid fa-arrow-down"></i></button>
          <label class="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-brand-maroon text-[11px] font-bold cursor-pointer" title="Upload portrait">
            <i class="fa-solid fa-image"></i>
            <input type="file" accept="image/*" class="hidden fac-photo-input" data-fac-idx="${idx}">
          </label>
          <button type="button" data-del-fac="${idx}" class="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-600 text-red-700 hover:text-white text-[11px] font-bold transition"><i class="fa-solid fa-trash"></i></button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input type="text" value="${esc(m.name)}" data-fac-idx="${idx}" data-field="name" placeholder="Name" class="fac-input text-xs font-bold px-3 py-2 rounded-xl border border-stone-300 bg-white">
        <select data-fac-idx="${idx}" data-field="category" class="fac-input text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">
          <option value="admin" ${m.category === 'admin' ? 'selected' : ''}>Leadership (Admin)</option>
          <option value="tgt" ${m.category === 'tgt' ? 'selected' : ''}>TGT (Secondary)</option>
          <option value="prt" ${m.category === 'prt' ? 'selected' : ''}>PRT (Primary)</option>
          <option value="ntt" ${m.category === 'ntt' ? 'selected' : ''}>NTT (Bal Vatika)</option>
          <option value="special" ${m.category === 'special' ? 'selected' : ''}>Specialist</option>
        </select>
        <input type="text" value="${esc(m.badge || '')}" data-fac-idx="${idx}" data-field="badge" placeholder="Badge (e.g. TGT)" class="fac-input text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">
        <input type="text" value="${esc(m.role || '')}" data-fac-idx="${idx}" data-field="role" placeholder="Role / Title" class="fac-input text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">
        <input type="text" value="${esc(m.qualification || '')}" data-fac-idx="${idx}" data-field="qualification" placeholder="Qualification" class="fac-input text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">
        <input type="text" value="${esc(m.experience || '')}" data-fac-idx="${idx}" data-field="experience" placeholder="Experience (e.g. 14 Years)" class="fac-input text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.fac-input').forEach(inp => {
    const ev = inp.tagName === 'SELECT' ? 'change' : 'input';
    inp.addEventListener(ev, () => {
      const idx = parseInt(inp.getAttribute('data-fac-idx'), 10);
      const field = inp.getAttribute('data-field');
      cmsData.faculty[idx][field] = inp.value;
    });
  });

  wrap.querySelectorAll('[data-move-fac]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-move-fac'), 10);
      const dir = parseInt(btn.getAttribute('data-dir'), 10);
      moveArrayItem(cmsData.faculty, idx, idx + dir);
      renderFacultyEditor();
    });
  });

  wrap.querySelectorAll('[data-del-fac]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-del-fac'), 10);
      cmsData.faculty.splice(idx, 1);
      syncFacultyStatCount();
      renderFacultyEditor();
      showToast('Faculty member removed. Click Save Changes to publish.');
    });
  });

  wrap.querySelectorAll('.fac-photo-input').forEach(input => {
    input.addEventListener('change', async () => {
      const file = input.files[0];
      if (!file) return;
      const idx = parseInt(input.getAttribute('data-fac-idx'), 10);
      const savedPath = await uploadPhotoFile(file);
      if (savedPath) {
        cmsData.faculty[idx].photo = savedPath;
        await saveCMSContent();
        renderFacultyEditor();
      }
    });
  });
}

// ================= ACADEMIC CALENDAR & FEE STRUCTURE =================
function updateDocumentPreviews() {
  const calUrl = cmsData?.documents?.academicCalendar?.pdfUrl || '#';
  const feeUrl = cmsData?.documents?.feeStructure?.pdfUrl || '#';
  const calLink = document.getElementById('previewCalendarLink');
  const feeLink = document.getElementById('previewFeeLink');
  if (calLink) calLink.href = calUrl;
  if (feeLink) feeLink.href = feeUrl;
}

function wireDocumentUploadForms() {
  const calForm = document.getElementById('uploadCalendarForm');
  if (calForm) {
    calForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = document.getElementById('calendarFileInput').files[0];
      if (!file) return;
      const path = await uploadDocumentFile(file);
      if (path) {
        readScalarEditorsIntoData();
        if (!cmsData.documents) cmsData.documents = {};
        if (!cmsData.documents.academicCalendar) cmsData.documents.academicCalendar = {};
        cmsData.documents.academicCalendar.pdfUrl = path;
        document.getElementById('calendarUrlInput').value = path;
        // Also keep calendar notice in sync if present
        const calNotice = (cmsData.notices || []).find(n => n.id === 'notice-calendar');
        if (calNotice) calNotice.actionUrl = path;
        await saveCMSContent();
        updateDocumentPreviews();
        calForm.reset();
      }
    });
  }

  const feeForm = document.getElementById('uploadFeeForm');
  if (feeForm) {
    feeForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = document.getElementById('feeFileInput').files[0];
      if (!file) return;
      const path = await uploadDocumentFile(file);
      if (path) {
        readScalarEditorsIntoData();
        if (!cmsData.documents) cmsData.documents = {};
        if (!cmsData.documents.feeStructure) cmsData.documents.feeStructure = {};
        cmsData.documents.feeStructure.pdfUrl = path;
        document.getElementById('feeUrlInput').value = path;
        await saveCMSContent();
        updateDocumentPreviews();
        feeForm.reset();
      }
    });
  }
}

async function uploadDocumentFile(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  if (serverMode) {
    try {
      const res = await fetch('/api/upload-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken },
        body: JSON.stringify({ filename: file.name, dataUrl })
      });
      const out = await res.json();
      if (res.ok && out.ok) {
        showToast('Document uploaded and linked!');
        return out.path;
      }
      showToast(out.error || 'Document upload failed.', true);
      return null;
    } catch {
      showToast('Upload error reaching local server.', true);
      return null;
    }
  }
  showToast('Document linked in browser preview.');
  return dataUrl;
}

// ================= BACKGROUND & GALLERY PHOTOS =================
function renderBackgroundSlidesEditor() {
  const wrap = document.getElementById('bgSlidesEditorList');
  if (!wrap) return;
  const list = cmsData.backgroundSlides || [];
  wrap.innerHTML = list.map((slide, idx) => `
    <div class="bg-white rounded-2xl border border-amber-200 overflow-hidden shadow-sm flex flex-col">
      <img src="${esc(slide.src)}" alt="${esc(slide.title)}" class="w-full h-36 object-cover bg-stone-100">
      <div class="p-4 space-y-3 flex-1 flex flex-col justify-between">
        <input type="text" value="${esc(slide.title)}" data-bg-idx="${idx}" class="bg-slide-title-input w-full text-xs font-semibold px-3 py-2 rounded-lg border border-stone-300">
        <div class="flex items-center gap-2">
          <button type="button" data-move-bg="${idx}" data-dir="-1" class="px-2.5 py-2 rounded-lg bg-stone-100 hover:bg-amber-50 text-stone-700 text-xs font-bold" title="Move Left"><i class="fa-solid fa-arrow-left"></i></button>
          <button type="button" data-move-bg="${idx}" data-dir="1" class="px-2.5 py-2 rounded-lg bg-stone-100 hover:bg-amber-50 text-stone-700 text-xs font-bold" title="Move Right"><i class="fa-solid fa-arrow-right"></i></button>
          <button type="button" data-del-bg="${idx}" class="flex-1 py-2 rounded-lg bg-red-50 hover:bg-red-600 text-red-700 hover:text-white text-xs font-bold transition">
            <i class="fa-solid fa-trash mr-1"></i> Delete
          </button>
        </div>
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.bg-slide-title-input').forEach(inp => {
    inp.addEventListener('input', () => {
      cmsData.backgroundSlides[parseInt(inp.getAttribute('data-bg-idx'), 10)].title = inp.value;
    });
  });

  wrap.querySelectorAll('[data-move-bg]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-move-bg'), 10);
      const dir = parseInt(btn.getAttribute('data-dir'), 10);
      moveArrayItem(cmsData.backgroundSlides, idx, idx + dir);
      renderBackgroundSlidesEditor();
    });
  });

  wrap.querySelectorAll('[data-del-bg]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const idx = parseInt(btn.getAttribute('data-del-bg'), 10);
      const removed = cmsData.backgroundSlides.splice(idx, 1)[0];
      if (removed) await deletePhotoFile(removed.src);
      await saveCMSContent();
      renderBackgroundSlidesEditor();
    });
  });
}

function renderGalleryEditor() {
  const wrap = document.getElementById('galleryEditorList');
  if (!wrap) return;
  const list = cmsData.galleryPhotos || [];
  wrap.innerHTML = list.map((item, idx) => `
    <div class="bg-white rounded-2xl border border-amber-200 overflow-hidden shadow-sm flex flex-col">
      <img src="${esc(item.src)}" alt="${esc(item.title)}" class="w-full h-40 object-cover bg-stone-100">
      <div class="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
        <div class="space-y-2">
          <input type="text" value="${esc(item.title)}" data-gal-idx="${idx}" data-field="title" placeholder="Title" class="gal-input w-full text-xs font-bold px-3 py-2 rounded-lg border border-stone-300">
          <input type="text" value="${esc(item.tag || '')}" data-gal-idx="${idx}" data-field="tag" placeholder="Tag" class="gal-input w-full text-xs px-3 py-1.5 rounded-lg border border-stone-300">
          <select data-gal-idx="${idx}" data-field="category" class="gal-input w-full text-xs px-3 py-1.5 rounded-lg border border-stone-300 bg-white">
            <option value="civic" ${item.category === 'civic' ? 'selected' : ''}>Leadership &amp; Assemblies</option>
            <option value="patriotic" ${item.category === 'patriotic' ? 'selected' : ''}>Patriotic &amp; Sports</option>
            <option value="environment" ${item.category === 'environment' ? 'selected' : ''}>Eco &amp; Wellness</option>
            <option value="academic" ${item.category === 'academic' ? 'selected' : ''}>Results &amp; Arts</option>
          </select>
          <textarea rows="2" data-gal-idx="${idx}" data-field="description" class="gal-input w-full text-xs px-3 py-1.5 rounded-lg border border-stone-300">${esc(item.description || '')}</textarea>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" data-move-gal="${idx}" data-dir="-1" class="px-2.5 py-2 rounded-lg bg-stone-100 hover:bg-amber-50 text-stone-700 text-xs font-bold" title="Move Earlier"><i class="fa-solid fa-arrow-left"></i></button>
          <button type="button" data-move-gal="${idx}" data-dir="1" class="px-2.5 py-2 rounded-lg bg-stone-100 hover:bg-amber-50 text-stone-700 text-xs font-bold" title="Move Later"><i class="fa-solid fa-arrow-right"></i></button>
          <button type="button" data-del-gal="${idx}" class="flex-1 py-2 rounded-lg bg-red-50 hover:bg-red-600 text-red-700 hover:text-white text-xs font-bold transition">
            <i class="fa-solid fa-trash mr-1"></i> Delete Photo
          </button>
        </div>
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.gal-input').forEach(inp => {
    const ev = inp.tagName === 'SELECT' ? 'change' : 'input';
    inp.addEventListener(ev, () => {
      const idx = parseInt(inp.getAttribute('data-gal-idx'), 10);
      const field = inp.getAttribute('data-field');
      cmsData.galleryPhotos[idx][field] = inp.value;
    });
  });

  wrap.querySelectorAll('[data-move-gal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-move-gal'), 10);
      const dir = parseInt(btn.getAttribute('data-dir'), 10);
      moveArrayItem(cmsData.galleryPhotos, idx, idx + dir);
      renderGalleryEditor();
    });
  });

  wrap.querySelectorAll('[data-del-gal]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const idx = parseInt(btn.getAttribute('data-del-gal'), 10);
      const removed = cmsData.galleryPhotos.splice(idx, 1)[0];
      if (removed) await deletePhotoFile(removed.src);
      await saveCMSContent();
      renderGalleryEditor();
    });
  });
}

function renderNoticesEditor() {
  const wrap = document.getElementById('noticesEditorList');
  if (!wrap) return;
  const list = cmsData.notices || [];
  wrap.innerHTML = list.map((n, idx) => `
    <div class="p-5 rounded-2xl bg-brand-cream border border-amber-200 space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input type="text" value="${esc(n.badge)}" data-notice-idx="${idx}" data-field="badge" placeholder="Badge" class="notice-input text-xs font-bold px-3 py-2 rounded-xl border border-stone-300 bg-white">
        <input type="text" value="${esc(n.date)}" data-notice-idx="${idx}" data-field="date" placeholder="Session / Date" class="notice-input text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">
      </div>
      <input type="text" value="${esc(n.title)}" data-notice-idx="${idx}" data-field="title" placeholder="Notice Title" class="notice-input w-full text-sm font-bold px-3 py-2 rounded-xl border border-stone-300 bg-white">
      <textarea rows="2" data-notice-idx="${idx}" data-field="body" class="notice-input w-full text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">${esc(n.body)}</textarea>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input type="text" value="${esc(n.actionLabel || '')}" data-notice-idx="${idx}" data-field="actionLabel" placeholder="Optional Button Label (e.g. Download PDF)" class="notice-input text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">
        <input type="text" value="${esc(n.actionUrl || '')}" data-notice-idx="${idx}" data-field="actionUrl" placeholder="Optional Link URL (e.g. disclosure.html)" class="notice-input text-xs px-3 py-2 rounded-xl border border-stone-300 bg-white">
      </div>
      <div class="flex items-center justify-between pt-1">
        <div class="flex items-center gap-2">
          <button type="button" data-move-notice="${idx}" data-dir="-1" class="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-bold text-stone-600"><i class="fa-solid fa-arrow-up"></i></button>
          <button type="button" data-move-notice="${idx}" data-dir="1" class="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 text-xs font-bold text-stone-600"><i class="fa-solid fa-arrow-down"></i></button>
        </div>
        <button type="button" data-del-notice="${idx}" class="text-xs font-bold text-red-700 hover:underline"><i class="fa-solid fa-trash mr-1"></i> Delete Notice</button>
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('.notice-input').forEach(inp => {
    inp.addEventListener('input', () => {
      const idx = parseInt(inp.getAttribute('data-notice-idx'), 10);
      const field = inp.getAttribute('data-field');
      cmsData.notices[idx][field] = inp.value;
    });
  });

  wrap.querySelectorAll('[data-move-notice]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-move-notice'), 10);
      const dir = parseInt(btn.getAttribute('data-dir'), 10);
      moveArrayItem(cmsData.notices, idx, idx + dir);
      renderNoticesEditor();
    });
  });

  wrap.querySelectorAll('[data-del-notice]').forEach(btn => {
    btn.addEventListener('click', () => {
      cmsData.notices.splice(parseInt(btn.getAttribute('data-del-notice'), 10), 1);
      renderNoticesEditor();
    });
  });
}

function wirePhotoUploadForms() {
  const bgForm = document.getElementById('uploadBgForm');
  if (bgForm) {
    bgForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = document.getElementById('bgFileInput').files[0];
      const title = document.getElementById('bgTitleInput').value.trim() || 'Campus Slideshow Photo';
      if (!file) return;
      const path = await uploadPhotoFile(file);
      if (path) {
        if (!cmsData.backgroundSlides) cmsData.backgroundSlides = [];
        cmsData.backgroundSlides.unshift({ id: `bg-${Date.now()}`, src: path, title });
        await saveCMSContent();
        renderBackgroundSlidesEditor();
        bgForm.reset();
      }
    });
  }

  const galForm = document.getElementById('uploadGalleryForm');
  if (galForm) {
    galForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = document.getElementById('galFileInput').files[0];
      const title = document.getElementById('galTitleInput').value.trim();
      const tag = document.getElementById('galTagInput').value.trim() || 'Campus Event';
      const category = document.getElementById('galCategoryInput').value;
      const description = document.getElementById('galDescInput').value.trim();
      const alsoBg = document.getElementById('galAlsoBg').checked;
      if (!file || !title) return;

      const path = await uploadPhotoFile(file);
      if (path) {
        if (!cmsData.galleryPhotos) cmsData.galleryPhotos = [];
        cmsData.galleryPhotos.unshift({
          id: `gal-${Date.now()}`,
          src: path,
          title,
          description,
          category,
          tag
        });
        if (alsoBg) {
          if (!cmsData.backgroundSlides) cmsData.backgroundSlides = [];
          cmsData.backgroundSlides.unshift({ id: `bg-${Date.now()}`, src: path, title });
          renderBackgroundSlidesEditor();
        }
        await saveCMSContent();
        renderGalleryEditor();
        galForm.reset();
      }
    });
  }

  document.querySelectorAll('.save-all-cms-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      readScalarEditorsIntoData();
      await saveCMSContent();
      updateDocumentPreviews();
    });
  });
}

function wireNoticeControls() {
  const addBtn = document.getElementById('addNoticeBtn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      if (!cmsData.notices) cmsData.notices = [];
      cmsData.notices.unshift({
        id: `notice-${Date.now()}`,
        badge: 'Announcement',
        date: 'Latest Update',
        title: 'New School Circular',
        body: 'Enter circular or event announcement details here.',
        actionLabel: '',
        actionUrl: ''
      });
      renderNoticesEditor();
    });
  }
}

// ================= ADMISSION ENQUIRIES INBOX =================
async function loadEnquiries() {
  if (serverMode && adminToken) {
    try {
      const res = await fetch('/api/enquiries', {
        headers: { 'X-Admin-Token': adminToken },
        cache: 'no-store'
      });
      if (res.ok) {
        const out = await res.json();
        enquiriesData = Array.isArray(out.enquiries) ? out.enquiries : [];
        localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(enquiriesData));
        renderEnquiriesInbox();
        return;
      }
    } catch {
      // Fallback below
    }
  }
  try {
    enquiriesData = JSON.parse(localStorage.getItem(ENQUIRIES_STORAGE_KEY) || '[]');
  } catch {
    enquiriesData = [];
  }
  renderEnquiriesInbox();
}

function wireEnquiriesControls() {
  const refreshBtn = document.getElementById('refreshEnquiriesBtn');
  if (refreshBtn) refreshBtn.addEventListener('click', loadEnquiries);

  const exportCsvBtn = document.getElementById('exportEnquiriesCsvBtn');
  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      if (!enquiriesData.length) {
        showToast('No enquiries to export.', true);
        return;
      }
      const headers = ['RefCode', 'Date', 'ParentName', 'Phone', 'ChildName', 'Grade', 'Email', 'Status', 'Message', 'Notes'];
      const rows = enquiriesData.map(e => [
        e.refCode, e.createdAt, e.parentName, e.phone, e.childName, e.grade, e.email, e.status, e.message, e.notes
      ].map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(','));
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'svvk-admission-enquiries.csv';
      a.click();
    });
  }

  document.querySelectorAll('.enq-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.enq-filter-btn').forEach(b => {
        b.classList.remove('bg-brand-maroon', 'text-white');
        b.classList.add('bg-stone-100', 'text-stone-700');
      });
      btn.classList.add('bg-brand-maroon', 'text-white');
      btn.classList.remove('bg-stone-100', 'text-stone-700');
      enquiriesFilter = btn.getAttribute('data-enq-filter') || 'all';
      renderEnquiriesInbox();
    });
  });

  const searchInp = document.getElementById('enquirySearchInput');
  if (searchInp) {
    searchInp.addEventListener('input', () => {
      enquiriesQuery = searchInp.value.toLowerCase().trim();
      renderEnquiriesInbox();
    });
  }
}

function renderEnquiriesInbox() {
  const wrap = document.getElementById('enquiriesList');
  const badge = document.getElementById('enquiryBadgeCount');
  const newCount = enquiriesData.filter(e => (e.status || 'new') === 'new').length;
  if (badge) {
    badge.textContent = String(newCount);
    badge.classList.toggle('hidden', newCount === 0);
  }
  if (!wrap) return;

  const filtered = enquiriesData.filter(item => {
    const matchStatus = enquiriesFilter === 'all' || (item.status || 'new') === enquiriesFilter;
    const text = `${item.refCode} ${item.parentName} ${item.childName} ${item.phone} ${item.grade} ${item.email || ''}`.toLowerCase();
    return matchStatus && (!enquiriesQuery || text.includes(enquiriesQuery));
  });

  if (!filtered.length) {
    wrap.innerHTML = `<div class="p-10 rounded-2xl bg-brand-cream border border-amber-200 text-center text-xs text-stone-500"><i class="fa-solid fa-inbox text-2xl text-brand-gold mb-2 block"></i>No admission enquiries matching this filter yet.</div>`;
    return;
  }

  const statusColors = {
    new: 'bg-brand-saffron text-white',
    contacted: 'bg-amber-100 text-amber-900 border border-amber-300',
    scheduled: 'bg-blue-100 text-blue-800 border border-blue-200',
    admitted: 'bg-emerald-600 text-white',
    archived: 'bg-stone-200 text-stone-700'
  };

  wrap.innerHTML = filtered.map(item => {
    const st = item.status || 'new';
    const dt = item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN') : '';
    const phoneDigits = String(item.phone || '').replace(/\D/g, '');
    return `
      <div class="p-5 rounded-2xl bg-brand-cream border border-amber-200 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono text-xs font-extrabold text-brand-maroon bg-white px-2.5 py-1 rounded-lg border border-amber-200">${esc(item.refCode || item.id)}</span>
            <span class="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full ${statusColors[st] || statusColors.new}">${esc(st)}</span>
            <span class="text-xs font-bold text-stone-700 bg-white px-2.5 py-0.5 rounded-full border border-stone-200">${esc(item.grade)}</span>
          </div>
          <span class="text-[11px] text-stone-500">${esc(dt)}</span>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div><span class="text-stone-500">Parent:</span> <strong class="text-stone-900">${esc(item.parentName)}</strong></div>
          <div><span class="text-stone-500">Child:</span> <strong class="text-stone-900">${esc(item.childName)}</strong></div>
          <div class="flex flex-wrap items-center gap-2">
            <a href="tel:${esc(item.phone)}" class="font-bold text-brand-maroon hover:underline"><i class="fa-solid fa-phone mr-1"></i>${esc(item.phone)}</a>
            ${phoneDigits ? `<a href="https://wa.me/91${phoneDigits}" target="_blank" class="text-emerald-700 font-bold hover:underline"><i class="fa-brands fa-whatsapp"></i> WhatsApp</a>` : ''}
          </div>
        </div>

        ${item.email ? `<p class="text-xs text-stone-600"><i class="fa-solid fa-envelope text-brand-gold mr-1.5"></i>${esc(item.email)}</p>` : ''}
        ${item.message ? `<p class="text-xs text-stone-700 bg-white p-3 rounded-xl border border-amber-200/70 font-body">${esc(item.message)}</p>` : ''}

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-amber-200/60">
          <div class="flex flex-wrap items-center gap-2 flex-1">
            <select data-enq-status="${esc(item.id)}" class="text-xs font-bold px-3 py-1.5 rounded-lg border border-stone-300 bg-white">
              <option value="new" ${st === 'new' ? 'selected' : ''}>New</option>
              <option value="contacted" ${st === 'contacted' ? 'selected' : ''}>Contacted</option>
              <option value="scheduled" ${st === 'scheduled' ? 'selected' : ''}>Visit Scheduled</option>
              <option value="admitted" ${st === 'admitted' ? 'selected' : ''}>Admitted</option>
              <option value="archived" ${st === 'archived' ? 'selected' : ''}>Archived</option>
            </select>
            <input type="text" data-enq-notes="${esc(item.id)}" value="${esc(item.notes || '')}" placeholder="Staff follow-up notes..." class="flex-1 min-w-[180px] text-xs px-3 py-1.5 rounded-lg border border-stone-300 bg-white">
            <button type="button" data-save-enq="${esc(item.id)}" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Save</button>
          </div>
          <button type="button" data-del-enq="${esc(item.id)}" class="text-xs font-bold text-red-700 hover:underline shrink-0"><i class="fa-solid fa-trash mr-1"></i> Delete</button>
        </div>
      </div>
    `;
  }).join('');

  wrap.querySelectorAll('[data-save-enq]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-save-enq');
      const status = wrap.querySelector(`[data-enq-status="${id}"]`).value;
      const notes = wrap.querySelector(`[data-enq-notes="${id}"]`).value;
      await updateEnquiry(id, status, notes);
    });
  });

  wrap.querySelectorAll('[data-del-enq]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-del-enq');
      await deleteEnquiry(id);
    });
  });
}

async function updateEnquiry(id, status, notes) {
  const target = enquiriesData.find(e => e.id === id);
  if (target) {
    target.status = status;
    target.notes = notes;
  }
  localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(enquiriesData));

  if (serverMode) {
    try {
      const res = await fetch('/api/enquiries/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken },
        body: JSON.stringify({ id, status, notes })
      });
      if (!res.ok) {
        showToast('Failed to update enquiry on server.', true);
        return;
      }
    } catch {
      showToast('Server error updating enquiry.', true);
      return;
    }
  }
  showToast('Enquiry updated!');
  renderEnquiriesInbox();
}

async function deleteEnquiry(id) {
  enquiriesData = enquiriesData.filter(e => e.id !== id);
  localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(enquiriesData));

  if (serverMode) {
    try {
      await fetch('/api/enquiries/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken },
        body: JSON.stringify({ id })
      });
    } catch {
      // Non-fatal
    }
  }
  showToast('Enquiry deleted.');
  renderEnquiriesInbox();
}

function wirePasscodeForm() {
  const passForm = document.getElementById('changePasscodeForm');
  if (passForm) {
    passForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const newPasscode = document.getElementById('newPasscodeInput').value.trim();
      if (!serverMode) {
        showToast('Passcode change requires running local server.py.', true);
        return;
      }
      const res = await fetch('/api/change-passcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken },
        body: JSON.stringify({ newPasscode })
      });
      const out = await res.json();
      if (res.ok && out.ok) {
        passForm.reset();
        showToast('Admin passcode updated!');
      } else {
        showToast(out.error || 'Could not update passcode.', true);
      }
    });
  }
}

async function uploadPhotoFile(file) {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  if (serverMode) {
    try {
      const res = await fetch('/api/upload-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken },
        body: JSON.stringify({ filename: file.name, dataUrl })
      });
      const out = await res.json();
      if (res.ok && out.ok) {
        showToast('Photo uploaded cleanly!');
        return out.path;
      }
      showToast(out.error || 'Upload failed.', true);
      return null;
    } catch {
      showToast('Upload error reaching local server.', true);
      return null;
    }
  }
  showToast('Photo added in browser preview.');
  return dataUrl;
}

async function deletePhotoFile(relPath) {
  if (!serverMode || !relPath) return;
  try {
    await fetch('/api/delete-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken },
      body: JSON.stringify({ path: relPath })
    });
  } catch {
    // Non-fatal
  }
}

async function saveCMSContent() {
  localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(cmsData));
  if (serverMode) {
    try {
      const res = await fetch('/api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken },
        body: JSON.stringify(cmsData)
      });
      const out = await res.json();
      if (!res.ok || !out.ok) {
        showToast(out.error || 'Save failed. Please sign in again.', true);
        return;
      }
      showToast('All changes saved to website!');
    } catch {
      showToast('Could not reach server API.', true);
    }
  } else {
    showToast('Saved locally in browser storage.');
  }
}

function showToast(msg, isError = false) {
  const toast = document.getElementById('adminToast');
  if (!toast) return;
  toast.textContent = msg;
  toast.className = `toast-animate fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl font-bold text-xs shadow-2xl transition ${
    isError ? 'bg-red-700 text-white' : 'bg-emerald-700 text-white'
  }`;
  toast.classList.remove('hidden');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => toast.classList.add('hidden'), 3200);
}

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
