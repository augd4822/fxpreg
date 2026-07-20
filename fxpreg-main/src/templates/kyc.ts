import { esc } from '../lib/utils'
import {
  prevStep,
  requiredDocs,
  type AccountType,
  type KycStepKey,
  type KycProfile,
  type KybProfile,
  type BeneficialOwner,
  type KycBankAccount,
} from '../lib/kyc'
import { field, select, textarea, card, kycShell, sectionNav } from './kyc-ui'
import { docUploadCard, docUploadStyles, docUploadScript } from '../lib/upload'

// ── Option lists ─────────────────────────────────────────────────────────────

const EMPLOYMENT = ['Employed', 'Self-employed', 'Freelancer', 'Business owner', 'Student', 'Retired', 'Unemployed']
const ID_TYPES = [
  { value: 'ssn', label: 'SSN (US)' },
  { value: 'national_id', label: 'National ID' },
  { value: 'passport', label: 'Passport Number' },
]
const INCOME = ['Under $25,000', '$25,000 – $50,000', '$50,000 – $100,000', '$100,000 – $250,000', 'Over $250,000']
const SOURCE_OF_INCOME = ['Salary / Wages', 'Freelance income', 'Business revenue', 'Investments', 'Marketplace payouts', 'Other']
const ACCOUNT_PURPOSE = ['Freelance income', 'Business payments', 'Marketplace payouts', 'Receiving from clients', 'Personal use', 'Other']
const ENTITY_TYPES = ['LLC', 'Corporation', 'Sole Proprietorship', 'Partnership']
const BANK_ACCT_TYPES = ['Checking', 'Savings']

function opts(values: string[]) {
  return values.map((v) => ({ value: v, label: v }))
}

function prevHref(key: KycStepKey, at: AccountType | null): string | null {
  return prevStep(key, at)?.path ?? null
}

interface BaseArgs<T> {
  user: { name: string; email: string }
  accountType: AccountType | null
  data: T
  doneKeys: KycStepKey[]
  locked: boolean
}

// ── 1. About You ─────────────────────────────────────────────────────────────

export function aboutTemplate(a: BaseArgs<KycProfile | null>): string {
  const v = a.data ?? ({} as Partial<KycProfile>)
  const at = v.account_type ?? a.accountType
  const choice = (val: AccountType, title: string, desc: string) => `
    <label class="kyc-choice${at === val ? ' selected' : ''}" data-choice="${val}">
      <input type="radio" name="account_type" value="${val}"${at === val ? ' checked' : ''} />
      <div class="kyc-choice-title">${title}</div>
      <div class="kyc-choice-desc">${desc}</div>
    </label>`

  const body = `
    ${card({ title: 'Account Type', sub: 'This determines the rest of your registration — choose carefully.' }, `
      <div class="kyc-choice-grid">
        ${choice('individual', 'Individual', 'Personal account for freelancers & individuals')}
        ${choice('business', 'Business', 'Company account (adds KYB business verification)')}
      </div>
    `)}
    ${card({ title: 'About You', sub: 'Legal name & contact details of the account representative.' }, `
      <div class="form-grid">
        ${field({ id: 'first_name', label: 'Legal First Name', value: v.first_name, required: true, maxlength: 60 })}
        ${field({ id: 'middle_name', label: 'Middle Name', value: v.middle_name, maxlength: 60 })}
        ${field({ id: 'last_name', label: 'Last Name', value: v.last_name, required: true, maxlength: 60 })}
        ${field({ id: 'suffix', label: 'Suffix', value: v.suffix, placeholder: 'Jr., Sr., III', maxlength: 10 })}
        ${field({ id: 'date_of_birth', label: 'Date of Birth', value: v.date_of_birth, type: 'date', required: true, max: new Date().toISOString().split('T')[0] })}
        ${field({ id: 'email', label: 'Email Address', value: v.email, type: 'email', required: true, maxlength: 150 })}
        ${field({ id: 'mobile', label: 'Mobile Number', value: v.mobile, type: 'tel', required: true, placeholder: '+1 234 567 8900', maxlength: 20, inputmode: 'tel' })}
        ${field({ id: 'citizenship', label: 'Country of Citizenship', value: v.citizenship, required: true, maxlength: 60 })}
        ${select({ id: 'employment_status', label: 'Employment Status', value: v.employment_status, required: true, options: opts(EMPLOYMENT) })}
      </div>
    `)}
    ${sectionNav(null, 'Save & Continue →', 'saveAbout()')}`

  const script = `
    document.querySelectorAll('.kyc-choice').forEach(function(el){
      el.addEventListener('click',function(){
        document.querySelectorAll('.kyc-choice').forEach(function(c){c.classList.remove('selected');});
        el.classList.add('selected');
      });
    });
    function saveAbout(){
      KYC.clear();
      var sel=document.querySelector('input[name=account_type]:checked');
      if(!sel){KYC.alert('Please select an account type to continue.');return;}
      KYC.loading('kyc-save-btn',true);
      KYC.post('/kyc/account-representative/save',{
        account_type:sel.value,
        first_name:KYC.gv('first_name'), middle_name:KYC.gv('middle_name'),
        last_name:KYC.gv('last_name'), suffix:KYC.gv('suffix'),
        date_of_birth:KYC.gv('date_of_birth'), email:KYC.gv('email'),
        mobile:KYC.gv('mobile'), citizenship:KYC.gv('citizenship'),
        employment_status:KYC.gv('employment_status')
      }).then(function(j){location.href=j.next;})
        .catch(function(e){KYC.alert(e.message);KYC.loading('kyc-save-btn',false);});
    }`

  return kycShell({
    user: a.user, accountType: at, activeKey: 'account-representative',
    title: 'About You', subtitle: 'Tell us who is opening this account. Account Type is required first.',
    body, script, doneKeys: a.doneKeys, locked: a.locked,
  })
}

