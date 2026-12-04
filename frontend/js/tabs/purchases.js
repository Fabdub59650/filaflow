// ── Liste d'achats de filament (v1.18.0) ───────────────────────────────────
// Lignes ajoutées depuis une bobine (bouton « À racheter ») ou à la main ; rien n'est ajouté automatiquement.
let _purchases = [];

const CART_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="21" r="1"></circle><circle cx="19" cy="21" r="1"></circle><path d="M2 3h3l2.6 12.4a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 2-1.5L22 7H6"></path></svg>';

async function loadPurchases() {
  try { _purchases = await API.get('/purchases'); }
  catch (_) { /* non bloquant : la page Achats affiche l'erreur */ }
  updatePurchaseBadge();
  return _purchases;
}

function updatePurchaseBadge() {
  const el = document.getElementById('nav-purchase-count');
  if (!el) return;
  const n = _purchases.filter(function(p) { return p.status === 'a_acheter'; }).length;
  el.textContent = n || '';
  el.hidden = !n;
}

// État d'une bobine vis-à-vis de la liste : 'a_acheter', 'commande' ou null
function purchaseStateOf(filamentId) {
  const lines = _purchases.filter(function(p) { return (p.spool_ids || []).indexOf(filamentId) !== -1; });
  if (!lines.length) return null;
  return lines.some(function(p) { return p.status === 'a_acheter'; }) ? 'a_acheter' : 'commande';
}

function purchaseTagHtml(f) {
  const st = purchaseStateOf(f.id);
  if (!st) return '';
  return '<button type="button" class="tag tag-link tag-buy" title="Voir la liste d\'achats" onclick="event.stopPropagation();switchTab(\'purchases\')">' +
    (st === 'a_acheter' ? 'Dans la liste' : 'Commandé') + '</button>';
}

function purchaseButtonHtml(f) {
  const st = purchaseStateOf(f.id);
  const title = st === 'a_acheter' ? 'Déjà dans la liste d\'achats' : st === 'commande' ? 'Déjà commandé' : 'À racheter';
  return '<button type="button" class="btn btn-sm btn-buy' + (st ? ' is-listed' : '') + '" title="' + title + '" aria-label="' + title +
    '" onclick="event.stopPropagation();addSpoolToPurchases(' + f.id + ')">' + CART_ICON + '</button>';
}

// Ajout depuis une bobine. Si le même filament est déjà listé : on propose, on ne double pas en silence.
async function addSpoolToPurchases(filamentId) {
  try {
    let r = await API.post('/purchases', { filament_id: filamentId });
    if (r.existed && r.item.status === 'a_acheter') {
      if (!confirm('« ' + r.item.label + ' » est déjà dans la liste (quantité ' + r.item.qty + ').\n\nAjouter une bobine de plus ?')) return;
      const item = await API.put('/purchases/' + r.item.id, { qty: r.item.qty + 1 });
      toast('Quantité passée à ' + item.qty, 'success');
    } else if (r.existed) {
      if (!confirm('« ' + r.item.label + ' » est déjà commandé (quantité ' + r.item.qty + ').\n\nAjouter tout de même une nouvelle ligne à acheter ?')) return;
      await API.post('/purchases', { filament_id: filamentId, force: true });
      toast('Ajouté à la liste d\'achats', 'success');
    } else {
      toast('« ' + r.item.label + ' » ajouté à la liste d\'achats', 'success');
    }
    await loadPurchases();
    if (currentTab === 'filaments' && typeof renderFilamentGrid === 'function' && !(typeof _inventoryOpen !== 'undefined' && _inventoryOpen)) renderFilamentGrid();
    if (currentTab === 'purchases') renderPurchaseList();
  } catch (e) { toast(e.message, 'error'); }
}

function purchaseWeight(g) {
  const n = parseFloat(g);
  if (!n) return '';
  return n >= 1000 ? (n / 1000).toLocaleString('fr-FR') + ' kg' : Math.round(n) + ' g';
}

// Description du produit : seuls les champs renseignés apparaissent
function purchaseDetails(p) {
  const d = parseFloat(p.diameter);
  return [p.brand, p.material, p.finish_option, p.special_option, p.color_name,
    d ? 'Ø ' + d.toLocaleString('fr-FR') + ' mm' : '', purchaseWeight(p.weight_total)].filter(Boolean).join(' · ');
}

function purchaseBuyInfo(p) {
  return [p.supplier ? 'Fournisseur : ' + p.supplier : '',
    p.price && window._showPrices ? 'Prix de la fiche : ' + parseFloat(p.price).toLocaleString('fr-FR', { minimumFractionDigits: 2 }) + ' €/kg' : '']
    .filter(Boolean).join(' · ');
}

