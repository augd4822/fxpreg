import { esc } from '../lib/utils'
import { dashboardLayout } from './dashboard-layout'
import { buildNavItems } from '../lib/nav'
import { visibleSteps, stepPosition, type AccountType, type KycStepKey } from '../lib/kyc'

const DEFAULT_ICON = `<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>`

function wrapIcon(inner: string): string {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`
}

// ── Form field helpers ──────────────────────────────────────────────────────

export interface FieldOpts {
  id: string
  label: string
  value?: string | null
  type?: string
  placeholder?: string
  required?: boolean
  maxlength?: number
  inputmode?: string
  max?: string
  autocomplete?: string
  span?: boolean
  icon?: string
  readonly?: boolean
}

export function field(o: FieldOpts): string {
  const req = o.required ? ' <span class="req">*</span>' : ''
  return `
    <div class="field${o.span ? ' span-2' : ''}">
      <label for="${o.id}">${o.label}${req}</label>
      <div class="field-wrap">
        ${wrapIcon(o.icon ?? DEFAULT_ICON)}
        <input type="${o.type ?? 'text'}" id="${o.id}" value="${esc(o.value)}"
          ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ''}
          ${o.required ? 'required' : ''}
          ${o.readonly ? 'readonly' : ''}
          ${o.maxlength ? `maxlength="${o.maxlength}"` : ''}
          ${o.inputmode ? `inputmode="${o.inputmode}"` : ''}
          ${o.max ? `max="${esc(o.max)}"` : ''}
          ${o.autocomplete ? `autocomplete="${o.autocomplete}"` : ''} />
      </div>
    </div>`
}

export interface SelectOpts {
  id: string
  label: string
  value?: string | null
  options: { value: string; label: string }[]
  required?: boolean
  placeholder?: string
  span?: boolean
  icon?: string
}

export function select(o: SelectOpts): string {
  const req = o.required ? ' <span class="req">*</span>' : ''
  const placeholder = o.placeholder ?? 'Select…'
  const opts = [`<option value="">${esc(placeholder)}</option>`]
    .concat(
      o.options.map(
        (op) => `<option value="${esc(op.value)}"${(o.value ?? '') === op.value ? ' selected' : ''}>${esc(op.label)}</option>`
      )
    )
    .join('')
  return `
    <div class="field${o.span ? ' span-2' : ''}">
      <label for="${o.id}">${o.label}${req}</label>
      <div class="field-wrap select-wrap">
        ${wrapIcon(o.icon ?? DEFAULT_ICON)}
        <select id="${o.id}" ${o.required ? 'required' : ''}>${opts}</select>
      </div>
    </div>`
}

export function textarea(o: { id: string; label: string; value?: string | null; placeholder?: string; required?: boolean; span?: boolean }): string {
  const req = o.required ? ' <span class="req">*</span>' : ''
  return `
    <div class="field${o.span ? ' span-2' : ''}">
      <label for="${o.id}">${o.label}${req}</label>
      <textarea id="${o.id}" class="kyc-ta" rows="2"
        ${o.placeholder ? `placeholder="${esc(o.placeholder)}"` : ''}
        ${o.required ? 'required' : ''}>${esc(o.value)}</textarea>
    </div>`
}

export function card(header: { title: string; sub?: string; icon?: string }, inner: string): string {
  return `
    <div class="card">
      <div class="card-header">
        <div class="card-header-icon">${wrapIcon(header.icon ?? DEFAULT_ICON)}</div>
        <div class="card-header-text">
          <h3>${esc(header.title)}</h3>
          ${header.sub ? `<p>${header.sub}</p>` : ''}
        </div>
      </div>
      ${inner}
    </div>`
}

// ── Page shell ──────────────────────────────────────────────────────────────

export interface KycShellOpts {
  user: { name: string; email: string }
  accountType: AccountType | null
  activeKey: KycStepKey
  title: string
  subtitle: string
  body: string
  script?: string
  doneKeys?: KycStepKey[]
  statusBadge?: string
  locked?: boolean
}

export function kycShell(o: KycShellOpts): string {
  const steps = visibleSteps(o.accountType)
  const { index, total } = stepPosition(o.activeKey, o.accountType)
  const done = new Set(o.doneKeys ?? [])
  const locked = !!o.locked

  const lockedBanner = locked
    ? `<div class="alert alert-info kyc-locked-banner">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
        <div><strong>Application submitted.</strong> Your details are locked for compliance review and can no longer be edited.</div>
      </div>`
    : ''

  const lockScript = locked
    ? `<script>(function(){
        var root=document.querySelector('.main-content');if(!root)return;
        root.querySelectorAll('input,select,textarea,button').forEach(function(el){el.disabled=true;el.onclick=null;});
        root.querySelectorAll('.kyc-choice,.kyc-check,.doc-upload-btn').forEach(function(el){el.style.pointerEvents='none';el.style.opacity='0.7';});
      })();</script>`
    : ''

  const stepperDots = steps
    .map((s, i) => {
      const isActive = s.key === o.activeKey
      const isDone = done.has(s.key) && !isActive
      const cls = isActive ? 'kyc-dot active' : isDone ? 'kyc-dot done' : 'kyc-dot'
      const inner = isDone ? '✓' : String(i + 1)
      const line = i < steps.length - 1 ? `<span class="kyc-line${isDone ? ' done' : ''}"></span>` : ''
      return `<span class="${cls}" title="${esc(s.label)}">${inner}</span>${line}`
    })
    .join('')

  const content = `
    <div class="page-header">
      <div class="kyc-head-row">
        <h1>${esc(o.title)}</h1>
        <span class="kyc-step-chip">Step ${index} of ${total}${o.statusBadge ? ` · ${o.statusBadge}` : ''}</span>
      </div>
      <p>${o.subtitle}</p>
    </div>

    <div class="kyc-stepper">${stepperDots}</div>

    ${lockedBanner}

    <div id="kyc-alert" class="alert alert-error" style="display:none;"></div>

    ${o.body}

    <style>
      .kyc-head-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .kyc-step-chip{font-size:11px;font-weight:700;color:var(--green-800);background:var(--green-50);
        border:1px solid var(--green-100);padding:4px 10px;border-radius:100px;white-space:nowrap}
      .alert-info{background:#eff6ff;color:#1e40af;border:1px solid #bfdbfe}
      .kyc-locked-banner{margin-bottom:16px}
      .kyc-stepper{display:flex;align-items:center;margin-bottom:20px;overflow-x:auto;padding-bottom:4px}
      .kyc-dot{flex-shrink:0;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;
        justify-content:center;font-size:11px;font-weight:700;background:var(--gray-200);color:var(--gray-500)}
      .kyc-dot.active{background:var(--green-900);color:#fff}
      .kyc-dot.done{background:var(--green-700);color:#fff}
      .kyc-line{flex:1;min-width:14px;height:2px;background:var(--gray-200);margin:0 4px}
      .kyc-line.done{background:var(--green-700)}
      .kyc-ta{width:100%;padding:10px 12px;border:1.5px solid var(--gray-200);border-radius:8px;
        font-family:var(--font-body);font-size:14px;color:var(--gray-900);background:var(--gray-50);
        outline:none;resize:vertical;transition:border-color .15s,background .15s}
      .kyc-ta:focus{border-color:var(--green-700);background:#fff;box-shadow:0 0 0 3px rgba(21,128,61,0.09)}
      .section-nav{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:4px}
      .kyc-check{display:flex;align-items:flex-start;gap:10px;padding:12px 14px;border:1.5px solid var(--gray-200);
        border-radius:8px;background:var(--gray-50);cursor:pointer;font-size:12.5px;color:var(--gray-700);margin-bottom:10px}
      .kyc-check input{width:16px;height:16px;margin-top:1px;flex-shrink:0;accent-color:var(--green-700)}
      .kyc-choice-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      @media(max-width:560px){.kyc-choice-grid{grid-template-columns:1fr}}
      .kyc-choice{position:relative;border:1.5px solid var(--gray-200);border-radius:10px;padding:16px;cursor:pointer;
        background:var(--gray-50);transition:border-color .15s,background .15s}
      .kyc-choice:hover{border-color:var(--green-700)}
      .kyc-choice input{position:absolute;opacity:0}
      .kyc-choice-title{font-size:14px;font-weight:700;color:var(--gray-900)}
      .kyc-choice-desc{font-size:11.5px;color:var(--gray-500);margin-top:3px}
      .kyc-choice.selected{border-color:var(--green-700);background:var(--green-50);box-shadow:0 0 0 3px rgba(21,128,61,0.08)}
      .summary-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px 18px}
      @media(max-width:560px){.summary-grid{grid-template-columns:1fr}}
      .summary-item{display:flex;flex-direction:column;gap:2px}
      .summary-item .k{font-size:10.5px;font-weight:600;color:var(--gray-400);text-transform:uppercase;letter-spacing:.4px}
      .summary-item .v{font-size:13px;color:var(--gray-900);word-break:break-word}
    </style>

    <script>
      window.KYC = window.KYC || {
        gv:function(id){var e=document.getElementById(id);return e?e.value.trim():''},
        cv:function(id){var e=document.getElementById(id);return e&&e.checked?1:0},
        alert:function(msg,type){var a=document.getElementById('kyc-alert');if(!a)return;
          a.className='alert alert-'+(type||'error');a.textContent=msg;a.style.display='flex';
          window.scrollTo({top:0,behavior:'smooth'});},
        clear:function(){var a=document.getElementById('kyc-alert');if(a)a.style.display='none';},
        loading:function(id,on){var b=document.getElementById(id);if(!b)return;b.disabled=on;
          if(on){b._t=b.textContent;b.textContent='Saving…';}else if(b._t){b.textContent=b._t;}},
        post:async function(url,data){
          var r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
          var j=await r.json().catch(function(){return {}});
          if(!r.ok||!j.success)throw new Error(j.error||'Save failed. Please try again.');
          return j;},
        saveForm:async function(url,ids,btnId){
          this.clear();this.loading(btnId,true);
          try{var d={};ids.forEach(function(id){d[id]=KYC.gv(id);});var j=await this.post(url,d);location.href=j.next;}
          catch(e){this.alert(e.message);this.loading(btnId,false);}
        }
      };
    </script>
    ${o.script ? `<script>${o.script}</script>` : ''}
    ${lockScript}
  `

  return dashboardLayout({
    title: o.title,
    userName: o.user.name,
    userEmail: o.user.email,
    navItems: buildNavItems(o.activeKey, o.accountType),
    content,
  })
}

// Standard back / continue footer for a step.
export function sectionNav(prevHref: string | null, continueLabel: string, onClick: string, btnId = 'kyc-save-btn'): string {
  const back = prevHref
    ? `<a href="${prevHref}" class="btn-secondary" style="text-decoration:none;display:inline-flex;align-items:center;">← Back</a>`
    : '<span></span>'
  return `
    <div class="section-nav">
      ${back}
      <button type="button" class="btn-primary" id="${btnId}" onclick="${onClick}">${continueLabel}</button>
    </div>`
}
