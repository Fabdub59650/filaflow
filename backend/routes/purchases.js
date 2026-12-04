// Liste d'achats de filament (v1.18.0) : lignes ajoutées depuis une bobine ou à la main.
// La description du produit est copiée dans la ligne : elle reste lisible si la bobine est archivée ou supprimée.
const router = require('express').Router();
const db = require('../db');
const { logAction } = require('../history');

const STATUSES = ['a_acheter', 'commande'];
const ORIGINS = ['prepflow'];   // d'où vient une ligne ajoutée par une autre application (NULL = saisie dans FilaFlow)

// « Le même filament » : mêmes marque, nom, matière, couleur, finition, propriété et diamètre.
const norm = v => String(v == null ? '' : v).trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr');
const finish  = v => (norm(v) === 'standard' ? '' : norm(v));
const special = v => (norm(v) === '—' ? '' : norm(v));
const productKey = (x, name) => [norm(x.brand), norm(name), norm(x.material), norm(x.color_name),
  finish(x.finish_option), special(x.special_option), String(parseFloat(x.diameter) || 1.75)].join('|');

const text = (v, max) => { const s = String(v == null ? '' : v).trim(); return s ? s.slice(0, max) : null; };
const number = v => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 && n < 100000 ? n : null; };
const quantity = v => Math.min(99, Math.max(1, parseInt(v, 10) || 1));

// Champs modifiables d'une ligne
const FIELDS = {
  label: v => text(v, 150), brand: v => text(v, 100), material: v => text(v, 50), color_name: v => text(v, 50),
  finish_option: v => text(v, 50), special_option: v => text(v, 50), weight_total: number,
  supplier: v => text(v, 100), price: number, note: v => text(v, 255), qty: quantity,
};

async function allSpools() {
  const [rows] = await db.query(
    `SELECT id, name, brand, material, color_name, color_hex, finish_option, special_option, diameter,
            weight_total, weight_remaining, price, supplier, spool_number, parent_filament_id, archived
     FROM filaments`);
  return rows;
}

async function findItem(id) {
  const [[r]] = await db.query('SELECT * FROM purchase_items WHERE id=?', [id]);
  return r || null;
}

// Liste, avec pour chaque ligne issue d'une bobine : les bobines du même filament (spool_ids) et celles en stock
router.get('/', async (req, res) => {
  try {
    const [items] = await db.query('SELECT * FROM purchase_items ORDER BY created_at, id');
    const spools = await allSpools();
    res.json(items.map(it => {
      const same = it.product_key ? spools.filter(f => productKey(f, f.name) === it.product_key) : [];
      return {
        ...it,
        spool_ids: same.map(f => f.id),
        in_stock: same.filter(f => !f.archived && parseFloat(f.weight_remaining) > 0)
          .map(f => ({ id: f.id, spool_number: f.spool_number, weight_remaining: parseFloat(f.weight_remaining) }))
          .sort((a, b) => a.weight_remaining - b.weight_remaining),
      };
    }));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Ajout : { filament_id } depuis une bobine, ou { label, … } à la main.
// Un filament déjà listé n'est pas ajouté deux fois, sauf demande explicite (force).
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    const origin = ORIGINS.includes(body.origin) ? body.origin : null;
    let item;
    if (body.filament_id) {
      const spools = await allSpools();
      const f = spools.find(x => x.id === parseInt(body.filament_id, 10));
      if (!f) return res.status(404).json({ error: 'Bobine introuvable' });
      const key = productKey(f, f.name);
      if (!body.force) {
        const [[existing]] = await db.query(
          "SELECT * FROM purchase_items WHERE product_key=? ORDER BY status='a_acheter' DESC, id DESC LIMIT 1", [key]);
        if (existing) return res.json({ item: existing, existed: true });
      }
      // Bobine partielle : le format, le prix et le fournisseur sont ceux de la bobine principale
      const main = (f.parent_filament_id && spools.find(x => x.id === f.parent_filament_id)) || f;
      item = {
        filament_id: f.id, source_number: f.spool_number || null, product_key: key,
        label: f.name, brand: f.brand, material: f.material, color_name: f.color_name, color_hex: f.color_hex,
        finish_option: finish(f.finish_option) ? f.finish_option : null,
        special_option: special(f.special_option) ? f.special_option : null,
        diameter: f.diameter, weight_total: main.weight_total || f.weight_total,
        supplier: main.supplier || f.supplier, price: main.price || f.price, qty: quantity(body.qty),
        note: text(body.note, 255),
      };
    } else {
      item = {};
      for (const [k, clean] of Object.entries(FIELDS)) item[k] = clean(body[k]);
      if (!item.label) return res.status(400).json({ error: 'La désignation est obligatoire' });
      // Proposition d'une autre application : une même référence (matière + couleur), ou à défaut la même désignation, n'est jamais proposée deux fois
      if (origin && !body.force) {
        const [rows] = await db.query("SELECT * FROM purchase_items ORDER BY status='a_acheter' DESC, id DESC");
        const same = rows.find(r => item.material && item.color_name
          ? norm(r.material) === norm(item.material) && norm(r.color_name) === norm(item.color_name)
          : norm(r.label) === norm(item.label));
        if (same) return res.json({ item: same, existed: true });
      }
    }
    item.origin = origin;
    const cols = Object.keys(item);
    const [r] = await db.query(
      `INSERT INTO purchase_items (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
      cols.map(c => item[c] === undefined ? null : item[c]));
    await logAction('achat', r.insertId, 'create',
      (origin === 'prepflow' ? 'Proposé par PrepFlow, ajouté à la liste d\'achats : ' : 'Ajouté à la liste d\'achats : ') + item.label);
    res.status(201).json({ item: await findItem(r.insertId), existed: false });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Modification : champs de la ligne et/ou statut. La désignation modifiée ne change pas le lien avec les bobines.
router.put('/:id', async (req, res) => {
  try {
    const current = await findItem(req.params.id);
    if (!current) return res.status(404).json({ error: 'Ligne introuvable' });
    const body = req.body || {};
    const sets = [], values = [];
    for (const [k, clean] of Object.entries(FIELDS)) {
      if (!(k in body)) continue;
      const v = clean(body[k]);
      if (k === 'label' && !v) return res.status(400).json({ error: 'La désignation est obligatoire' });
      sets.push(`${k}=?`); values.push(v);
    }
    if ('status' in body && body.status !== current.status) {
      if (!STATUSES.includes(body.status)) return res.status(400).json({ error: 'Statut inconnu' });
      sets.push('status=?', body.status === 'commande' ? 'ordered_at=NOW()' : 'ordered_at=NULL');
      values.push(body.status);
    }
    if (sets.length) await db.query(`UPDATE purchase_items SET ${sets.join(',')} WHERE id=?`, [...values, current.id]);
    const item = await findItem(current.id);
    if (item.status !== current.status) {
      await logAction('achat', item.id, 'update',
        (item.status === 'commande' ? 'Commandé : ' : 'Remis à acheter : ') + item.qty + ' × ' + item.label);
    }
    res.json(item);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Suppression : reason=received (livraison reçue) ou retrait simple
router.delete('/:id', async (req, res) => {
  try {
    const current = await findItem(req.params.id);
    if (!current) return res.status(404).json({ error: 'Ligne introuvable' });
    await db.query('DELETE FROM purchase_items WHERE id=?', [current.id]);
    await logAction('achat', current.id, 'delete',
      (req.query.reason === 'received' ? 'Reçu : ' : 'Retiré de la liste d\'achats : ') + current.qty + ' × ' + current.label);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