function purchaseStockInfo(p) {
  if (!p.filament_id) return 'Ligne ajoutée à la main';
  const from = p.source_number ? 'D\'après N° ' + p.source_number : 'D\'après une bobine sans n°';
  if (!p.in_stock.length) return from + ' · aucune bobine de ce filament en stock';
  const list = p.in_stock.map(function(s) {
    return (s.spool_number ? 'N° ' + s.spool_number : 'sans n°') + ' (' + Math.round(s.weight_remaining) + ' g)';
  }).join(', ');
  return from + ' · en stock : ' + list;
}

function purchaseRowHtml(p) {
  const ordered = p.status === 'commande';
  const buy = purchaseBuyInfo(p);
  return '<li class="buy-row" data-id="' + p.id + '">' +
    '<span class="buy-dot' + (p.color_hex ? '' : ' empty') + '"' + (p.color_hex ? ' style="background:' + escHtml(p.color_hex) + '"' : '') + ' aria-hidden="true"></span>' +
    '<div class="buy-main">' +
      '<div class="buy-name">' + escHtml(p.label) + (p.origin === 'prepflow' ? ' <span class="buy-tag" title="Proposition issue des besoins de PrepFlow : à valider ou à retirer">Proposé par PrepFlow</span>' : '') + '</div>' +
      (purchaseDetails(p) ? '<div class="buy-sub">' + escHtml(purchaseDetails(p)) + '</div>' : '') +
      (buy ? '<div class="buy-sub">' + escHtml(buy) + '</div>' : '') +
      '<div class="buy-meta">' + escHtml(purchaseStockInfo(p)) +
        (ordered && p.ordered_at ? ' · commandé le ' + fmtDate(String(p.ordered_at).replace(' ', 'T')) : '') + '</div>' +
      (p.note ? '<div class="buy-note">' + escHtml(p.note) + '</div>' : '') +
    '</div>' +
    '<div class="buy-qty" role="group" aria-label="Quantité">' +
      '<button type="button" class="btn btn-sm" aria-label="Une de moins" onclick="setPurchaseQty(' + p.id + ',-1)"' + (p.qty <= 1 ? ' disabled' : '') + '>−</button>' +
      '<span>' + p.qty + '</span>' +
      '<button type="button" class="btn btn-sm" aria-label="Une de plus" onclick="setPurchaseQty(' + p.id + ',1)"' + (p.qty >= 99 ? ' disabled' : '') + '>+</button>' +
    '</div>' +
    '<div class="buy-actions">' +
      (ordered
        ? '<button type="button" class="btn btn-sm btn-primary" onclick="receivePurchase(' + p.id + ')">Reçu</button>' +
          '<button type="button" class="btn btn-sm" onclick="setPurchaseStatus(' + p.id + ',\'a_acheter\')" title="Remettre dans « À acheter »">Annuler la commande</button>'
        : '<button type="button" class="btn btn-sm btn-primary" onclick="setPurchaseStatus(' + p.id + ',\'commande\')">Commandé</button>') +
      '<button type="button" class="btn btn-sm" onclick="openPurchaseForm(' + p.id + ')">Modifier</button>' +
      '<button type="button" class="btn btn-sm btn-danger" onclick="removePurchase(' + p.id + ')">Retirer</button>' +
    '</div></li>';
}

function purchaseSectionHtml(title, lines, emptyText) {
  const spools = lines.reduce(function(s, p) { return s + p.qty; }, 0);
  return '<div class="card"><div class="card-header"><span class="card-title">' + title + '</span>' +
    '<span style="font-size:12px;color:var(--text3)">' + (lines.length ? spools + ' bobine' + (spools > 1 ? 's' : '') : '') + '</span></div>' +
    (lines.length ? '<ul class="buy-list">' + lines.map(purchaseRowHtml).join('') + '</ul>'
      : '<p style="color:var(--text3);font-size:13px">' + emptyText + '</p>') + '</div>';
}

function renderPurchaseList() {
  const todo = _purchases.filter(function(p) { return p.status === 'a_acheter'; });
  const ordered = _purchases.filter(function(p) { return p.status === 'commande'; });
  document.getElementById('content').innerHTML =
    purchaseSectionHtml('À acheter', todo, 'Rien à acheter. Utilisez le bouton panier d\'une bobine, ou « + Ligne manuelle ».') +
    (ordered.length ? purchaseSectionHtml('En attente de livraison', ordered, '') : '');
}

