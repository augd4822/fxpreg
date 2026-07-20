// src/templates/documents.ts
import { buildNavItems } from '../lib/nav'
import { dashboardLayout } from './dashboard-layout'
import { esc } from '../lib/utils'

// ── Types ─────────────────────────────────────────────────────────────────────

interface DocEntry {
  field: string
  label: string
  key: string | null
}

interface MemberWithDocs {
  id: string
  name: string
  nationalid: string
  docs_complete: number
  docs: DocEntry[]
}

interface DocumentsTemplateOptions {
  userName: string
  userEmail: string
  members: MemberWithDocs[]
  totalDocs: number
  uploadedDocs: number
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtCnic(raw: string): string {
  const c = raw.replace(/-/g, '')
  if (c.length !== 13) return raw
  return `${c.slice(0, 5)}-${c.slice(5, 12)}-${c.slice(12)}`
}

function avatarInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

function docIconInner(field: string, uploaded: boolean, isPdf: boolean): string {
  if (!uploaded) {
    // Placeholder outline
    if (field === 'disability_cert') {
      return `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
              <line x1="9" y1="13" x2="15" y2="13"/>
              <line x1="9" y1="17" x2="15" y2="17"/>`
    }
    return `<rect x="2" y="5" width="20" height="14" rx="2"/>
            <line x1="2" y1="10" x2="22" y2="10"/>
            <line x1="7" y1="15" x2="10" y2="15"/>
            <line x1="14" y1="15" x2="17" y2="15"/>`
  }
  if (isPdf) {
    return `<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="9" y1="13" x2="15" y2="13"/>
            <line x1="9" y1="17" x2="15" y2="17"/>`
  }
  // Image icon
  return `<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
          <circle cx="8.5" cy="8.5" r="1.5"/>
          <polyline points="21 15 16 10 5 21"/>`
}

function docCard(doc: DocEntry): string {
  const uploaded  = !!doc.key
  const ext       = doc.key ? (doc.key.split('.').pop()?.toUpperCase() ?? '') : ''
  const isPdf     = ext === 'PDF'
  const viewUrl   = doc.key
    ? `https://aidpunjab.wellcart.pk/${doc.key}`
    : '#'

  let iconClass = 'icon-empty'
  if (uploaded) iconClass = isPdf ? 'icon-pdf' : 'icon-img'

  return `
        <div class="doc-card${uploaded ? ' doc-card--ok' : ' doc-card--missing'}">
          <div class="doc-card__icon ${iconClass}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
              ${docIconInner(doc.field, uploaded, isPdf)}
            </svg>
            ${uploaded && ext ? `<span class="doc-ext-badge">${esc(ext)}</span>` : ''}
          </div>

          <div class="doc-card__body">
            <div class="doc-card__label">${esc(doc.label)}</div>
            <div class="doc-card__status">
              ${uploaded
                ? `<span class="dot dot--green"></span><span class="status-green">Uploaded</span>`
                : `<span class="dot dot--red"></span><span class="status-red">Missing</span>`
              }
            </div>
          </div>

          <div class="doc-card__action">
            ${uploaded
              ? `<a href="${esc(viewUrl)}" target="_blank" rel="noopener"
                    class="btn-view" title="Open document">
                   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                     <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                     <circle cx="12" cy="12" r="3"/>
                   </svg>
                   View
                 </a>`
              : `<span class="btn-missing">—</span>`
            }
          </div>
        </div>`
}

// ── Main export ───────────────────────────────────────────────────────────────

export function documentsTemplate(opts: DocumentsTemplateOptions): string {
  const { userName, userEmail, members, totalDocs, uploadedDocs } = opts

  const missing     = totalDocs - uploadedDocs
  const allComplete = totalDocs > 0 && missing === 0

  // ── Summary strip ──────────────────────────────────────────────────────────
  const summaryHtml = `
    <div class="summary-grid">
      <div class="summary-card">
        <div class="summary-num">${totalDocs}</div>
        <div class="summary-lbl">Required</div>
      </div>
      <div class="summary-card">
        <div class="summary-num num-green">${uploadedDocs}</div>
        <div class="summary-lbl">Uploaded</div>
      </div>
      <div class="summary-card ${missing > 0 ? 'card-warn' : ''}">
        <div class="summary-num ${missing > 0 ? 'num-red' : 'num-green'}">${missing}</div>
        <div class="summary-lbl">Missing</div>
      </div>
    </div>`

  // ── Alert banner ───────────────────────────────────────────────────────────
  const alertHtml = members.length === 0 ? '' : allComplete
    ? `<div class="alert alert-success" style="margin-bottom:20px;">
         <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round">
           <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
           <polyline points="22 4 12 14.01 9 11.01"/>
         </svg>
         <span>All documents uploaded — you are ready to apply.</span>
       </div>`
    : `<div class="alert alert-warning" style="margin-bottom:20px;">
         <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round">
           <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
           <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
         </svg>
         <div>
           <strong>${missing} document${missing !== 1 ? 's' : ''} still missing.</strong>
           Upload via
           <a href="/family-info" style="color:inherit;font-weight:700;margin-left:4px;">
             Family Information →
           </a>
         </div>
       </div>`

  // ── Empty state ────────────────────────────────────────────────────────────
  const emptyHtml = `
    <div class="empty-state">
      <div class="empty-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"
             stroke-linecap="round" stroke-linejoin="round">
          <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
          <polyline points="13 2 13 9 20 9"/>
          <line x1="9" y1="13" x2="15" y2="13"/>
          <line x1="9" y1="17" x2="15" y2="17"/>
        </svg>
      </div>
      <h3>No documents yet</h3>
      <p>Add family members and upload their identity documents to get started.</p>
      <a href="/add-member"
         class="btn-primary"
         style="display:inline-block;text-decoration:none;padding:0 24px;line-height:46px;">
        + Add Family Member
      </a>
    </div>`

  // ── Member sections ────────────────────────────────────────────────────────
  const memberSections = members.map((m) => {
    const memberUploaded = m.docs.filter((d) => !!d.key).length
    const memberTotal    = m.docs.length
    const memberComplete = memberUploaded === memberTotal

    return `
      <div class="member-section">
        <div class="member-header">
          <div class="member-avatar">${esc(avatarInitials(m.name))}</div>
          <div class="member-meta">
            <div class="member-name">${esc(m.name)}</div>
            <div class="member-sub">
              <span class="mono">${esc(fmtCnic(m.nationalid))}</span>
            </div>
          </div>
          <div class="member-right">
            ${memberComplete
              ? `<span class="badge badge-green">Complete</span>`
              : `<span class="badge badge-gold">${memberUploaded}/${memberTotal} Done</span>`
            }
            <a href="/add-member?id=${esc(m.id)}" class="manage-link">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                   stroke-linecap="round" stroke-linejoin="round">
                <polyline points="17 8 12 3 7 8"/>
                <line x1="12" y1="3" x2="12" y2="15"/>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              </svg>
              Manage
            </a>
          </div>
        </div>

        <div class="doc-grid">
          ${m.docs.map(docCard).join('')}
        </div>
      </div>`
  }).join('')

  // ── Inline styles ──────────────────────────────────────────────────────────
  const css = `
    <style>
      /* ── Summary stat cards ── */
      .summary-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        margin-bottom: 20px;
      }
      .summary-card {
        background: var(--white);
        border: 1px solid var(--gray-200);
        border-radius: var(--radius);
        padding: 16px 12px;
        text-align: center;
      }
      .summary-card.card-warn { border-color: #fecaca; background: #fef2f2; }
      .summary-num {
        font-size: 26px;
        font-weight: 800;
        font-family: var(--font-display);
        color: var(--gray-900);
        line-height: 1;
      }
      .num-green { color: var(--green-700); }
      .num-red   { color: #dc2626; }
      .summary-lbl {
        font-size: 10.5px;
        font-weight: 700;
        color: var(--gray-400);
        text-transform: uppercase;
        letter-spacing: 0.6px;
        margin-top: 5px;
      }

      /* ── Member section ── */
      .member-section {
        background: var(--white);
        border: 1px solid var(--gray-200);
        border-radius: var(--radius);
        overflow: hidden;
        margin-bottom: 16px;
      }
      .member-header {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 16px 20px;
        border-bottom: 1px solid var(--gray-100);
        flex-wrap: wrap;
      }
      .member-avatar {
        width: 42px; height: 42px;
        background: var(--green-50);
        border: 1.5px solid var(--green-100);
        border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        font-size: 14px;
        font-weight: 800;
        color: var(--green-800);
        font-family: var(--font-display);
        flex-shrink: 0;
      }
      .member-meta { flex: 1; min-width: 0; }
      .member-name {
        font-size: 14px;
        font-weight: 700;
        color: var(--gray-900);
      }
      .member-sub {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
        font-size: 12px;
        color: var(--gray-400);
        margin-top: 2px;
      }
      .sub-sep { color: var(--gray-300); }
      .mono {
        font-family: 'Courier New', monospace;
        font-size: 11.5px;
        letter-spacing: 0.3px;
      }
      .tag-disability {
        font-size: 10px;
        font-weight: 700;
        background: #fef3c7;
        color: #92400e;
        padding: 1px 7px;
        border-radius: 100px;
      }
      .member-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
        margin-left: auto;
      }
      .manage-link {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 12px;
        font-size: 12px;
        font-weight: 600;
        color: var(--gray-700);
        background: var(--white);
        border: 1.5px solid var(--gray-200);
        border-radius: 7px;
        text-decoration: none;
        white-space: nowrap;
        transition: background 0.15s, border-color 0.15s, color 0.15s;
      }
      .manage-link svg { width: 13px; height: 13px; }
      .manage-link:hover {
        background: var(--green-50);
        border-color: var(--green-700);
        color: var(--green-900);
      }
      @media (max-width: 500px) {
        .member-header { flex-wrap: wrap; row-gap: 10px; }
        .member-meta   { min-width: 0; flex: 1; }
        .member-right  { width: 100%; margin-left: 0; }
        .manage-link   { flex: 1; justify-content: center; }
      }

      /* ── Document card grid ── */
      .doc-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
        gap: 12px;
        padding: 16px 20px 20px;
      }
      @media (max-width: 500px) {
        .doc-grid      { grid-template-columns: 1fr; padding: 12px 14px 16px; }
        .member-header { padding: 12px 14px; }
      }

      /* ── Document card ── */
      .doc-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 13px 14px;
        border-radius: 9px;
        border: 1.5px solid var(--gray-200);
        background: var(--gray-50);
        transition: box-shadow 0.15s;
      }
      .doc-card--ok      { border-color: #bbf7d0; background: #f0fdf4; }
      .doc-card--missing { border-style: dashed; }
      .doc-card:hover    { box-shadow: 0 2px 10px rgba(0,0,0,0.07); }

      /* Icon wrapper */
      .doc-card__icon {
        position: relative;
        width: 40px; height: 40px;
        border-radius: 9px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      }
      .doc-card__icon svg { width: 20px; height: 20px; }
      .icon-img   { background: #eff6ff; color: #3b82f6; }
      .icon-pdf   { background: #fef2f2; color: #ef4444; }
      .icon-empty { background: var(--gray-100); color: var(--gray-300); }

      .doc-ext-badge {
        position: absolute;
        bottom: -4px; right: -6px;
        font-size: 7.5px;
        font-weight: 800;
        letter-spacing: 0.2px;
        background: var(--white);
        border: 1px solid var(--gray-200);
        border-radius: 3px;
        padding: 0 3px;
        color: var(--gray-500);
        line-height: 1.7;
      }

      .doc-card__body { flex: 1; min-width: 0; }
      .doc-card__label {
        font-size: 12.5px;
        font-weight: 700;
        color: var(--gray-800);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .doc-card__status {
        display: flex;
        align-items: center;
        gap: 5px;
        margin-top: 3px;
      }
      .dot {
        width: 7px; height: 7px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .dot--green  { background: var(--green-500); }
      .dot--red    { background: #ef4444; }
      .status-green { font-size: 11.5px; font-weight: 600; color: var(--green-700); }
      .status-red   { font-size: 11.5px; font-weight: 600; color: #dc2626; }

      .doc-card__action { flex-shrink: 0; }
      .btn-view {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 5px 10px;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--green-800);
        background: var(--green-50);
        border: 1.5px solid #bbf7d0;
        border-radius: 6px;
        text-decoration: none;
        white-space: nowrap;
        transition: background 0.15s, border-color 0.15s;
      }
      .btn-view svg { width: 12px; height: 12px; }
      .btn-view:hover { background: var(--green-100); border-color: var(--green-700); }
      .btn-missing { color: var(--gray-300); font-size: 14px; }

      /* ── Empty state ── */
      .empty-state {
        text-align: center;
        padding: 56px 24px;
        background: var(--white);
        border: 1px solid var(--gray-200);
        border-radius: var(--radius);
      }
      .empty-icon {
        width: 64px; height: 64px;
        background: var(--green-50);
        border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        margin: 0 auto 16px;
      }
      .empty-icon svg { width: 30px; height: 30px; color: var(--green-700); }
      .empty-state h3 {
        font-size: 16px; font-weight: 700;
        color: var(--gray-900); margin-bottom: 6px;
      }
      .empty-state p {
        font-size: 13px; color: var(--gray-500); margin-bottom: 20px;
      }
    </style>`

  // ── Final assembly ─────────────────────────────────────────────────────────
  const content = `
    <div class="page-header">
      <h1>My Documents</h1>
      <p>All identity and eligibility documents uploaded for your household members.</p>
    </div>

    ${members.length > 0 ? summaryHtml : ''}
    ${alertHtml}
    ${members.length === 0 ? emptyHtml : memberSections}

    ${css}
  `

  return dashboardLayout({
    title: 'Documents',
    userName,
    userEmail,
    navItems: buildNavItems('documents'),
    content,
  })
}
