# @btcnative/bnrp-sdk

Vanilla JavaScript + CSS component SDK for [Bitcoin Name Resolution Protocol (BNRP)](https://api.bnrp.name/v1/).

Dark, Bitcoin-native UI. No framework dependencies. Works via `<script>` tag or npm.

---

## Installation

### Via Script Tag

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@btcnative/bnrp-sdk/dist/bnrp-sdk.css" />
<script src="https://cdn.jsdelivr.net/npm/@btcnative/bnrp-sdk/dist/bnrp-sdk.js"></script>
```

### Via npm

```bash
npm install @btcnative/bnrp-sdk
```

```js
import '@btcnative/bnrp-sdk/dist/bnrp-sdk.css';
import '@btcnative/bnrp-sdk/dist/bnrp-sdk.js';
```

---

## Components

### 1. `BnrpProfileEditor`

A form component for editing a BNRP profile record. Auto-loads existing on-chain data, then generates a `text/plain` JSON payload ready to inscribe via any Ordinals wallet.

**Fields:** Avatar URL (with preview), Bio (max 160 chars), Website URL, Twitter handle, BTC Taproot address, ETH address, XMTP Inbox ID.

```html
<div id="editor"></div>
<script>
  const editor = new BnrpProfileEditor('#editor', {
    name: 'trump.btc',
    onSave: (record) => {
      console.log(record);
      // → JSON payload ready to inscribe
    }
  });
</script>
```

**Options:**

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `name` | `string` | `''` | The BNRP name to edit (e.g. `trump.btc`) |
| `onSave` | `function(record)` | `null` | Called when the user clicks "Generate Record" |
| `autoLoad` | `boolean` | `true` | Fetch existing record from API on init |

**Methods:**

```js
editor.setName('satoshi.btc'); // Update name and reload existing data
editor.getRecord();             // Get current record without saving
```

**Output JSON:**

```json
{
  "p": "bnrp",
  "op": "routing",
  "name": "trump.btc",
  "btc_taproot": "bc1p…",
  "eth": "0x…",
  "profile": {
    "avatar": "ord://…",
    "bio": "Short bio",
    "url": "https://example.com",
    "twitter": "handle"
  },
  "messaging": {
    "xmtp": "0x…"
  }
}
```

---

### 2. `BnrpSubnameMintForm`

A form for issuing subnames under a parent BNRP name.

**Features:** Label validation (alphanumeric + hyphens, no spaces), live subname preview, optional owner address and profile fields.

```html
<div id="mint"></div>
<script>
  const form = new BnrpSubnameMintForm('#mint', {
    parentName: 'monkes.btc',
    onMint: (subname, record) => {
      console.log(subname, record);
    }
  });
</script>
```

**Options:**

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `parentName` | `string` | `''` | Parent BNRP name (e.g. `monkes.btc`) |
| `onMint` | `function(subname, record)` | `null` | Called on successful form submit |
| `showProfileFields` | `boolean` | `true` | Show optional avatar and bio fields |

**Methods:**

```js
form.setParentName('newparent.btc'); // Change parent name
```

**Valid label rules:**
- Alphanumeric characters (`a–z`, `0–9`) and hyphens (`-`)
- Cannot start or end with a hyphen
- Max 63 characters
- Automatically lowercased

**Output JSON:**

```json
{
  "p": "bnrp",
  "op": "subname",
  "name": "valhalla.monkes.btc",
  "parent": "monkes.btc",
  "btc_taproot": "bc1p…",
  "profile": {
    "avatar": "ord://…",
    "bio": "Short bio"
  }
}
```

---

### 3. `BnrpResolver`

A lightweight display card that resolves a BNRP name and renders the profile, addresses, and messaging fields.

```html
<div id="resolve"></div>
<script>
  const resolver = new BnrpResolver('#resolve', {
    name: 'trump.btc'
  });
</script>
```

**Options:**

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `name` | `string` | `''` | BNRP name to resolve |
| `showAddresses` | `boolean` | `true` | Show BTC/ETH address rows |
| `showMessaging` | `boolean` | `true` | Show XMTP inbox row |

**Methods:**

```js
resolver.resolve('satoshi.sats'); // Re-resolve a different name
resolver.getData();               // Returns raw API response or null
```

**Displayed data:**
- Avatar (supports `ord://` and `https://` URLs)
- Name in monospace
- Owner address (truncated, click to copy)
- Bio
- Website, Twitter, GitHub, Nostr links
- BTC Taproot, SegWit, ETH addresses with copy buttons
- XMTP inbox ID with copy button
- Link to Ordinals inscription

---

## API Reference

All components use the BNRP public API:

**Base URL:** `https://api.bnrp.name/v1/`

**Resolve endpoint:**

```
GET /v1/resolve/{name}
```

**Response:**

```json
{
  "found": true,
  "owner": "bc1p…",
  "inscription_id": "abc123…i0",
  "addresses": {
    "btc_taproot": "bc1p…",
    "btc_segwit": "bc1q…",
    "eth": "0x…"
  },
  "profile": {
    "avatar": "ord://…",
    "bio": "…",
    "url": "https://…",
    "twitter": "handle",
    "github": "handle",
    "nostr": "npub…"
  },
  "messaging": {
    "xmtp": "0x…"
  }
}
```

**Valid TLDs:** `btc`, `sats`, `x`, `ord`, `xbt`, `gm`, `unisat`, `sat`

**Name format:**
- Standard: `label.tld` (e.g. `trump.btc`)
- Subname: `sublabel.parent.tld` (e.g. `valhalla.monkes.btc`)

---

## Inscribing Records

BNRP records are Bitcoin Ordinal inscriptions with content type `text/plain`. To register or update a name:

1. Use `BnrpProfileEditor` or `BnrpSubnameMintForm` to generate the JSON payload
2. Click **Copy JSON**
3. Inscribe the JSON as `text/plain` using an Ordinals wallet (Xverse, UniSat, Leather, etc.)
4. Once confirmed on-chain, the BNRP resolver will pick up the record

---

## Branding

| Token | Value | Use |
|-------|-------|-----|
| `--bnrp-orange` | `#FF8A00` | Primary accent, CTAs |
| `--bnrp-gold` | `#FFB100` | Subname preview, highlights |
| `--bnrp-bg` | `#111111` | Component background |
| `--bnrp-surface` | `#1A1A1A` | Input backgrounds |
| `--bnrp-border` | `#2E2E2E` | Borders |
| `--bnrp-text` | `#F0F0F0` | Primary text |

---

## File Structure

```
bnrp-sdk/
├── src/
│   ├── BnrpProfileEditor.js    Profile editor component
│   ├── BnrpSubnameMintForm.js  Subname mint form component
│   ├── BnrpResolver.js         Name resolver display component
│   ├── styles.css              Shared styles (dark theme + brand)
│   └── index.js                Exports all three + version
├── dist/
│   ├── bnrp-sdk.js             Bundled JS (all three components)
│   └── bnrp-sdk.css            Bundled CSS
├── demo/
│   └── index.html              Standalone demo page
├── package.json
└── README.md
```

---

## License

MIT © BTCNative