// ── 2. Verify Identity ───────────────────────────────────────────────────────

export function identityTemplate(a: BaseArgs<KycProfile | null>): string {
  const v = a.data ?? ({} as Partial<KycProfile>)
  const body = `
    ${card({ title: 'Verify Identity', sub: 'Individual (KYC) verification details.' }, `
      <div class="form-grid">
        ${select({ id: 'id_type', label: 'ID Type', value: v.id_type, required: true, options: ID_TYPES })}
        ${field({ id: 'id_number', label: 'ID / Document Number', value: v.id_number, required: true, maxlength: 40 })}
        ${field({ id: 'nationality', label: 'Nationality', value: v.nationality, required: true, maxlength: 60 })}
        ${field({ id: 'occupation', label: 'Occupation', value: v.occupation, required: true, maxlength: 80 })}
        ${select({ id: 'annual_income', label: 'Annual Income', value: v.annual_income, required: true, options: opts(INCOME) })}
        ${select({ id: 'source_of_income', label: 'Source of Income', value: v.source_of_income, required: true, options: opts(SOURCE_OF_INCOME) })}
        ${select({ id: 'account_purpose', label: 'Account Purpose', value: v.account_purpose, required: true, span: true, options: opts(ACCOUNT_PURPOSE) })}
      </div>
    `)}
    ${sectionNav(prevHref('verify-identity', a.accountType), 'Save & Continue →',
      "KYC.saveForm('/kyc/verify-identity/save',['id_type','id_number','nationality','occupation','annual_income','source_of_income','account_purpose'],'kyc-save-btn')")}`

  return kycShell({
    user: a.user, accountType: a.accountType, activeKey: 'verify-identity',
    title: 'Verify Identity', subtitle: 'Confirm your identity for KYC compliance.',
    body, doneKeys: a.doneKeys, locked: a.locked,
  })
}

// ── 3. Business Details (business only) ──────────────────────────────────────

