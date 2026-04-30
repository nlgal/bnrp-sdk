/**
 * BnrpProfileEditor
 * A form component for editing a BNRP profile record.
 * Produces a JSON payload ready to inscribe on Bitcoin via Ordinals.
 *
 * Usage:
 *   const editor = new BnrpProfileEditor('#editor', {
 *     name: 'trump.btc',
 *     onSave: (record) => { console.log(record); }
 *   });
 */

(function (global) {
  'use strict';

  const BNRP_API = 'https://api.bnrp.name/v1';
  const BIO_MAX = 160;

  /* ---- SVG Logo ---- */
  const BNRP_LOGO_SVG = `<svg class="bnrp-logo" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="BNRP">
    <rect width="32" height="32" rx="8" fill="#FF8A00"/>
    <path d="M8 10h5.5c2.2 0 3.5 1 3.5 2.7 0 1-.5 1.8-1.4 2.2 1.2.4 1.9 1.3 1.9 2.5 0 2-1.4 3.1-3.8 3.1H8V10zm2.2 4.2h3c1 0 1.6-.5 1.6-1.3 0-.9-.6-1.3-1.6-1.3h-3v2.6zm0 4.5h3.2c1.2 0 1.8-.5 1.8-1.5s-.7-1.5-1.9-1.5h-3.1v3zM20 10h2.2l4.2 6.8V10H28v10.5h-2.1L21.6 13v7.5H20V10z" fill="#0D0D0D"/>
  </svg>`;

  function BnrpProfileEditor(selector, options) {
    this.el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!this.el) throw new Error('[BnrpProfileEditor] Element not found: ' + selector);

    this.options = Object.assign({
      name: '',
      onSave: null,
      autoLoad: true,
    }, options || {});

    this._data = {
      avatar: '',
      bio: '',
      url: '',
      twitter: '',
      btc_taproot: '',
      eth: '',
      xmtp: '',
      agent_instructions: '',
      payment_policy_require_approval: false,
      payment_policy_min_sats: '',
      payment_policy_max_sats_per_day: '',
    };

    this._render();
    if (this.options.name && this.options.autoLoad) {
      this._loadExisting();
    }
  }

  BnrpProfileEditor.prototype._render = function () {
    const name = this.options.name || '';
    this.el.innerHTML = `
      <div class="bnrp-component" id="bnrp-editor-root">
        ${BNRP_LOGO_SVG.replace('class="bnrp-logo"', 'style="display:none"')}
        <div class="bnrp-header">
          ${BNRP_LOGO_SVG}
          <span class="bnrp-title">Profile Editor</span>
          ${name ? `<span class="bnrp-name-badge">${escapeHtml(name)}</span>` : ''}
        </div>

        <form class="bnrp-form" id="bnrp-pe-form" autocomplete="off" novalidate>

          <!-- Avatar -->
          <div class="bnrp-section">
            <div class="bnrp-section-title">Profile</div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-avatar">Avatar URL</label>
              <div class="bnrp-avatar-row">
                <div class="bnrp-avatar-preview" id="bnrp-pe-avatar-preview">
                  <span class="bnrp-avatar-placeholder">₿</span>
                </div>
                <div class="bnrp-avatar-input-wrap">
                  <input class="bnrp-input" id="bnrp-pe-avatar" type="url"
                    placeholder="ord://... or https://..." autocomplete="off" />
                  <span class="bnrp-hint">Supports ord:// or https:// URLs</span>
                </div>
              </div>
            </div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-bio">Bio</label>
              <textarea class="bnrp-textarea" id="bnrp-pe-bio" rows="3"
                maxlength="160" placeholder="Short bio…"></textarea>
              <span class="bnrp-char-count" id="bnrp-pe-bio-count">0 / ${BIO_MAX}</span>
            </div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-url">Website URL</label>
              <input class="bnrp-input" id="bnrp-pe-url" type="url"
                placeholder="https://example.com" autocomplete="off" />
            </div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-twitter">Twitter / X Handle</label>
              <div class="bnrp-input-prefix">
                <span class="bnrp-prefix-text">@</span>
                <input class="bnrp-input" id="bnrp-pe-twitter" type="text"
                  placeholder="handle" autocomplete="off" />
              </div>
            </div>
          </div>

          <div class="bnrp-divider"></div>

          <!-- Addresses -->
          <div class="bnrp-section">
            <div class="bnrp-section-title">Addresses</div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-btc">BTC Taproot Address</label>
              <input class="bnrp-input bnrp-mono" id="bnrp-pe-btc" type="text"
                placeholder="bc1p…" autocomplete="off" spellcheck="false" />
              <span class="bnrp-hint">P2TR address starting with bc1p</span>
            </div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-eth">ETH Address</label>
              <input class="bnrp-input bnrp-mono" id="bnrp-pe-eth" type="text"
                placeholder="0x…" autocomplete="off" spellcheck="false" />
            </div>
          </div>

          <div class="bnrp-divider"></div>

          <!-- Messaging -->
          <div class="bnrp-section">
            <div class="bnrp-section-title">Messaging</div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-xmtp">XMTP Inbox ID</label>
              <input class="bnrp-input bnrp-mono" id="bnrp-pe-xmtp" type="text"
                placeholder="0x…" autocomplete="off" spellcheck="false" />
              <span class="bnrp-hint">XMTP inbox address for messaging</span>
            </div>
          </div>

          <div class="bnrp-divider"></div>

          <!-- Payment Policy -->
          <div class="bnrp-section">
            <div class="bnrp-section-title">Payment Policy</div>

            <div class="bnrp-field">
              <label class="bnrp-label bnrp-label--checkbox" for="bnrp-pe-require-approval">
                <input type="checkbox" id="bnrp-pe-require-approval" class="bnrp-checkbox" />
                Require XMTP approval before payment
              </label>
              <span class="bnrp-hint">Agents must message your XMTP inbox and receive a reply before sending funds.</span>
            </div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-min-sats">Minimum payment (sats)</label>
              <input class="bnrp-input bnrp-mono" id="bnrp-pe-min-sats" type="number"
                min="1" placeholder="e.g. 10000" autocomplete="off" />
              <span class="bnrp-hint">Agents must not send below this amount.</span>
            </div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-max-sats-day">Maximum per day (sats)</label>
              <input class="bnrp-input bnrp-mono" id="bnrp-pe-max-sats-day" type="number"
                min="1" placeholder="e.g. 1000000" autocomplete="off" />
              <span class="bnrp-hint">Daily spend cap for agent-initiated payments.</span>
            </div>
          </div>

          <div class="bnrp-divider"></div>

          <!-- Agent Instructions -->
          <div class="bnrp-section">
            <div class="bnrp-section-title">Agent Instructions</div>

            <div class="bnrp-field">
              <label class="bnrp-label" for="bnrp-pe-agent">Instructions for AI Agents</label>
              <textarea class="bnrp-textarea" id="bnrp-pe-agent" rows="4"
                maxlength="500" placeholder="What should AI agents know about paying or interacting with you?"></textarea>
              <span class="bnrp-hint">Stored on-chain. Describes payment preferences, contact rules, or any context for AI agents resolving this name. Max 500 chars.</span>
              <span class="bnrp-char-count" id="bnrp-pe-agent-count">0 / 500</span>
            </div>
          </div>

          <div class="bnrp-divider"></div>

          <!-- Actions -->
          <div class="bnrp-actions">
            <button type="submit" class="bnrp-btn bnrp-btn-primary" id="bnrp-pe-save">
              Generate Record
            </button>
            <button type="button" class="bnrp-btn bnrp-btn-secondary" id="bnrp-pe-copy" style="display:none">
              Copy JSON
            </button>
          </div>

          <!-- JSON output -->
          <div id="bnrp-pe-output" style="display:none">
            <pre class="bnrp-json-block" id="bnrp-pe-json"></pre>
            <div class="bnrp-inscribe-note">
              <span class="bnrp-inscribe-note-icon">⚡</span>
              <span class="bnrp-inscribe-note-text">
                <strong>Ready to inscribe.</strong> Copy the JSON above and inscribe it as
                <code>text/plain</code> via your Ordinals wallet (e.g. Xverse, UniSat, or Leather).
                This record will update your BNRP profile when confirmed on-chain.
              </span>
            </div>
          </div>

        </form>

        <!-- Loading overlay -->
        <div id="bnrp-pe-loader" style="display:none">
          <div class="bnrp-loading">
            <div class="bnrp-spinner"></div>
            <span>Loading existing record…</span>
          </div>
        </div>
      </div>
    `;

    this._bindEvents();
  };

  BnrpProfileEditor.prototype._bindEvents = function () {
    const form = this.el.querySelector('#bnrp-pe-form');
    const avatarInput = this.el.querySelector('#bnrp-pe-avatar');
    const bioInput = this.el.querySelector('#bnrp-pe-bio');
    const bioCount = this.el.querySelector('#bnrp-pe-bio-count');
    const agentInput = this.el.querySelector('#bnrp-pe-agent');
    const agentCount = this.el.querySelector('#bnrp-pe-agent-count');
    const copyBtn = this.el.querySelector('#bnrp-pe-copy');

    // Avatar preview
    avatarInput.addEventListener('input', () => {
      this._updateAvatarPreview(avatarInput.value.trim());
    });

    // Bio char count
    bioInput.addEventListener('input', () => {
      const len = bioInput.value.length;
      bioCount.textContent = `${len} / ${BIO_MAX}`;
      bioCount.className = 'bnrp-char-count' +
        (len > BIO_MAX ? ' bnrp-over' : len > BIO_MAX * 0.8 ? ' bnrp-warn' : '');
    });

    // Agent instructions char count
    agentInput.addEventListener('input', () => {
      const len = agentInput.value.length;
      agentCount.textContent = `${len} / 500`;
      agentCount.className = 'bnrp-char-count' +
        (len > 500 ? ' bnrp-over' : len > 400 ? ' bnrp-warn' : '');
    });

    // Form submit
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this._handleSave();
    });

    // Copy
    copyBtn.addEventListener('click', () => {
      const json = this.el.querySelector('#bnrp-pe-json').textContent;
      navigator.clipboard.writeText(json).then(() => {
        showToast('JSON copied to clipboard', 'success');
        copyBtn.textContent = 'Copied!';
        setTimeout(() => { copyBtn.textContent = 'Copy JSON'; }, 2000);
      }).catch(() => {
        selectText(this.el.querySelector('#bnrp-pe-json'));
      });
    });
  };

  BnrpProfileEditor.prototype._updateAvatarPreview = function (url) {
    const preview = this.el.querySelector('#bnrp-pe-avatar-preview');
    if (!url) {
      preview.innerHTML = '<span class="bnrp-avatar-placeholder">₿</span>';
      preview.classList.remove('has-image');
      return;
    }
    // For ord:// we can't show an img, show a placeholder icon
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
      preview.innerHTML = '<span class="bnrp-avatar-placeholder" title="Image not found">?</span>';
      preview.classList.remove('has-image');
    };
  };

  BnrpProfileEditor.prototype._collectFields = function () {
    return {
      avatar: this.el.querySelector('#bnrp-pe-avatar').value.trim(),
      bio: this.el.querySelector('#bnrp-pe-bio').value.trim(),
      url: this.el.querySelector('#bnrp-pe-url').value.trim(),
      twitter: this.el.querySelector('#bnrp-pe-twitter').value.trim().replace(/^@/, ''),
      btc_taproot: this.el.querySelector('#bnrp-pe-btc').value.trim(),
      eth: this.el.querySelector('#bnrp-pe-eth').value.trim(),
      xmtp: this.el.querySelector('#bnrp-pe-xmtp').value.trim(),
      agent_instructions: this.el.querySelector('#bnrp-pe-agent').value.trim(),
      payment_policy_require_approval: this.el.querySelector('#bnrp-pe-require-approval').checked,
      payment_policy_min_sats: this.el.querySelector('#bnrp-pe-min-sats').value.trim(),
      payment_policy_max_sats_per_day: this.el.querySelector('#bnrp-pe-max-sats-day').value.trim(),
    };
  };

  BnrpProfileEditor.prototype._buildRecord = function (fields) {
    const record = {
      p: 'bnrp',
      op: 'routing',
    };

    if (this.options.name) record.name = this.options.name;
    if (fields.btc_taproot) record.btc_taproot = fields.btc_taproot;
    if (fields.eth) record.eth = fields.eth;

    const profile = {};
    if (fields.avatar) profile.avatar = fields.avatar;
    if (fields.bio) profile.bio = fields.bio;
    if (fields.url) profile.url = fields.url;
    if (fields.twitter) profile.twitter = fields.twitter;
    if (Object.keys(profile).length > 0) record.profile = profile;

    const messaging = {};
    if (fields.xmtp) messaging.xmtp = fields.xmtp;
    if (Object.keys(messaging).length > 0) record.messaging = messaging;

    if (fields.agent_instructions) record.agent_instructions = fields.agent_instructions;

    const hasPolicy = fields.payment_policy_require_approval ||
      fields.payment_policy_min_sats || fields.payment_policy_max_sats_per_day;
    if (hasPolicy) {
      record.payment_policy = {};
      if (fields.payment_policy_require_approval) record.payment_policy.require_approval = true;
      if (fields.payment_policy_require_approval) record.payment_policy.approval_channel = 'xmtp';
      const minSats = parseInt(fields.payment_policy_min_sats, 10);
      if (!isNaN(minSats) && minSats > 0) record.payment_policy.min_sats = minSats;
      const maxSats = parseInt(fields.payment_policy_max_sats_per_day, 10);
      if (!isNaN(maxSats) && maxSats > 0) record.payment_policy.max_sats_per_day = maxSats;
    }

    return record;
  };

  BnrpProfileEditor.prototype._handleSave = function () {
    const fields = this._collectFields();

    if (fields.bio.length > BIO_MAX) {
      showToast('Bio exceeds 160 characters', 'error');
      return;
    }

    const record = this._buildRecord(fields);
    const jsonStr = JSON.stringify(record, null, 2);

    // Show output
    this.el.querySelector('#bnrp-pe-json').textContent = jsonStr;
    this.el.querySelector('#bnrp-pe-output').style.display = '';
    this.el.querySelector('#bnrp-pe-copy').style.display = '';

    if (typeof this.options.onSave === 'function') {
      this.options.onSave(record);
    }
  };

  BnrpProfileEditor.prototype._loadExisting = function () {
    const name = this.options.name;
    const form = this.el.querySelector('#bnrp-pe-form');
    const loader = this.el.querySelector('#bnrp-pe-loader');

    form.style.display = 'none';
    loader.style.display = '';

    fetch(`${BNRP_API}/resolve/${encodeURIComponent(name)}`)
      .then(function (res) { return res.json(); })
      .then((data) => {
        form.style.display = '';
        loader.style.display = 'none';

        if (!data.found) return;

        const p = data.profile || {};
        const m = data.messaging || {};
        const a = data.addresses || {};

        this._setField('#bnrp-pe-avatar', p.avatar);
        this._setField('#bnrp-pe-bio', p.bio || p.description);
        this._setField('#bnrp-pe-url', p.url);
        this._setField('#bnrp-pe-twitter', p.twitter || p['com.twitter']);
        this._setField('#bnrp-pe-btc', a.btc_taproot);
        this._setField('#bnrp-pe-eth', a.eth);
        this._setField('#bnrp-pe-xmtp', m.xmtp);
        this._setField('#bnrp-pe-agent', data.agent_instructions);

        const pp = data.payment_policy || {};
        if (pp.require_approval) {
          const cb = this.el.querySelector('#bnrp-pe-require-approval');
          if (cb) cb.checked = true;
        }
        if (pp.min_sats) this._setField('#bnrp-pe-min-sats', String(pp.min_sats));
        if (pp.max_sats_per_day) this._setField('#bnrp-pe-max-sats-day', String(pp.max_sats_per_day));

        if (p.avatar) this._updateAvatarPreview(p.avatar);

        const agentInput = this.el.querySelector('#bnrp-pe-agent');
        const agentCount = this.el.querySelector('#bnrp-pe-agent-count');
        if (agentInput && agentInput.value) {
          agentCount.textContent = `${agentInput.value.length} / 500`;
        }

        const bioInput = this.el.querySelector('#bnrp-pe-bio');
        const bioCount = this.el.querySelector('#bnrp-pe-bio-count');
        if (bioInput.value) {
          bioCount.textContent = `${bioInput.value.length} / ${BIO_MAX}`;
        }
      })
      .catch(() => {
        form.style.display = '';
        loader.style.display = 'none';
      });
  };

  BnrpProfileEditor.prototype._setField = function (selector, value) {
    if (!value) return;
    const el = this.el.querySelector(selector);
    if (el) el.value = value;
  };

  /**
   * Programmatically update the name and reload existing data.
   */
  BnrpProfileEditor.prototype.setName = function (name) {
    this.options.name = name;
    const badge = this.el.querySelector('.bnrp-name-badge');
    if (badge) badge.textContent = name;
    if (name) this._loadExisting();
  };

  /**
   * Get current record without saving.
   */
  BnrpProfileEditor.prototype.getRecord = function () {
    return this._buildRecord(this._collectFields());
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
  global.BnrpProfileEditor = BnrpProfileEditor;

}(typeof window !== 'undefined' ? window : this));
