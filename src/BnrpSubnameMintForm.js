/**
 * BnrpSubnameMintForm
 * A form for issuing subnames under a parent BNRP name.
 * Produces a JSON payload ready to inscribe on Bitcoin via Ordinals.
 *
 * Usage:
 *   const form = new BnrpSubnameMintForm('#mint', {
 *     parentName: 'monkes.btc',
 *     onMint: (subname, record) => { console.log(subname, record); }
 *   });
 */

(function (global) {
  'use strict';

  const BNRP_API = 'https://api.bnrp.name/v1';
  const BIO_MAX = 160;
  const LABEL_RE = /^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/;
  const VALID_TLDS = ['btc', 'sats', 'x', 'ord', 'xbt', 'gm', 'unisat', 'sat'];

  const LOGO_SVG = `<svg class="bnrp-logo" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="BNRP">
    <rect width="32" height="32" rx="8" fill="#FF8A00"/>
    <path d="M8 10h5.5c2.2 0 3.5 1 3.5 2.7 0 1-.5 1.8-1.4 2.2 1.2.4 1.9 1.3 1.9 2.5 0 2-1.4 3.1-3.8 3.1H8V10zm2.2 4.2h3c1 0 1.6-.5 1.6-1.3 0-.9-.6-1.3-1.6-1.3h-3v2.6zm0 4.5h3.2c1.2 0 1.8-.5 1.8-1.5s-.7-1.5-1.9-1.5h-3.1v3zM20 10h2.2l4.2 6.8V10H28v10.5h-2.1L21.6 13v7.5H20V10z" fill="#0D0D0D"/>
  </svg>`;

  function BnrpSubnameMintForm(selector, options) {
    this.el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!this.el) throw new Error('[BnrpSubnameMintForm] Element not found: ' + selector);

    this.options = Object.assign({
      parentName: '',
      onMint: null,
      showProfileFields: true,
    }, options || {});

    this._validateParentName();
    this._render();
    this._bindEvents();
  }

  BnrpSubnameMintForm.prototype._validateParentName = function () {
    const parent = this.options.parentName || '';
    if (!parent) return;
    const parts = parent.split('.');
    const tld = parts[parts.length - 1];
    if (!VALID_TLDS.includes(tld)) {
      console.warn('[BnrpSubnameMintForm] Unrecognized TLD in parentName:', tld,
        '— valid TLDs:', VALID_TLDS.join(', '));
    }
  };

  BnrpSubnameMintForm.prototype._render = function () {
    const parent = this.options.parentName || '';

    this.el.innerHTML = `
      <div class="bnrp-component" id="bnrp-smf-root">
        <div class="bnrp-header">
          ${LOGO_SVG}
          <span class="bnrp-title">Mint Subname</span>
          ${parent ? `<span class="bnrp-name-badge">${escapeHtml(parent)}</span>` : ''}
        </div>

        <form class="bnrp-form" id="bnrp-smf-form" autocomplete="off" novalidate>

          <!-- Sublabel -->
          <div class="bnrp-section">
            <div class="bnrp-section-title">Subname</div>

            <div class="bnrp-field">
              <label class="bnrp-label bnrp-label-required" for="bnrp-smf-label">Sublabel</label>
              <div class="bnrp-input-prefix">
                <input class="bnrp-input bnrp-mono" id="bnrp-smf-label" type="text"
                  placeholder="sublabel" autocomplete="off" spellcheck="false"
                  style="text-transform: lowercase;" />
                ${parent ? `<span class="bnrp-prefix-text">.${escapeHtml(parent)}</span>` : ''}
              </div>
              <span class="bnrp-hint">Alphanumeric and hyphens only. No spaces. Lowercase.</span>
              <span class="bnrp-error-msg" id="bnrp-smf-label-err" style="display:none"></span>
            </div>

            <!-- Preview pill -->
            <div id="bnrp-smf-preview-wrap" style="display:none">
              <div class="bnrp-preview-pill" id="bnrp-smf-preview">
                <span class="dot"></span>
                <span id="bnrp-smf-preview-text">sublabel${parent ? '.' + parent : ''}</span>
              </div>
            </div>
          </div>

          <div class="bnrp-divider"></div>

          <!-- Owner address -->
          <div class="bnrp-section">
            <div class="bnrp-section-title">Owner Address</div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-smf-btc">BTC Taproot Address</label>
              <input class="bnrp-input bnrp-mono" id="bnrp-smf-btc" type="text"
                placeholder="bc1p…" autocomplete="off" spellcheck="false" />
              <span class="bnrp-hint">Optional. Assigns ownership of the subname to this address.</span>
            </div>
          </div>

          ${this.options.showProfileFields ? `
          <div class="bnrp-divider"></div>

          <!-- Profile (optional) -->
          <div class="bnrp-section">
            <div class="bnrp-section-title">Profile (optional)</div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-smf-avatar">Avatar URL</label>
              <div class="bnrp-avatar-row">
                <div class="bnrp-avatar-preview" id="bnrp-smf-avatar-preview">
                  <span class="bnrp-avatar-placeholder">₿</span>
                </div>
                <div class="bnrp-avatar-input-wrap">
                  <input class="bnrp-input" id="bnrp-smf-avatar" type="url"
                    placeholder="ord:// or https://…" autocomplete="off" />
                </div>
              </div>
            </div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-smf-bio">Bio</label>
              <textarea class="bnrp-textarea" id="bnrp-smf-bio" rows="2"
                maxlength="160" placeholder="Short bio…"></textarea>
              <span class="bnrp-char-count" id="bnrp-smf-bio-count">0 / ${BIO_MAX}</span>
            </div>
          </div>
          ` : ''}

          <div class="bnrp-divider"></div>

          <!-- Actions -->
          <div class="bnrp-actions">
            <button type="submit" class="bnrp-btn bnrp-btn-primary" id="bnrp-smf-submit">
              Generate Subname Record
            </button>
            <button type="button" class="bnrp-btn bnrp-btn-secondary" id="bnrp-smf-copy" style="display:none">
              Copy JSON
            </button>
          </div>

          <!-- JSON output -->
          <div id="bnrp-smf-output" style="display:none">
            <pre class="bnrp-json-block" id="bnrp-smf-json"></pre>
            <div class="bnrp-inscribe-note">
              <span class="bnrp-inscribe-note-icon">⚡</span>
              <span class="bnrp-inscribe-note-text">
                <strong>Ready to inscribe.</strong> Inscribe this JSON as
                <code>text/plain</code> via your Ordinals wallet to register the subname
                on Bitcoin. The parent name owner must authorise subname issuance.
              </span>
            </div>
          </div>

        </form>
      </div>
    `;
  };

  BnrpSubnameMintForm.prototype._bindEvents = function () {
    const form = this.el.querySelector('#bnrp-smf-form');
    const labelInput = this.el.querySelector('#bnrp-smf-label');
    const labelErr = this.el.querySelector('#bnrp-smf-label-err');
    const previewWrap = this.el.querySelector('#bnrp-smf-preview-wrap');
    const previewText = this.el.querySelector('#bnrp-smf-preview-text');
    const avatarInput = this.el.querySelector('#bnrp-smf-avatar');
    const bioInput = this.el.querySelector('#bnrp-smf-bio');
    const bioCount = this.el.querySelector('#bnrp-smf-bio-count');
    const copyBtn = this.el.querySelector('#bnrp-smf-copy');
    const parent = this.options.parentName || '';

    // Label validation + preview
    labelInput.addEventListener('input', () => {
      const raw = labelInput.value.toLowerCase();
      labelInput.value = raw; // force lowercase

      if (!raw) {
        previewWrap.style.display = 'none';
        labelErr.style.display = 'none';
        return;
      }

      const valid = this._isValidLabel(raw);
      if (valid) {
        labelErr.style.display = 'none';
        previewText.textContent = raw + (parent ? '.' + parent : '');
        previewWrap.style.display = '';
      } else {
        labelErr.textContent = 'Invalid label: use only a–z, 0–9, hyphens. Cannot start or end with a hyphen.';
        labelErr.style.display = '';
        previewWrap.style.display = 'none';
      }
    });

    // Avatar preview
    if (avatarInput) {
      avatarInput.addEventListener('input', () => {
        this._updateAvatarPreview(avatarInput.value.trim());
      });
    }

    // Bio char count
    if (bioInput) {
      bioInput.addEventListener('input', () => {
        const len = bioInput.value.length;
        bioCount.textContent = `${len} / ${BIO_MAX}`;
        bioCount.className = 'bnrp-char-count' +
          (len > BIO_MAX ? ' bnrp-over' : len > BIO_MAX * 0.8 ? ' bnrp-warn' : '');
      });
    }

    // Submit
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this._handleSubmit();
    });

    // Copy
    copyBtn.addEventListener('click', () => {
      const json = this.el.querySelector('#bnrp-smf-json').textContent;
      navigator.clipboard.writeText(json).then(() => {
        showToast('JSON copied to clipboard', 'success');
        copyBtn.textContent = 'Copied!';
        setTimeout(() => { copyBtn.textContent = 'Copy JSON'; }, 2000);
      }).catch(() => {
        selectText(this.el.querySelector('#bnrp-smf-json'));
      });
    });
  };

  BnrpSubnameMintForm.prototype._isValidLabel = function (label) {
    if (!label) return false;
    if (label.length > 63) return false;
    return LABEL_RE.test(label);
  };

  BnrpSubnameMintForm.prototype._updateAvatarPreview = function (url) {
    const preview = this.el.querySelector('#bnrp-smf-avatar-preview');
    if (!preview) return;
    if (!url) {
      preview.innerHTML = '<span class="bnrp-avatar-placeholder">₿</span>';
      preview.classList.remove('has-image');
      return;
    }
    if (url.startsWith('ord://')) {
      preview.innerHTML = '<span class="bnrp-avatar-placeholder" title="Ordinal inscription">⬡</span>';
      preview.classList.add('has-image');
      return;
    }
    const img = document.createElement('img');
    img.src = url;
    img.alt = 'Avatar preview';
    img.onload = () => {
      preview.innerHTML = '';
      preview.appendChild(img);
      preview.classList.add('has-image');
    };
    img.onerror = () => {
      preview.innerHTML = '<span class="bnrp-avatar-placeholder">?</span>';
      preview.classList.remove('has-image');
    };
  };

  BnrpSubnameMintForm.prototype._handleSubmit = function () {
    const labelInput = this.el.querySelector('#bnrp-smf-label');
    const labelErr = this.el.querySelector('#bnrp-smf-label-err');
    const label = labelInput.value.trim().toLowerCase();
    const parent = this.options.parentName || '';

    if (!label) {
      labelErr.textContent = 'Sublabel is required.';
      labelErr.style.display = '';
      labelInput.focus();
      return;
    }

    if (!this._isValidLabel(label)) {
      labelErr.textContent = 'Invalid label: use only a–z, 0–9, hyphens. Cannot start or end with a hyphen.';
      labelErr.style.display = '';
      labelInput.focus();
      return;
    }

    labelErr.style.display = 'none';

    const subname = label + (parent ? '.' + parent : '');
    const btc = this.el.querySelector('#bnrp-smf-btc').value.trim();
    const avatarInput = this.el.querySelector('#bnrp-smf-avatar');
    const bioInput = this.el.querySelector('#bnrp-smf-bio');

    const record = {
      p: 'bnrp',
      op: 'subname',
      name: subname,
    };

    if (parent) record.parent = parent;
    if (btc) record.btc_taproot = btc;

    const profile = {};
    if (avatarInput && avatarInput.value.trim()) profile.avatar = avatarInput.value.trim();
    if (bioInput && bioInput.value.trim()) profile.bio = bioInput.value.trim();
    if (Object.keys(profile).length > 0) record.profile = profile;

    const jsonStr = JSON.stringify(record, null, 2);
    this.el.querySelector('#bnrp-smf-json').textContent = jsonStr;
    this.el.querySelector('#bnrp-smf-output').style.display = '';
    this.el.querySelector('#bnrp-smf-copy').style.display = '';

    if (typeof this.options.onMint === 'function') {
      this.options.onMint(subname, record);
    }
  };

  /**
   * Update the parent name after instantiation.
   */
  BnrpSubnameMintForm.prototype.setParentName = function (parentName) {
    this.options.parentName = parentName;
    const badge = this.el.querySelector('.bnrp-name-badge');
    if (badge) badge.textContent = parentName;
    this._render();
    this._bindEvents();
  };

  // ---- Helpers ----

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(message, type) {
    const existing = document.querySelector('.bnrp-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'bnrp-toast' + (type ? ' ' + type : '');
    const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
    toast.innerHTML = `<span>${icon}</span><span>${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'opacity 0.2s, transform 0.2s';
      setTimeout(() => toast.remove(), 200);
    }, 2500);
  }

  function selectText(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  // Expose globally
  global.BnrpSubnameMintForm = BnrpSubnameMintForm;

}(typeof window !== 'undefined' ? window : this));