export function businessTemplate(
  a: BaseArgs<{ kyb: KybProfile | null; owners: BeneficialOwner[] }>
): string {
  const v = a.data.kyb ?? ({} as Partial<KybProfile>)
  const owners = a.data.owners.length ? a.data.owners : [{ id: '', full_name: '', title: '', ownership: null } as BeneficialOwner]

  const ownerRow = (o: BeneficialOwner) => `
    <div class="bo-row form-grid" style="margin-bottom:10px;">
      ${field({ id: '', label: 'Owner Full Name', value: o.full_name, placeholder: 'Jane Doe' }).replace('id=""', 'data-bo="name"')}
      ${field({ id: '', label: 'Title', value: o.title, placeholder: 'Director' }).replace('id=""', 'data-bo="title"')}
      ${field({ id: '', label: 'Ownership %', value: o.ownership != null ? String(o.ownership) : '', inputmode: 'decimal', placeholder: '25' }).replace('id=""', 'data-bo="ownership"')}
    </div>`

  const body = `
    ${card({ title: 'Business Details', sub: 'Business (KYB) verification — only shown for business accounts.' }, `
      <div class="form-grid">
        ${field({ id: 'legal_business_name', label: 'Legal Business Name', value: v.legal_business_name, required: true, maxlength: 120 })}
        ${field({ id: 'dba_name', label: 'DBA (Doing Business As)', value: v.dba_name, maxlength: 120 })}
        ${field({ id: 'ein', label: 'EIN', value: v.ein, required: true, placeholder: '12-3456789', maxlength: 20 })}
        ${select({ id: 'entity_type', label: 'Entity Type', value: v.entity_type, required: true, options: opts(ENTITY_TYPES) })}
        ${field({ id: 'state_of_incorp', label: 'State of Incorporation', value: v.state_of_incorp, required: true, maxlength: 60 })}
        ${field({ id: 'business_website', label: 'Business Website', value: v.business_website, type: 'url', placeholder: 'https://', maxlength: 150 })}
      </div>
    `)}
    ${card({ title: 'Officer Details', sub: 'Primary officer of the business.' }, `
      <div class="form-grid">
        ${field({ id: 'officer_name', label: 'Officer Name', value: v.officer_name, required: true, maxlength: 100 })}
        ${field({ id: 'officer_title', label: 'Officer Title', value: v.officer_title, required: true, maxlength: 80 })}
        ${field({ id: 'officer_ownership', label: 'Ownership %', value: v.officer_ownership != null ? String(v.officer_ownership) : '', inputmode: 'decimal', placeholder: '100' })}
      </div>
    `)}
    ${card({ title: 'Beneficial Owners', sub: 'Anyone owning 25%+ — required for KYB compliance.' }, `
      <div id="bo-list">${owners.map(ownerRow).join('')}</div>
      <button type="button" class="btn-secondary" style="height:38px;padding:0 14px;font-size:12.5px;" onclick="addOwner()">+ Add Beneficial Owner</button>
    `)}
    ${sectionNav(prevHref('business-details', a.accountType), 'Save & Continue →', 'saveBusiness()')}`

  const script = `
    function ownerRowHtml(){
      var t=document.querySelector('.bo-row');
      var c=t.cloneNode(true);
      c.querySelectorAll('input').forEach(function(i){i.value='';});
      return c;
    }
    function addOwner(){ document.getElementById('bo-list').appendChild(ownerRowHtml()); }
    function collectOwners(){
      var rows=[];
      document.querySelectorAll('#bo-list .bo-row').forEach(function(r){
        var name=(r.querySelector('[data-bo=name]')||{}).value||'';
        var title=(r.querySelector('[data-bo=title]')||{}).value||'';
        var own=(r.querySelector('[data-bo=ownership]')||{}).value||'';
        name=name.trim();
        if(name)rows.push({full_name:name,title:title.trim(),ownership:own.trim()});
      });
      return rows;
    }
    function saveBusiness(){
      KYC.clear(); KYC.loading('kyc-save-btn',true);
      KYC.post('/kyc/business-details/save',{
        legal_business_name:KYC.gv('legal_business_name'), dba_name:KYC.gv('dba_name'),
        ein:KYC.gv('ein'), entity_type:KYC.gv('entity_type'),
        state_of_incorp:KYC.gv('state_of_incorp'), business_website:KYC.gv('business_website'),
        officer_name:KYC.gv('officer_name'), officer_title:KYC.gv('officer_title'),
        officer_ownership:KYC.gv('officer_ownership'), owners:collectOwners()
      }).then(function(j){location.href=j.next;})
        .catch(function(e){KYC.alert(e.message);KYC.loading('kyc-save-btn',false);});
    }`

  return kycShell({
    user: a.user, accountType: a.accountType, activeKey: 'business-details',
    title: 'Business Details', subtitle: 'Business & beneficial owner information for KYB.',
    body, script, doneKeys: a.doneKeys, locked: a.locked,
  })
}