async function renderPurchases() {
  document.getElementById('page-title').textContent = 'Achats';
  document.getElementById('topbar-actions').innerHTML =
    '<button type="button" class="btn buy-top" onclick="copyPurchaseList()">Copier<span class="hide-sm"> la liste</span></button> ' +
    '<button type="button" class="btn btn-primary buy-top" onclick="openPurchaseForm()">+ Ligne<span class="hide-sm"> manuelle</span></button>';
  const content = document.getElementById('content');
  content.innerHTML = '<div style="color:var(--text3);padding:20px 0">Chargement…</div>';
  try { _purchases = await API.get('/purchases'); }
  catch (e) {
    if (currentTab === 'purchases') content.innerHTML = '<div style="color:var(--danger);padding:20px 0">' + escHtml(e.message) + '</div>';
    return;
  }
  updatePurchaseBadge();
  if (currentTab === 'purchases') renderPurchaseList();
}

async function purchaseAction(fn) {
  try { await fn(); }
  catch (e) { toast(e.message, 'error'); }
  await loadPurchases();
  if (currentTab === 'purchases') renderPurchaseList();
}

function setPurchaseQty(id, delta) {
  const p = _purchases.find(function(x) { return x.id === id; });
  if (p) purchaseAction(function() { return API.put('/purchases/' + id, { qty: p.qty + delta }); });
}

function setPurchaseStatus(id, status) {
  purchaseAction(function() { return API.put('/purchases/' + id, { status: status }); });
}

// « Reçu » : ouvre la fiche de la nouvelle bobine, déjà remplie. La ligne n'est retirée qu'une fois la bobine créée
// (une bobine à la fois si la quantité est supérieure à 1) ; si on annule la fiche, la ligne reste « Commandé ».
function receivePurchase(id) {
  const p = _purchases.find(function(x) { return x.id === id; });
  if (!p) return;
  const msg = '« ' + p.label + ' » est arrivé ?\n\nLa fiche de la nouvelle bobine va s\'ouvrir, déjà remplie' +
    (p.qty > 1 ? ' (' + p.qty + ' bobines : une fiche après l\'autre)' : '') +
    '.\nLa ligne sera retirée de la liste une fois la bobine créée.';
  if (confirm(msg)) openReceiveForm(id, 1, p.qty);
}

// Valeur de la liste proposée par le formulaire, sans tenir compte de la casse (sinon laissée telle quelle)
function receiveMatch(list, value, fallback) {
  const v = String(value == null ? '' : value).trim().toLowerCase();
  const hit = v && list.find(function(o) { return o.toLowerCase() === v; });
  return hit || fallback;
}

async function openReceiveForm(id, rank, total) {
  const p = _purchases.find(function(x) { return x.id === id; });
  if (!p) return;
  let source = null;   // bobine d'origine, si elle existe encore : températures, tare, sous-type ELEGOO
  if (p.filament_id) { try { source = await API.get('/filaments/' + p.filament_id); } catch (_) {} }
  try { allFilaments = await API.get('/filaments'); window._allFilaments = allFilaments; } catch (_) {}
  const w = parseFloat(p.weight_total) || 1000;
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const src = {
    name: p.label, brand: p.brand || '', color_name: p.color_name || '', color_hex: p.color_hex || '#cccccc',
    material: receiveMatch(MATERIAL_OPTIONS, p.material, p.material ? 'autre' : 'PLA'),
    finish_option: receiveMatch(FINISH_OPTIONS, p.finish_option, null),
    special_option: receiveMatch(SPECIAL_OPTIONS, p.special_option, null),
    diameter: parseFloat(p.diameter) || 1.75, weight_total: w, weight_remaining: w,
    price: p.price || '', supplier: p.supplier || '', purchase_date: today,
  };
  if (source) {
    ['temp_nozzle_min', 'temp_nozzle_max', 'temp_bed_min', 'temp_bed_max', 'spool_weight', 'elegoo_subtype']
      .forEach(function(k) { if (source[k] != null) src[k] = source[k]; });
  }
  window._ffReceiveNext = {
    done: async function() {
      const cur = _purchases.find(function(x) { return x.id === id; });
      try {
        if (cur && cur.qty > 1) await API.put('/purchases/' + id, { qty: cur.qty - 1 });
        else await API.del('/purchases/' + id + '?reason=received');
      } catch (e) { toast(e.message, 'error'); }
      await loadPurchases();
      if (currentTab === 'purchases') renderPurchaseList();
      if (cur && cur.qty > 1) {
        toast('Bobine ' + rank + ' sur ' + total + ' créée : place à la suivante', 'success');
        openReceiveForm(id, rank + 1, total);
      }
    },
  };
  openFilamentForm(null, null, src);
  const t = document.querySelector('#modal .modal-title');
  if (t) t.textContent = 'Bobine reçue' + (total > 1 ? ' (' + rank + ' sur ' + total + ')' : '') + ' : ' + p.label;
}

