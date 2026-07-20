import { buildNavItems } from '../lib/nav'
import { dashboardLayout } from './dashboard-layout'
import { esc } from '../lib/utils'

interface FamilyInfoTemplateOptions {
  userName: string
  userEmail: string
  members: {
    id: string
    name: string
    nationalid: string
    date_of_birth: string | null
    gender: string | null
    personal_complete: number
    address_complete: number
    bank_complete: number
    docs_complete: number
  }[]
  success?: string
  error?: string
}

export function familyInfoTemplate(opts: FamilyInfoTemplateOptions): string {
  const { userName, userEmail, members, success, error } = opts

  const alertHtml = success
    ? `<div class="alert alert-success" style="margin-bottom:20px;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
        </svg>
        <span>${success}</span>
      </div>`
    : error
    ? `<div class="alert alert-warning" style="margin-bottom:20px;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span>${error}</span>
      </div>`
    : ''

  const emptyState = `
    <div class="empty-state">
      <div class="empty-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      </div>
      <h3>No family dependant added yet</h3>
      <p>Add beneficiaries to manage their accounts and payment services.</p>
      <a href="/add-member" class="btn-primary" style="display:inline-block;text-decoration:none;padding:0 24px;line-height:46px;">
        + Add Member
      </a>
    </div>`

  const memberRows = members.map(m => {
    const allComplete = m.personal_complete && m.address_complete && m.bank_complete && m.docs_complete
    const completedCount = (m.personal_complete ? 1 : 0) + (m.address_complete ? 1 : 0) +
                           (m.bank_complete ? 1 : 0) + (m.docs_complete ? 1 : 0)

    const statusBadge = allComplete
      ? `<span class="badge badge-green">Complete</span>`
      : `<span class="badge badge-gold">${completedCount}/4 Done</span>`

    const dob = m.date_of_birth
      ? new Date(m.date_of_birth).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })
      : '—'

    return `
      <tr>
        <td>
          <div class="member-name">${esc(m.name)}</div>
        </td>
        <td class="hide-mobile">
          <span class="cnic-text">${esc(m.nationalid)}</span>
        </td>
        <td class="hide-mobile">${dob}</td>
        <td>${statusBadge}</td>
        <td>
          <div class="action-btns">
            <a href="/add-member?id=${esc(m.id)}" class="action-btn action-btn-edit" title="Edit member">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
              </svg>
            </a>
            <form method="POST" action="/family-info/delete" class="delete-form" onsubmit="return confirmDelete('${esc(m.name)}')">
              <input type="hidden" name="member_id" value="${esc(m.id)}" />
              <button type="submit" class="action-btn action-btn-delete" title="Delete member">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  <path d="M10 11v6"/><path d="M14 11v6"/>
                  <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                </svg>
              </button>
            </form>
          </div>
        </td>
      </tr>`
  }).join('')

  const tableHtml = members.length === 0 ? emptyState : `
    <div class="card" style="padding:0;overflow:hidden;">
      <div class="table-wrap">
        <table class="members-table">
          <thead>
            <tr>
              <th>Name</th>
              <th class="hide-mobile">National ID</th>
              <th class="hide-mobile">Date of Birth</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${memberRows}
          </tbody>
        </table>
      </div>
    </div>

    <div style="margin-top:16px;">
      <a href="/add-member" class="btn-primary" style="display:inline-block;text-decoration:none;padding:0 24px;line-height:46px;">
        + Add Member
      </a>
    </div>`

  const content = `
    <div class="page-header">
      <h1>Profile Information</h1>
      <p>Add beneficiaries to manage their accounts and payment services.</p>
    </div>

    ${alertHtml}
    ${tableHtml}

    <style>
      /* ── Table ── */
      .table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }

      .members-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13.5px;
      }
      .members-table thead tr {
        background: var(--gray-50);
        border-bottom: 2px solid var(--gray-200);
      }
      .members-table th {
        padding: 12px 16px;
        text-align: left;
        font-size: 11px;
        font-weight: 700;
        color: var(--gray-500);
        text-transform: uppercase;
        letter-spacing: 0.6px;
        white-space: nowrap;
      }
      .members-table td {
        padding: 14px 16px;
        color: var(--gray-700);
        border-bottom: 1px solid var(--gray-100);
        vertical-align: middle;
      }
      .members-table tbody tr:last-child td { border-bottom: none; }
      .members-table tbody tr:hover { background: var(--gray-50); }

      .member-name {
        font-weight: 600;
        color: var(--gray-900);
        font-size: 13.5px;
      }
      .cnic-text {
        font-family: 'Courier New', monospace;
        font-size: 12.5px;
        letter-spacing: 0.3px;
        color: var(--gray-600);
      }

      /* ── Action buttons ── */
      .action-btns { display: flex; align-items: center; gap: 6px; }

      .action-btn {
        width: 34px; height: 34px;
        border-radius: 7px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1.5px solid var(--gray-200);
        background: var(--white);
        cursor: pointer;
        transition: background 0.15s, border-color 0.15s, color 0.15s;
        text-decoration: none;
        padding: 0;
      }
      .action-btn svg { width: 14px; height: 14px; }

      .action-btn-edit { color: var(--green-700); }
      .action-btn-edit:hover { background: var(--green-50); border-color: var(--green-700); }

      .action-btn-delete { color: #ef4444; }
      .action-btn-delete:hover { background: #fef2f2; border-color: #ef4444; }

      .delete-form { display: inline; margin: 0; }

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
        font-size: 16px;
        font-weight: 700;
        color: var(--gray-900);
        margin-bottom: 6px;
      }
      .empty-state p {
        font-size: 13px;
        color: var(--gray-500);
        margin-bottom: 20px;
      }

      /* ── Mobile hide ── */
      @media (max-width: 600px) {
        .hide-mobile { display: none; }
      }
    </style>

    <script>
      function confirmDelete(name) {
        return confirm('Delete "' + name + '" from family members? This cannot be undone.')
      }
    </script>
  `

  return dashboardLayout({
    title: 'Profile Information',
    userName,
    userEmail,
    navItems: buildNavItems('family-info'),
    content,
  })
}