// ── 4. Your Address ──────────────────────────────────────────────────────────

export function addressTemplate(a: BaseArgs<KycProfile | null>): string {
  const v = a.data ?? ({} as Partial<KycProfile>)
  const body = `
    ${card({ title: 'Your Address', sub: 'Residential (or registered business) address.' }, `
      <div class="form-grid">
        ${field({ id: 'street1', label: 'Street Address (Line 1)', value: v.street1, required: true, span: true, maxlength: 150 })}
        ${field({ id: 'street2', label: 'Street Address (Line 2)', value: v.street2, span: true, maxlength: 150 })}
        ${field({ id: 'city', label: 'City', value: v.city, required: true, maxlength: 80 })}
        ${field({ id: 'state', label: 'State / Province', value: v.state, required: true, maxlength: 80 })}
        ${field({ id: 'postal_code', label: 'ZIP / Postal Code', value: v.postal_code, required: true, maxlength: 20 })}
        ${field({ id: 'country', label: 'Country', value: v.country, required: true, maxlength: 60 })}
      </div>
    `)}
    ${sectionNav(prevHref('address-details', a.accountType), 'Save & Continue →',
      "KYC.saveForm('/kyc/address-details/save',['street1','street2','city','state','postal_code','country'],'kyc-save-btn')")}`

  return kycShell({
    user: a.user, accountType: a.accountType, activeKey: 'address-details',
    title: 'Your Address', subtitle: 'Where should we reach you?',
    body, doneKeys: a.doneKeys, locked: a.locked,
  })
}

// ── 5. Payout Bank ───────────────────────────────────────────────────────────

export function bankTemplate(a: BaseArgs<KycBankAccount | null>): string {
  const v = a.data ?? ({} as Partial<KycBankAccount>)
  const body = `
    ${card({ title: 'Payout Bank', sub: 'Where you receive your money. Use Routing / SWIFT-BIC / IBAN as applies to your country.' }, `
      <div class="form-grid">
        ${field({ id: 'bank_name', label: 'Bank Name', value: v.bank_name, required: true, maxlength: 120 })}
        ${select({ id: 'account_type', label: 'Account Type', value: v.account_type, required: true, options: opts(BANK_ACCT_TYPES) })}
        ${field({ id: 'account_holder', label: 'Account Holder Name', value: v.account_holder, required: true, maxlength: 120 })}
        ${field({ id: 'account_number', label: 'Account Number', value: v.account_number, required: true, maxlength: 40 })}
        ${field({ id: 'routing_swift', label: 'Routing / SWIFT-BIC / IBAN', value: v.routing_swift, required: true, maxlength: 40 })}
        ${textarea({ id: 'bank_address', label: 'Bank Address', value: v.bank_address, span: true })}
      </div>
    `)}
    ${sectionNav(prevHref('bank-account', a.accountType), 'Save & Continue →',
      "KYC.saveForm('/kyc/bank-account/save',['bank_name','account_type','account_holder','account_number','routing_swift','bank_address'],'kyc-save-btn')")}`

  return kycShell({
    user: a.user, accountType: a.accountType, activeKey: 'bank-account',
    title: 'Payout Bank', subtitle: 'Add the bank account for your payouts.',
    body, doneKeys: a.doneKeys, locked: a.locked,
  })
}

// ── 6. Secure Account ────────────────────────────────────────────────────────

