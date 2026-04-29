/**
 * BnrpResolver
 * A lightweight display component that resolves and renders a BNRP name.
 * Fetches data from the BNRP API and displays profile, addresses, and messaging.
 *
 * Usage:
 *   new BnrpResolver('#resolve', { name: 'trump.btc' });
 */

(function (global) {
  'use strict';

  const BNRP_API = 'https://api.bnrp.name/v1';

  const LOGO_SVG = `<svg class="bnrp-logo" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="BNRP">
    <rect width="32" height="32" rx="8" fill="#FF8A00"/>
    <path d="M8 10h5.5c2.2 0 3.5 1 3.5 2.7 0 1-.5 1.8-1.4 2.2 1.2.4 1.9 1.3 1.9 2.5 0 2-1.4 3.1-3.8 3.1H8V10zm2.2 4.2h3c1 0 1.6-.5 1.6-1.3 0-.9-.6-1.3-1.6-1.3h-3v2.6zm0 4.5h3.2c1.2 0 1.8-.5 1.8-1.5s-.7-1.5-1.9-1.5h-3.1v3zM20 10h2.2l4.2 6.8V10H28v10.5h-2.1L21.6 13v7.5H20V10z" fill="#0D0D0D"/>
  </svg>`;

  const COPY_ICON = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="4" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.2"/>
    <path d="M3 9H2.5A1.5 1.5 0 011 7.5v-5A1.5 1.5 0 012.5 1h5A1.5 1.5 0 019 2.5V3" stroke="currentColor" stroke-width="1.2"/>
  </svg>`;

  function BnrpResolver(selector, options) {
    this.el = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!this.el) throw new Error('[BnrpResolver] Element not found: ' + selector);

    this.options = Object.assign({
      name: '',
      showAddresses: true,
      showMessaging: true,
    }, options || {});

    this._data = null;
    this._renderLoading();

    if (this.options.name) {
      this._resolve(this.options.name);
    } else {
      this._renderError('No name provided.');
    }
  }

  BnrpResolver.prototype._renderLoading = function () {
    this.el.innerHTML = `
      <div class="bnrp-resolver">
        <div class="bnrp-loading">
          <div class="bnrp-spinner"></div>
          <span>Resolving <span style="color: var(--bnrp-orange); font-family: var(--bnrp-font-mono)">${escapeHtml(this.options.name || '…')}</span></span>
        </div>
      </div>
    `;
  };

  BnrpResolver.prototype._renderError = function (message) {
    this.el.innerHTML = `
      <div class="bnrp-resolver">
        <div class="bnrp-not-found">
          <div class="bnrp-not-found-icon">⚠</div>
          <div class="bnrp-not-found-title">Error</div>
          <div class="bnrp-not-found-sub">${escapeHtml(message)}</div>
        </div>
      </div>
    `;
  };

  BnrpResolver.prototype._renderNotFound = function (name) {
    this.el.innerHTML = `
      <div class="bnrp-resolver">
        <div class="bnrp-header">
          ${LOGO_SVG}
          <span class="bnrp-title">Name Resolver</span>
        </div>
        <div class="bnrp-not-found">
          <div class="bnrp-not-found-icon">₿</div>
          <div class="bnrp-not-found-title">${escapeHtml(name)} not found</div>
          <div class="bnrp-not-found-sub">
            This name has not been registered on BNRP yet.
          </div>
        </div>
      </div>
    `;
  };

  BnrpResolver.prototype._resolve = function (name) {
    fetch(`${BNRP_API}/resolve/${encodeURIComponent(name)}`)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((data) => {
        this._data = data;
        if (!data.found) {
          this._renderNotFound(name);
        } else {
          this._renderFound(name, data);
        }
      })
      .catch((err) => {
        this._renderError('Could not resolve ' + name + '. ' + (err.message || ''));
      });
  };

  BnrpResolver.prototype._renderFound = function (name, data) {
    const p = data.profile || {};
    const a = data.addresses || {};
    const m = data.messaging || {};
    const owner = data.owner || '';

    // Avatar
    let avatarHtml;
    if (p.avatar) {
      if (p.avatar.startsWith('ord://')) {
        avatarHtml = `<div class="bnrp-resolver-avatar" title="Ordinal avatar"><span style="font-size:28px">⬡</span></div>`;
      } else {
        avatarHtml = `<div class="bnrp-resolver-avatar">
          <img src="${escapeAttr(p.avatar)}" alt="Avatar of ${escapeAttr(name)}"
            onerror="this.parentNode.innerHTML='<span style=\\'font-size:28px\\'>₿</span>'" />
        </div>`;
      }
    } else {
      avatarHtml = `<div class="bnrp-resolver-avatar"><span style="font-size:28px">₿</span></div>`;
    }

    // Owner
    const ownerDisplay = owner ? truncateAddr(owner) : '';

    // Social links
    const links = [];
    if (p.url) {
      links.push(`<a class="bnrp-resolver-link" href="${escapeAttr(p.url)}" target="_blank" rel="noopener noreferrer">
        <span>🌐</span> ${escapeHtml(p.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}
      </a>`);
    }
    if (p.twitter) {
      links.push(`<a class="bnrp-resolver-link" href="https://x.com/${escapeAttr(p.twitter)}" target="_blank" rel="noopener noreferrer">
        <span>𝕏</span> @${escapeHtml(p.twitter)}
      </a>`);
    }
    if (p.github) {
      links.push(`<a class="bnrp-resolver-link" href="https://github.com/${escapeAttr(p.github)}" target="_blank" rel="noopener noreferrer">
        <span>⌥</span> ${escapeHtml(p.github)}
      </a>`);
    }
    if (p.nostr) {
      links.push(`<a class="bnrp-resolver-link" href="https://njump.me/${escapeAttr(p.nostr)}" target="_blank" rel="noopener noreferrer">
        <span>⚡</span> Nostr
      </a>`);
    }

    // Addresses
    const addressRows = [];
    if (a.btc_taproot) {
      addressRows.push(this._addrRow('BTC', a.btc_taproot));
    }
    if (a.btc_segwit) {
      addressRows.push(this._addrRow('SegWit', a.btc_segwit));
    }
    if (a.eth) {
      addressRows.push(this._addrRow('ETH', a.eth));
    }

    // Messaging
    let messagingHtml = '';
    if (m.xmtp && this.options.showMessaging) {
      messagingHtml = `
        <div class="bnrp-messaging-row">
          <span class="bnrp-messaging-label">XMTP</span>
          <span class="bnrp-messaging-value">${escapeHtml(truncateAddr(m.xmtp))}</span>
          <button class="bnrp-copy-btn" title="Copy XMTP inbox ID" data-copy="${escapeAttr(m.xmtp)}">${COPY_ICON}</button>
        </div>
      `;
    }

    // Inscription link
    const inscriptionHtml = data.inscription_id ? `
      <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--bnrp-border);">
        <a class="bnrp-resolver-link"
          href="https://ordinals.com/inscription/${escapeAttr(data.inscription_id)}"
          target="_blank" rel="noopener noreferrer" style="font-size: 11px; color: var(--bnrp-text-dim)">
          View inscription ↗
        </a>
      </div>` : '';

    this.el.innerHTML = `
      <div class="bnrp-resolver">
        <div class="bnrp-header">
          ${LOGO_SVG}
          <span class="bnrp-title">Name Resolver</span>
          <span class="bnrp-badge bnrp-badge-found" style="margin-left: auto">Found</span>
        </div>

        <div class="bnrp-resolver-profile">
          ${avatarHtml}
          <div class="bnrp-resolver-meta">
            <div class="bnrp-resolver-name">${escapeHtml(name)}</div>
            ${ownerDisplay ? `
              <div class="bnrp-resolver-owner">
                <span class="bnrp-owner-label">Owner</span>
                <span>${escapeHtml(ownerDisplay)}</span>
                <button class="bnrp-copy-btn" title="Copy owner address" data-copy="${escapeAttr(owner)}">${COPY_ICON}</button>
              </div>` : ''}
          </div>
        </div>

        ${p.bio ? `<div class="bnrp-resolver-bio">${escapeHtml(p.bio)}</div>` : ''}

        ${links.length > 0 ? `<div class="bnrp-resolver-links">${links.join('')}</div>` : ''}

        ${(addressRows.length > 0 && this.options.showAddresses) ? `
          <div class="bnrp-resolver-addresses">
            ${addressRows.join('')}
          </div>` : ''}

        ${messagingHtml}

        ${inscriptionHtml}
      </div>
    `;

    // Bind copy buttons
    this.el.querySelectorAll('.bnrp-copy-btn[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.getAttribute('data-copy');
        navigator.clipboard.writeText(text).then(() => {
          showToast('Copied!', 'success');
        }).catch(() => {
          showToast('Copy failed', 'error');
        });
      });
    });
  };

  BnrpResolver.prototype._addrRow = function (label, address) {
    const COPY_ICON_STR = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="4" y="4" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.2"/>
      <path d="M3 9H2.5A1.5 1.5 0 011 7.5v-5A1.5 1.5 0 012.5 1h5A1.5 1.5 0 019 2.5V3" stroke="currentColor" stroke-width="1.2"/>
    </svg>`;
    return `
      <div class="bnrp-address-row">
        <span class="bnrp-address-label">${escapeHtml(label)}</span>
        <span class="bnrp-address-value">${escapeHtml(truncateAddr(address))}</span>
        <button class="bnrp-copy-btn" title="Copy address" data-copy="${escapeAttr(address)}">${COPY_ICON_STR}</button>
      </div>
    `;
  };

  /**
   * Re-resolve a new name.
   */
  BnrpResolver.prototype.resolve = function (name) {
    this.options.name = name;
    this._renderLoading();
    this._resolve(name);
  };

  /**
   * Get the resolved data (null if not yet resolved).
   */
  BnrpResolver.prototype.getData = function () {
    return this._data;
  };

  // ---- Helpers ----

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function truncateAddr(addr) {
    if (!addr) return '';
    if (addr.length <= 16) return addr;
    return addr.slice(0, 8) + '…' + addr.slice(-6);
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

  // Expose globally
  global.BnrpResolver = BnrpResolver;

}(typeof window !== 'undefined' ? window : this));
