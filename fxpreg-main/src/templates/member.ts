import { buildNavItems } from '../lib/nav'
import { docUploadCard, docUploadStyles, docUploadScript } from '../lib/upload'
import type { FamilyMember } from '../routes/profile'
import { dashboardLayout } from './dashboard-layout'
import { esc } from '../lib/utils'

interface AddMemberTemplateOptions {
  userName: string
  userEmail: string
  member: FamilyMember | null
}

function fmtNationalId(raw: string): string {
  const c = raw.replace(/-/g, '')
  if (c.length !== 13) return raw
  return `${c.slice(0, 5)}-${c.slice(5, 12)}-${c.slice(12)}`
}

// Relation is no longer user-selectable — every member is recorded as the
// account holder ('Self (Head)') since the role picker was removed.
const FIXED_RELATION = 'Self (Head)'

export function addMemberTemplate(opts: AddMemberTemplateOptions): string {
  const { userName, userEmail, member } = opts

  const isEdit    = !!member
  const pageTitle = isEdit ? 'Edit Dependant Information' : 'Add Dependant Information'

  const v = member ?? {} as Partial<FamilyMember>

  // ── Document upload cards — matches profile.ts save-documents fields ──────
  const profileCard = docUploadCard({
    cardId:       'profile_key',
    field:        'profile_key',
    label:        'Profile Picture',
    required:     true,
    uploadedKey:  v.profile_key,
    iconSvgInner: `<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/>`,
  })

  const identityCard = docUploadCard({
    cardId:       'identity_key',
    field:        'identity_key',
    label:        'National ID Document',
    required:     true,
    uploadedKey:  v.identity_key,
    iconSvgInner: `<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>`,
  })

  const bankCard = docUploadCard({
    cardId:       'bank_key',
    field:        'bank_key',
    label:        'Bank Statement',
    required:     true,
    uploadedKey:  v.bank_key,
    iconSvgInner: `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/>`,
  })

  const content = `
    <div class="page-header">
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <a href="/family-info" class="back-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px;height:16px;">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          Family Dependant Information
        </a>
      </div>
      <h1 style="margin-top:8px;">${pageTitle}</h1>
      <p>Fill in all sections. Each section is saved individually — you can stop and continue later.</p>
    </div>

    <!-- Progress Steps -->
    <div class="progress-steps">
      <div class="step active" data-step="1">
        <div class="step-circle${(v.personal_complete ? ' step-done-circle' : '')}">
          ${v.personal_complete ? '✓' : 'A'}
        </div>
        <span>Personal</span>
      </div>
      <div class="step-line${(v.personal_complete ? ' done' : '')}"></div>
      <div class="step" data-step="2">
        <div class="step-circle${(v.address_complete ? ' step-done-circle' : '')}">
          ${v.address_complete ? '✓' : 'B'}
        </div>
        <span>Address</span>
      </div>
      <div class="step-line${(v.address_complete ? ' done' : '')}"></div>
      <div class="step" data-step="3">
        <div class="step-circle${(v.bank_complete ? ' step-done-circle' : '')}">
          ${v.bank_complete ? '✓' : 'C'}
        </div>
        <span>Bank</span>
      </div>
      <div class="step-line${(v.docs_complete ? ' done' : '')}"></div>
      <div class="step" data-step="4">
        <div class="step-circle${(v.docs_complete ? ' step-done-circle' : '')}">
          ${v.docs_complete ? '✓' : 'D'}
        </div>
        <span>Documents</span>
      </div>
    </div>

    <!-- Global error / success banner (shown by JS) -->
    <div id="global-alert" style="display:none;margin-bottom:16px;" class="alert"></div>

    <!-- ══════════════════════════════════════════════════════════════
         SECTION A — Personal Details
         (Family Dependant Role selector removed — relation is fixed)
    ══════════════════════════════════════════════════════════════════ -->
    <div class="form-section" id="section-1">
      <div class="card">
        <div class="card-header">
          <div class="card-header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
          </div>
          <div class="card-header-text">
            <h3>Personal Details</h3>
            <p>Personal &amp; Identity Information</p>
          </div>
        </div>
        <div id="err-1" class="section-error" style="display:none;"></div>

        <div class="form-grid">

          <!-- Full Name -->
          <div class="field">
            <label for="m_name">Full Name <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
              <input type="text" id="m_name" placeholder="Muhammad Ali"
                     value="${esc(v.name)}" maxlength="100" required />
            </div>
          </div>

          <!-- National ID -->
          <div class="field">
            <label for="m_nationalid">National ID <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>
              </svg>
              <input type="text" id="m_nationalid" placeholder="35201-1234567-8"
                     value="${esc(v.nationalid ? fmtNationalId(v.nationalid) : '')}"
                     maxlength="15" inputmode="numeric" required />
            </div>
          </div>

          <!-- Date of Birth -->
          <div class="field">
            <label for="m_dob">Date of Birth <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2"/>
                <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
                <line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <input type="date" id="m_dob"
                     value="${esc(v.date_of_birth)}"
                     max="${new Date().toISOString().split('T')[0]}" required />
            </div>
          </div>

          <!-- Gender -->
          <div class="field">
            <label for="m_gender">Gender <span class="req">*</span></label>
            <div class="field-wrap select-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="4"/>
                <line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/>
              </svg>
              <select id="m_gender" required>
                <option value="">Select gender</option>
                <option value="Male"${(v.gender ?? '') === 'Male' ? ' selected' : ''}>Male</option>
                <option value="Female"${(v.gender ?? '') === 'Female' ? ' selected' : ''}>Female</option>
              </select>
            </div>
          </div>

        </div>
      </div>
      <div class="section-nav">
        <span></span>
        <button type="button" class="btn-primary" id="btn-save-1" onclick="savePersonal()">
          Save &amp; Next →
        </button>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════════
         SECTION B — Address & Location
    ══════════════════════════════════════════════════════════════════ -->
    <div class="form-section" id="section-2" style="display:none">
      <div class="card">
        <div class="card-header">
          <div class="card-header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
            </svg>
          </div>
          <div class="card-header-text">
            <h3>Address &amp; Location</h3>
            <p>Residential address</p>
          </div>
        </div>
        <div id="err-2" class="section-error" style="display:none;"></div>

        <div class="form-grid">

          <div class="field span-2">
            <label for="m_street">Street Address <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
              </svg>
              <input type="text" id="m_street" maxlength="150" required
                     placeholder="House No., Street, Mohalla/Colony"
                     value="${esc(v.street_address)}" />
            </div>
          </div>

          <div class="field">
            <label for="m_city">City / Town <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/>
              </svg>
              <input type="text" id="m_city" maxlength="80" required
                     placeholder="e.g. Multan" value="${esc(v.city)}" />
            </div>
          </div>

          <div class="field">
            <label for="m_state">State / Province / Region <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="3 11 22 2 13 21 11 13 3 11"/>
              </svg>
              <input type="text" id="m_state" maxlength="80" required
                     placeholder="e.g. Punjab" value="${esc(v.state)}" />
            </div>
          </div>

          <div class="field">
            <label for="m_postal">Postal / ZIP Code <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
              </svg>
              <input type="text" id="m_postal" maxlength="12" required
                     placeholder="e.g. 60000" value="${esc(v.postal_code)}" />
            </div>
          </div>

          <div class="field">
            <label for="m_country">Country <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
              </svg>
              <input type="text" id="m_country" maxlength="60" required
                     placeholder="e.g. Pakistan" value="${esc(v.country ?? 'Pakistan')}" />
            </div>
          </div>

        </div>
      </div>
      <div class="section-nav">
        <button type="button" class="btn-secondary" onclick="goToSection(1)">← Back</button>
        <button type="button" class="btn-primary" id="btn-save-2" onclick="saveAddress()">Save &amp; Next →</button>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════════
         SECTION C — Bank (Payouts)
    ══════════════════════════════════════════════════════════════════ -->
    <div class="form-section" id="section-3" style="display:none">
      <div class="card">
        <div class="card-header">
          <div class="card-header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>
            </svg>
          </div>
          <div class="card-header-text">
            <h3>Bank (Payouts)</h3>
            <p>Bank account details used for payouts</p>
          </div>
        </div>
        <div id="err-3" class="section-error" style="display:none;"></div>

        <div class="form-grid">

          <!-- Bank Name -->
          <div class="field">
            <label for="m_bank_name">Bank Name <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
              </svg>
              <input type="text" id="m_bank_name" maxlength="100" required
                     placeholder="e.g. HBL, Meezan Bank"
                     value="${esc(v.bank_name)}" />
            </div>
          </div>

          <!-- Account Number -->
          <div class="field">
            <label for="m_account_number">Account Number <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>
              </svg>
              <input type="text" id="m_account_number" maxlength="34" required
                     placeholder="e.g. PK00HABB0000000000000000"
                     value="${esc(v.account_number)}" />
            </div>
          </div>

          <!-- Routing Number (Optional) -->
          <div class="field">
            <label for="m_routing_number">
              Routing Number
              <span style="font-size:10px;color:var(--gray-400);font-weight:400;margin-left:4px;">(Optional)</span>
            </label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/>
              </svg>
              <input type="text" id="m_routing_number" maxlength="20"
                     placeholder="e.g. Branch/Routing code"
                     value="${esc(v.routing_number)}" />
            </div>
          </div>

          <!-- Account Holder Name -->
          <div class="field">
            <label for="m_account_holder">Account Holder Name <span class="req">*</span></label>
            <div class="field-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
              <input type="text" id="m_account_holder" maxlength="100" required
                     placeholder="Name as per bank record"
                     value="${esc(v.acc_holder_name)}" />
            </div>
          </div>

        </div>
      </div>
      <div class="section-nav">
        <button type="button" class="btn-secondary" onclick="goToSection(2)">← Back</button>
        <button type="button" class="btn-primary" id="btn-save-3" onclick="saveBank()">Save &amp; Next →</button>
      </div>
    </div>

    <!-- ══════════════════════════════════════════════════════════════
         SECTION D — Documents (profile_key / identity_key / bank_key)
    ══════════════════════════════════════════════════════════════════ -->
    <div class="form-section" id="section-4" style="display:none">
      <div class="card">
        <div class="card-header">
          <div class="card-header-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
          </div>
          <div class="card-header-text">
            <h3>Required Documents</h3>
            <p>WebP files only — max 2MB each. <a href="https://image.online-convert.com/convert-to-webp" target="_blank" rel="noopener noreferrer">Click Here</a> to convert into WebP.</p>
          </div>
        </div>
        <div id="err-4" class="section-error" style="display:none;"></div>

        <div class="docs-grid">
          ${profileCard}
          ${identityCard}
          ${bankCard}
        </div>
      </div>
      <div class="section-nav">
        <button type="button" class="btn-secondary" onclick="goToSection(3)">← Back</button>
        <button type="button" class="btn-primary" id="btn-save-4" onclick="saveDocuments()">
          Save Member
        </button>
      </div>
    </div>

    <style>
      .back-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 12.5px;
        font-weight: 600;
        color: var(--gray-500);
        text-decoration: none;
        transition: color 0.15s;
      }
      .back-link:hover { color: var(--green-700); }

      .progress-steps {
        display: flex;
        align-items: center;
        margin-bottom: 20px;
      }
      .step {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }
      .step-circle {
        width: 32px; height: 32px;
        border-radius: 50%;
        background: var(--gray-200);
        color: var(--gray-500);
        display: flex; align-items: center; justify-content: center;
        font-size: 12px;
        font-weight: 700;
        transition: background 0.2s, color 0.2s;
      }
      .step.active .step-circle { background: var(--green-900); color: var(--white); }
      .step.done   .step-circle { background: var(--green-700); color: var(--white); }
      .step-done-circle          { background: var(--green-700) !important; color: var(--white) !important; }
      .step span {
        font-size: 10px; font-weight: 600;
        color: var(--gray-400);
        text-transform: uppercase; letter-spacing: 0.5px;
      }
      .step.active span, .step.done span { color: var(--green-700); }
      .step-line {
        flex: 1;
        height: 2px;
        background: var(--gray-200);
        margin: 0 6px;
        margin-bottom: 18px;
        transition: background 0.2s;
      }
      .step-line.done { background: var(--green-700); }

      .section-nav {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 4px;
        padding: 0 2px;
      }

      .section-error {
        background: var(--red-50);
        color: #b91c1c;
        border: 1px solid #fecaca;
        border-radius: 8px;
        padding: 10px 14px;
        font-size: 12.5px;
        margin-bottom: 14px;
      }

      ${docUploadStyles()}
    </style>

    <script>
      // ── State ──────────────────────────────────────────────────────────────
      var memberId       = '${esc(v.id ?? '')}';
      var currentSection = 1;
      var FIXED_RELATION = '${esc(FIXED_RELATION)}';

      var docKeys = {
        profile_key:  '${esc(v.profile_key ?? '')}',
        identity_key: '${esc(v.identity_key ?? '')}',
        bank_key:     '${esc(v.bank_key ?? '')}',
      };

      // ── Section Navigation ─────────────────────────────────────────────────
      function goToSection(n) {
        var old = document.getElementById('section-' + currentSection);
        var neo = document.getElementById('section-' + n);
        if (old) old.style.display = 'none';
        if (neo) neo.style.display = '';

        for (var i = 1; i <= 4; i++) {
          var el = document.querySelector('[data-step="' + i + '"]');
          if (!el) continue;
          el.classList.remove('active', 'done');
          if (i < n) el.classList.add('done');
          else if (i === n) el.classList.add('active');
        }
        document.querySelectorAll('.step-line').forEach(function(line, idx) {
          if (idx < n - 1) line.classList.add('done');
          else line.classList.remove('done');
        });

        currentSection = n;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      // ── Helpers ───────────────────────────────────────────────────────────
      function gv(id) {
        var el = document.getElementById(id);
        return el ? el.value.trim() : '';
      }

      function showErr(sectionNum, msg) {
        var el = document.getElementById('err-' + sectionNum);
        if (el) { el.textContent = msg; el.style.display = 'block'; }
      }
      function hideErr(sectionNum) {
        var el = document.getElementById('err-' + sectionNum);
        if (el) el.style.display = 'none';
      }

      function setBtnLoading(btnId, loading) {
        var btn = document.getElementById(btnId);
        if (!btn) return;
        btn.disabled = loading;
        if (loading) { btn._orig = btn.textContent; btn.textContent = 'Saving…'; }
        else if (btn._orig) btn.textContent = btn._orig;
      }

      async function postJSON(url, data) {
        var res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        var result = await res.json();
        if (!result.success) throw new Error(result.error || 'Save failed. Please try again.');
        return result;
      }

      // ── Section A Save — relation is fixed, no user selection ─────────────
      async function savePersonal() {
        hideErr(1);
        setBtnLoading('btn-save-1', true);
        try {
          var result = await postJSON('/family-info/save-personal', {
            member_id:     memberId || undefined,
            name:          gv('m_name'),
            nationalid:    gv('m_nationalid'),
            relation:      FIXED_RELATION,
            date_of_birth: gv('m_dob'),
            gender:        gv('m_gender'),
          });
          memberId = result.memberId;
          history.replaceState(null, '', '/add-member?id=' + memberId);
          goToSection(2);
        } catch(e) {
          showErr(1, e.message);
        } finally {
          setBtnLoading('btn-save-1', false);
        }
      }

      // ── Section B Save — plain text address ─────────────────────────────
      async function saveAddress() {
        if (!memberId) { showErr(2, 'Please complete Section A first.'); return; }
        hideErr(2);
        setBtnLoading('btn-save-2', true);
        try {
          await postJSON('/family-info/save-address', {
            member_id:      memberId,
            street_address: gv('m_street'),
            city:           gv('m_city'),
            state:          gv('m_state'),
            postal_code:    gv('m_postal'),
            country:        gv('m_country'),
          });
          goToSection(3);
        } catch(e) {
          showErr(2, e.message);
        } finally {
          setBtnLoading('btn-save-2', false);
        }
      }

      // ── Section C Save — Bank (Payouts) ─────────────────────────────────
      async function saveBank() {
        if (!memberId) { showErr(3, 'Please complete Section A first.'); return; }
        hideErr(3);
        setBtnLoading('btn-save-3', true);
        try {
          await postJSON('/family-info/save-bank', {
            member_id:            memberId,
            bank_name:            gv('m_bank_name'),
            account_number:       gv('m_account_number'),
            routing_number:       gv('m_routing_number'),
            account_holder_name:  gv('m_account_holder'),
          });
          goToSection(4);
        } catch(e) {
          showErr(3, e.message);
        } finally {
          setBtnLoading('btn-save-3', false);
        }
      }

      // ── Section D Save — Documents ───────────────────────────────────────
      async function saveDocuments() {
        if (!memberId) { showErr(4, 'Please complete Section A first.'); return; }
        hideErr(4);
        setBtnLoading('btn-save-4', true);
        try {
          await postJSON('/family-info/save-documents', {
            member_id:    memberId,
            profile_key:  docKeys.profile_key,
            identity_key: docKeys.identity_key,
            bank_key:     docKeys.bank_key,
          });
          window.location.href = '/family-info?saved=1';
        } catch(e) {
          showErr(4, e.message);
          setBtnLoading('btn-save-4', false);
        }
      }

      ${docUploadScript()}

      // ── National ID auto-format ─────────────────────────────────────────
      document.getElementById('m_nationalid').addEventListener('input', function(e) {
        var v = e.target.value.replace(/\\D/g, '');
        if (v.length > 5 && v.length <= 12) v = v.slice(0,5) + '-' + v.slice(5);
        else if (v.length > 12) v = v.slice(0,5) + '-' + v.slice(5,12) + '-' + v.slice(12,13);
        e.target.value = v;
      });

      // ── Start on first incomplete section (edit mode) ──────────────────────
      (function setInitialSection() {
        var p = ${v.personal_complete ?? 0};
        var a = ${v.address_complete  ?? 0};
        var b = ${v.bank_complete     ?? 0};
        var d = ${v.docs_complete     ?? 0};
        if (!p)       goToSection(1);
        else if (!a)  goToSection(2);
        else if (!b)  goToSection(3);
        else if (!d)  goToSection(4);
      })();
    </script>
  `

  return dashboardLayout({
    title: pageTitle,
    userName,
    userEmail,
    navItems: buildNavItems('family-info'),
    content,
  })
}