export function secureTemplate(a: BaseArgs<KycProfile | null>): string {
  const v = a.data ?? ({} as Partial<KycProfile>)
  const check = (id: string, label: string, on: boolean) => `
    <label class="kyc-check">
      <input type="checkbox" id="${id}"${on ? ' checked' : ''} />
      <span>${label}</span>
    </label>`

  const body = `
    ${card({ title: 'Secure Your Account', sub: 'Add extra protection. Your login password was set during registration.' }, `
      ${check('two_fa_enabled', 'Enable Two-Factor Authentication (2FA) for logins', !!v.two_fa_enabled)}
      ${check('backup_codes_saved', 'I have generated and stored my backup recovery codes', !!v.backup_codes_saved)}
      <div class="form-grid" style="margin-top:6px;">
        ${field({ id: 'security_question', label: 'Security Question', value: v.security_question, required: true, span: true, placeholder: "e.g. What was your first school?" })}
        ${field({ id: 'security_answer', label: 'Answer', value: '', required: true, span: true, placeholder: 'Stored securely (hashed)' })}
      </div>
    `)}
    ${sectionNav(prevHref('secure-account', a.accountType), 'Save & Continue →', 'saveSecure()')}`

  const script = `
    function saveSecure(){
      KYC.clear(); KYC.loading('kyc-save-btn',true);
      KYC.post('/kyc/secure-account/save',{
        two_fa_enabled:KYC.cv('two_fa_enabled'),
        backup_codes_saved:KYC.cv('backup_codes_saved'),
        security_question:KYC.gv('security_question'),
        security_answer:KYC.gv('security_answer')
      }).then(function(j){location.href=j.next;})
        .catch(function(e){KYC.alert(e.message);KYC.loading('kyc-save-btn',false);});
    }`

  return kycShell({
    user: a.user, accountType: a.accountType, activeKey: 'secure-account',
    title: 'Secure Account', subtitle: 'Protect your account with 2FA and a security question.',
    body, script, doneKeys: a.doneKeys, locked: a.locked,
  })
}

// ── 7. Upload Docs ───────────────────────────────────────────────────────────

export function documentsTemplate(
  a: BaseArgs<{ keys: Record<string, string> }>
): string {
  const docs = requiredDocs(a.accountType)
  const cards = docs
    .map((d) =>
      docUploadCard({
        cardId: d.field,
        field: d.field,
        label: d.label,
        required: !d.businessOnly,
        uploadedKey: a.data.keys[d.field],
      })
    )
    .join('')

  const initKeys = JSON.stringify(
    docs.reduce<Record<string, string>>((acc, d) => {
      acc[d.field] = a.data.keys[d.field] ?? ''
      return acc
    }, {})
  )

  const body = `
    ${card({ title: 'Upload Documents', sub: 'WebP images only, max 2MB each.' }, `
      <div class="docs-grid">${cards}</div>
      <style>${docUploadStyles()}</style>
    `)}
    ${sectionNav(prevHref('documents', a.accountType), 'Save & Continue →', 'saveDocs()')}`

  const script = `
    var docKeys = ${initKeys};
    ${docUploadScript()}
    function saveDocs(){
      KYC.clear(); KYC.loading('kyc-save-btn',true);
      KYC.post('/kyc/documents/save',{keys:docKeys})
        .then(function(j){location.href=j.next;})
        .catch(function(e){KYC.alert(e.message);KYC.loading('kyc-save-btn',false);});
    }`

  return kycShell({
    user: a.user, accountType: a.accountType, activeKey: 'documents',
    title: 'Upload Docs', subtitle: 'Upload the documents required to verify your account.',
    body, script, doneKeys: a.doneKeys, locked: a.locked,
  })
}

// ── 8. Review & Submit ───────────────────────────────────────────────────────

export interface ReviewData {
  profile: KycProfile
  kyb: KybProfile | null
  owners: BeneficialOwner[]
  bank: KycBankAccount | null
  docTypes: string[]
}

function summaryItem(k: string, val: string | null | undefined): string {
  return `<div class="summary-item"><span class="k">${esc(k)}</span><span class="v">${esc(val && val.length ? val : '—')}</span></div>`
}

