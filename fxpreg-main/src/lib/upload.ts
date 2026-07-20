export interface DocUploadCardOptions {
  cardId: string
  field: string
  label: string
  required?: boolean
  uploadedKey?: string | null | undefined
  style?: string
  accept?: string
  iconSvgInner?: string
}

export function docUploadCard(opts: DocUploadCardOptions): string {
  const { cardId, field, label, required = false, uploadedKey, style,
    accept = 'image/webp',
    iconSvgInner = `<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>`,
  } = opts

  const isUploaded = !!uploadedKey
  const reqSpan = required ? `<span class="req">*</span>` : ''
  const styleAttr = style ? ` style="${style}"` : ''

  return `
          <div class="doc-upload-card${isUploaded ? ' uploaded' : ''}" id="doc-${cardId}"${styleAttr}>
            <div class="doc-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                ${iconSvgInner}
              </svg>
            </div>
            <div class="doc-info">
              <div class="doc-label">${label} ${reqSpan}</div>
              <div class="doc-status" id="status-${cardId}">
                ${isUploaded
                  ? `<span class="doc-done">✓ Uploaded</span>`
                  : `<span class="doc-pending">Not uploaded</span>`}
              </div>
            </div>
            <label class="doc-upload-btn" for="file-${cardId}" id="label-${cardId}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              </svg>
              ${isUploaded ? 'Replace' : 'Upload'}
            </label>
            <input type="file" id="file-${cardId}" accept="${accept}"
                   style="display:none;" onchange="handleFileUpload(this,'${field}','${cardId}')" />
          </div>`
}

export function docUploadStyles(): string {
  return `
      .docs-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
      }
      @media (max-width: 560px) { .docs-grid { grid-template-columns: 1fr; } }

      .doc-upload-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 14px 16px;
        border: 1.5px solid var(--gray-200);
        border-radius: 8px;
        background: var(--gray-50);
        transition: border-color 0.15s;
      }
      .doc-upload-card.uploading { border-color: var(--gold); background: #fefce8; }
      .doc-upload-card.uploaded  { border-color: var(--green-700); background: var(--green-50); }

      .doc-icon {
        width: 36px; height: 36px;
        background: var(--white);
        border-radius: 8px;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0;
        border: 1px solid var(--gray-200);
      }
      .doc-icon svg { width: 18px; height: 18px; color: var(--gray-400); }

      .doc-info { flex: 1; min-width: 0; }
      .doc-label {
        font-size: 12.5px; font-weight: 600; color: var(--gray-700);
      }
      .doc-label .req { color: var(--red-500); margin-left: 2px; }
      .doc-status { font-size: 11px; margin-top: 2px; }
      .doc-done    { color: var(--green-700); font-weight: 600; }
      .doc-pending { color: var(--gray-400); }
      .doc-uploading { color: #a16207; font-weight: 600; }

      .doc-upload-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 7px 12px;
        background: var(--white);
        border: 1.5px solid var(--gray-200);
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        color: var(--gray-700);
        cursor: pointer;
        flex-shrink: 0;
        transition: background 0.15s, border-color 0.15s;
        white-space: nowrap;
      }
      .doc-upload-btn svg { width: 13px; height: 13px; }
      .doc-upload-btn:hover { background: var(--green-50); border-color: var(--green-700); color: var(--green-900); }`
}

export function docUploadScript(): string {
  return `
      async function handleFileUpload(input, field, cardId) {
        var file = input.files[0];
        if (!file) return;

        var card = document.getElementById('doc-' + cardId);
        var statusEl = document.getElementById('status-' + cardId);
        var labelEl = document.getElementById('label-' + cardId);

        if (file.size > 2 * 1024 * 1024) {
          if (statusEl) statusEl.innerHTML = '<span style="color:#ef4444;">File too large (max 2MB)</span>';
          input.value = '';
          return;
        }

        if (card) card.classList.add('uploading');
        if (statusEl) statusEl.innerHTML = '<span class="doc-uploading">⟳ Uploading…</span>';
        if (labelEl) labelEl.style.pointerEvents = 'none';

        try {
          var form = new FormData();
          form.append('file', file);
          form.append('field', field);

          var res = await fetch('/upload', { method: 'POST', body: form });
          var result = await res.json();

          if (!result.success) throw new Error(result.error || 'Upload failed');

          docKeys[field] = result.key;

          if (card) { card.classList.remove('uploading'); card.classList.add('uploaded'); }
          if (statusEl) statusEl.innerHTML = '<span class="doc-done">✓ Uploaded</span>';
          if (labelEl) { labelEl.textContent = 'Replace'; labelEl.style.pointerEvents = ''; }

        } catch(e) {
          if (card) card.classList.remove('uploading');
          if (statusEl) statusEl.innerHTML = '<span style="color:#ef4444;">✗ ' + e.message + '</span>';
          if (labelEl) labelEl.style.pointerEvents = '';
          input.value = '';
        }
      }`
}