function removePurchase(id) {
  const p = _purchases.find(function(x) { return x.id === id; });
  if (!p || !confirm('Retirer « ' + p.label + ' » de la liste d\'achats ?')) return;
  purchaseAction(function() { return API.del('/purchases/' + id); });
}

// Saisie d'une ligne manuelle, ou modification d'une ligne existante
async function openPurchaseForm(id) {
  const p = id ? _purchases.find(function(x) { return x.id === id; }) : { qty: 1 };
  if (!p) return;
  let spools = [];
  try { spools = await API.get('/filaments'); } catch (_) {}
  const known = function(field) {
    return Array.from(new Set(spools.map(function(f) { return String(f[field] || '').trim(); }).filter(Boolean)))
      .sort(function(a, b) { return a.localeCompare(b, 'fr'); });
  };
  const input = function(key, label, list, extra) {
    const v = p[key] == null ? '' : p[key];
    return '<div class="form-group' + (key === 'label' || key === 'note' ? ' full' : '') + '"><label class="form-label" for="buy-' + key + '">' + label + '</label>' +
      '<input id="buy-' + key + '" value="' + escHtml(v) + '" autocomplete="off"' + (list ? ' list="buy-list-' + key + '"' : '') + ' ' + (extra || '') + '>' +
      (list ? '<datalist id="buy-list-' + key + '">' + list.map(function(o) { return '<option value="' + escHtml(o) + '"></option>'; }).join('') + '</datalist>' : '') +
      '</div>';
  };
  openModal(
    '<div class="form-grid">' +
      input('label', 'Désignation *', null, 'maxlength="150" placeholder="ex : PLA Silk doré à essayer"') +
      input('brand', 'Marque', known('brand'), 'maxlength="100"') +
      input('material', 'Matière', Array.from(new Set(['PLA', 'PETG', 'TPU', 'ABS', 'ASA'].concat(known('material')))), 'maxlength="50"') +
      input('finish_option', 'Finition', known('finish_option').filter(function(o) { return o !== 'Standard'; }), 'maxlength="50"') +
      input('color_name', 'Couleur', known('color_name'), 'maxlength="50"') +
      input('weight_total', 'Format (g)', null, 'type="number" min="1" step="1" placeholder="ex : 1000"') +
      input('supplier', 'Fournisseur', known('supplier'), 'maxlength="100"') +
      input('qty', 'Quantité', null, 'type="number" min="1" max="99" step="1"') +
      input('note', 'Note', null, 'maxlength="255"') +
    '</div>' +
    '<div class="modal-footer"><button type="button" class="btn" onclick="closeModal()">Annuler</button>' +
    '<button type="button" class="btn btn-primary" id="buy-save" onclick="savePurchase(' + (id || 'null') + ')">' + (id ? 'Enregistrer' : 'Ajouter') + '</button></div>',
    id ? 'Modifier la ligne' : 'Ajouter une ligne à la main');
  if (!id) setTimeout(function() { document.getElementById('buy-label')?.focus(); }, 50);
}

async function savePurchase(id) {
  const data = {};
  ['label', 'brand', 'material', 'finish_option', 'color_name', 'weight_total', 'supplier', 'qty', 'note'].forEach(function(k) {
    data[k] = document.getElementById('buy-' + k).value.trim();
  });
  if (!data.label) { toast('La désignation est obligatoire', 'error'); return; }
  const btn = document.getElementById('buy-save');
  btn.disabled = true;
  try {
    if (id) await API.put('/purchases/' + id, data);
    else await API.post('/purchases', data);
    closeModal();
    await loadPurchases();
    if (currentTab === 'purchases') renderPurchaseList();
  } catch (e) { toast(e.message, 'error'); btn.disabled = false; }
}

// Texte simple des lignes « À acheter », à coller dans une note ou un message
function purchaseListText() {
  return _purchases.filter(function(p) { return p.status === 'a_acheter'; }).map(function(p) {
    return '- ' + p.qty + ' × ' + [p.label, purchaseDetails(p), p.supplier ? 'chez ' + p.supplier : '', p.note].filter(Boolean).join(' — ');
  }).join('\n');
}

async function copyPurchaseList() {
  const text = purchaseListText();
  if (!text) { toast('Aucune ligne à acheter', 'error'); return; }
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; }
  catch (_) {
    // Accès sans HTTPS (adresse IP) : copie par une zone de texte temporaire
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (_) {}
    ta.remove();
  }
  toast(ok ? 'Liste copiée' : 'La copie a échoué', ok ? 'success' : 'error');
}