export function reviewTemplate(a: BaseArgs<ReviewData>): string {
  const p = a.data.profile
  const submitted = p.kyc_status !== 'draft'
  const statusLabel: Record<string, string> = {
    draft: 'Draft', pending: 'Pending', approved: 'Approved', needs_info: 'Needs Info',
  }

  const fullName = [p.first_name, p.middle_name, p.last_name, p.suffix].filter(Boolean).join(' ')

  const businessCard = a.accountType === 'business'
    ? card({ title: 'Business (KYB)', sub: `${a.data.owners.length} beneficial owner(s)` }, `
        <div class="summary-grid">
          ${summaryItem('Legal Name', a.data.kyb?.legal_business_name)}
          ${summaryItem('DBA', a.data.kyb?.dba_name)}
          ${summaryItem('EIN', a.data.kyb?.ein)}
          ${summaryItem('Entity Type', a.data.kyb?.entity_type)}
          ${summaryItem('State of Incorporation', a.data.kyb?.state_of_incorp)}
          ${summaryItem('Website', a.data.kyb?.business_website)}
        </div>`)
    : ''

  const body = `
    ${card({ title: 'Application Status', sub: 'Compliance & KYC status of your application.' }, `
      <div class="summary-grid">
        ${summaryItem('Account Type', a.accountType === 'business' ? 'Business' : 'Individual')}
        ${summaryItem('KYC Status', statusLabel[p.kyc_status] ?? p.kyc_status)}
        ${summaryItem('Compliance Check', submitted ? 'Submitted for review' : 'Not yet submitted')}
        ${summaryItem('Documents on File', String(a.data.docTypes.length))}
      </div>
    `)}
    ${card({ title: 'About You', sub: 'Account representative' }, `
      <div class="summary-grid">
        ${summaryItem('Full Name', fullName)}
        ${summaryItem('Date of Birth', p.date_of_birth)}
        ${summaryItem('Email', p.email)}
        ${summaryItem('Mobile', p.mobile)}
        ${summaryItem('Citizenship', p.citizenship)}
        ${summaryItem('Employment', p.employment_status)}
      </div>
    `)}
    ${card({ title: 'Verify Identity', sub: 'KYC details' }, `
      <div class="summary-grid">
        ${summaryItem('ID Type', p.id_type)}
        ${summaryItem('ID Number', p.id_number)}
        ${summaryItem('Nationality', p.nationality)}
        ${summaryItem('Occupation', p.occupation)}
        ${summaryItem('Annual Income', p.annual_income)}
        ${summaryItem('Account Purpose', p.account_purpose)}
      </div>
    `)}
    ${businessCard}
    ${card({ title: 'Address', sub: '' }, `
      <div class="summary-grid">
        ${summaryItem('Street', [p.street1, p.street2].filter(Boolean).join(', '))}
        ${summaryItem('City', p.city)}
        ${summaryItem('State/Province', p.state)}
        ${summaryItem('ZIP/Postal', p.postal_code)}
        ${summaryItem('Country', p.country)}
      </div>
    `)}
    ${card({ title: 'Payout Bank', sub: '' }, `
      <div class="summary-grid">
        ${summaryItem('Bank', a.data.bank?.bank_name)}
        ${summaryItem('Account Type', a.data.bank?.account_type)}
        ${summaryItem('Account Holder', a.data.bank?.account_holder)}
        ${summaryItem('Account Number', a.data.bank?.account_number)}
        ${summaryItem('Routing / SWIFT / IBAN', a.data.bank?.routing_swift)}
      </div>
    `)}
    ${card({ title: 'Terms & Submission', sub: '' }, `
      <label class="kyc-check">
        <input type="checkbox" id="terms_accepted"${p.terms_accepted ? ' checked' : ''}${submitted ? ' disabled' : ''} />
        <span>I confirm the information above is accurate and I accept the Terms &amp; Conditions and Privacy Policy.</span>
      </label>
    `)}
    ${sectionNav(
      prevHref('review', a.accountType),
      submitted ? 'Application Submitted' : 'Submit Application',
      submitted ? 'return false;' : 'submitApp()'
    )}`

  const script = submitted
    ? ''
    : `
    function submitApp(){
      KYC.clear();
      if(!document.getElementById('terms_accepted').checked){
        KYC.alert('Please accept the Terms & Conditions to submit.');return;
      }
      KYC.loading('kyc-save-btn',true);
      KYC.post('/kyc/review/submit',{terms_accepted:1})
        .then(function(){KYC.alert('Application submitted for review.','success');
          setTimeout(function(){location.href='/dashboard';},900);})
        .catch(function(e){KYC.alert(e.message);KYC.loading('kyc-save-btn',false);});
    }`

  return kycShell({
    user: a.user, accountType: a.accountType, activeKey: 'review',
    title: 'Review & Submit', subtitle: 'Review everything, then submit for compliance review.',
    body, script, doneKeys: a.doneKeys, locked: a.locked,
    statusBadge: statusLabel[p.kyc_status] ?? undefined,
  })
}
