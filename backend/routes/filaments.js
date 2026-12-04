const router = require('express').Router();
const db = require('../db');
const { logAction } = require('../history');

router.get('/', async (req, res) => {
  try {
    const archived = req.query.archived === '1' ? 1 : 0;
    const [rows] = await db.query(
      `SELECT f.*, (SELECT MAX(w.created_at) FROM filament_weighings w WHERE w.filament_id = f.id) AS last_weighed_at
       FROM filaments f WHERE f.archived=? ORDER BY f.material, f.name`, [archived]);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Dernier prix payé pour une matière + couleur (bobines archivées comprises, restes exclus) :
// sert au préremplissage du prix à la création d'une bobine.
router.get('/last-price', async (req, res) => {
  try {
    const material = String(req.query.material || '').trim();
    const color    = String(req.query.color_name || '').trim();
    if (!material || !color) return res.json(null);
    const [[r]] = await db.query(
      `SELECT price, weight_total, supplier, COALESCE(purchase_date, DATE(created_at)) AS bought_at
       FROM filaments
       WHERE parent_filament_id IS NULL AND price > 0 AND weight_total > 0
         AND LOWER(TRIM(material)) = LOWER(?) AND LOWER(TRIM(color_name)) = LOWER(?)
       ORDER BY COALESCE(purchase_date, DATE(created_at)) DESC, id DESC LIMIT 1`, [material, color]);
    if (!r) return res.json(null);
    const eurKg = Math.round(parseFloat(r.price) * 100) / 100;   // le prix d'une fiche est un prix au kilo
    res.json({ eur_kg: eurKg, weight_total: parseFloat(r.weight_total),
               supplier: r.supplier || null, date: r.bought_at ? String(r.bought_at).slice(0, 10) : null });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// N° de bobine : uniques et jamais réattribués. Le registre `spool_numbers` garde tous les numéros attribués,
// y compris ceux de bobines supprimées. Le prochain numéro « B-nnn » = le plus grand attribué + 1.
const SPOOL_PREFIX = 'B-', SPOOL_DIGITS = 3;
const cleanNumber = v => { const s = String(v == null ? '' : v).trim(); return s ? s.slice(0, 50) : null; };

// Message de refus si ce N° appartient déjà à une autre bobine (ou en a porté une, depuis supprimée), sinon null
async function numberConflict(number, filamentId) {
  if (!number) return null;
  const own = filamentId ? Number(filamentId) : null;
  const [[reg]] = await db.query(
    `SELECT s.filament_id, f.name, f.spool_number AS current FROM spool_numbers s LEFT JOIN filaments f ON f.id = s.filament_id WHERE s.spool_number = ?`, [number]);
  if (reg && !(own && reg.filament_id === own)) {
    if (!reg.name) return `Le N° « ${number} » a déjà été attribué à une bobine supprimée : il ne peut pas être réutilisé`;
    return String(reg.current || '').trim().toLowerCase() === number.toLowerCase()
      ? `Le N° « ${number} » est déjà attribué à « ${reg.name} »`
      : `Le N° « ${number} » a déjà été attribué à « ${reg.name} » (devenue N° ${reg.current || 'sans numéro'}) : il ne peut pas être réutilisé`;
  }
  const [[other]] = await db.query('SELECT name FROM filaments WHERE spool_number = ? AND id <> ? LIMIT 1', [number, own || 0]);
  return other ? `Le N° « ${number} » est déjà attribué à « ${other.name} »` : null;
}
const claimNumber = (number, filamentId) =>
  number ? db.query('INSERT IGNORE INTO spool_numbers (spool_number, filament_id) VALUES (?, ?)', [number, filamentId]) : null;

router.get('/spool-numbers', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.spool_number, s.filament_id, f.name, f.archived, f.spool_number AS current FROM spool_numbers s LEFT JOIN filaments f ON f.id = s.filament_id`);
    const re = new RegExp('^' + SPOOL_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\d+)$', 'i');
    let max = 0;
    for (const r of rows) {
      const m = re.exec(String(r.spool_number).trim());
      if (m) max = Math.max(max, parseInt(m[1], 10));
    }
    res.json({ next: SPOOL_PREFIX + String(max + 1).padStart(SPOOL_DIGITS, '0'),
               used: rows.map(r => ({ id: r.filament_id, name: r.name || null, spool_number: String(r.spool_number).trim(),
                                      archived: !!r.archived, deleted: !r.name,
                                      renumbered: !!r.name && String(r.current || '').trim().toLowerCase() !== String(r.spool_number).trim().toLowerCase(), current: r.current || null })) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM filaments WHERE id=?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Non trouvé' });
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', async (req, res) => {
  try {
    const spoolNumber = cleanNumber(req.body.spool_number);
    const clash = await numberConflict(spoolNumber, null);
    if (clash) return res.status(409).json({ error: clash });
    const [result] = await db.query(
      `INSERT INTO filaments (name,brand,material,color_name,color_hex,diameter,
        temp_nozzle_min,temp_nozzle_max,temp_bed_min,temp_bed_max,
        weight_total,weight_remaining,price,spoolman_id,location,notes,
        finish_option,special_option,spool_weight,nfc_uid,spool_number,elegoo_subtype,
        parent_filament_id,spool_label,supplier,purchase_date)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [req.body.name, req.body.brand, req.body.material,
       req.body.color_name, req.body.color_hex, req.body.diameter||1.75,
       req.body.temp_nozzle_min, req.body.temp_nozzle_max,
       req.body.temp_bed_min, req.body.temp_bed_max,
       req.body.weight_total, req.body.weight_remaining||req.body.weight_total,
       req.body.price||null, req.body.spoolman_id||null,
       req.body.location, req.body.notes,
       req.body.finish_option||null, req.body.special_option||null,
       req.body.spool_weight||null, req.body.nfc_uid||null,
       spoolNumber, req.body.elegoo_subtype||null,
       req.body.parent_filament_id||null, req.body.spool_label||null,
       req.body.supplier||null, req.body.purchase_date||null]
    );
    await claimNumber(spoolNumber, result.insertId);
    const [rows] = await db.query('SELECT * FROM filaments WHERE id=?', [result.insertId]);
    await logAction('filament', result.insertId, 'create', 'Filament créé : ' + rows[0].name);
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, brand, material, color_name, color_hex, diameter,
            temp_nozzle_min, temp_nozzle_max, temp_bed_min, temp_bed_max,
            weight_total, weight_remaining, price, spoolman_id, location, notes, archived,
            finish_option, special_option, spool_weight,
            parent_filament_id, spool_label,
            supplier, purchase_date } = req.body;

    const [[current]] = await db.query(
      'SELECT nfc_uid, spool_number, elegoo_subtype FROM filaments WHERE id=?',
      [req.params.id]
    );
    const nfc_uid        = 'nfc_uid'        in req.body ? (req.body.nfc_uid        || null) : (current?.nfc_uid        || null);
    const spool_number   = 'spool_number'   in req.body ? cleanNumber(req.body.spool_number) : (current?.spool_number   || null);
    // Un N° modifié ne doit appartenir à aucune autre bobine, ni en avoir porté une supprimée ; un N° inchangé n'est pas revérifié
    if (spool_number && spool_number.toLowerCase() !== String(current?.spool_number || '').trim().toLowerCase()) {
      const clash = await numberConflict(spool_number, req.params.id);
      if (clash) return res.status(409).json({ error: clash });
    }
    const elegoo_subtype = 'elegoo_subtype' in req.body ? (req.body.elegoo_subtype || null) : (current?.elegoo_subtype || null);

    await db.query(
      `UPDATE filaments SET name=?,brand=?,material=?,color_name=?,color_hex=?,diameter=?,
        temp_nozzle_min=?,temp_nozzle_max=?,temp_bed_min=?,temp_bed_max=?,
        weight_total=?,weight_remaining=?,price=?,spoolman_id=?,location=?,notes=?,archived=?,
        finish_option=?,special_option=?,spool_weight=?,nfc_uid=?,spool_number=?,elegoo_subtype=?,
        parent_filament_id=?,spool_label=?,supplier=?,purchase_date=?
       WHERE id=?`,
      [name,brand,material,color_name,color_hex,diameter,
       temp_nozzle_min,temp_nozzle_max,temp_bed_min,temp_bed_max,
       weight_total,weight_remaining,price,spoolman_id,location,notes,archived||0,
       finish_option||null,special_option||null,spool_weight||null,
       nfc_uid, spool_number, elegoo_subtype,
       parent_filament_id||null, spool_label||null,
       supplier||null, purchase_date||null,
       req.params.id]
    );
    await claimNumber(spool_number, req.params.id);
    const [rows] = await db.query('SELECT * FROM filaments WHERE id=?', [req.params.id]);
    await logAction('filament', req.params.id, 'update', 'Filament modifié : ' + rows[0].name);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PATCH: update remaining weight only (called after a print)
router.patch('/:id/use', async (req, res) => {
  try {
    const { grams } = req.body;
    await db.query(
      'UPDATE filaments SET weight_remaining = GREATEST(0, weight_remaining - ?) WHERE id=?',
      [grams, req.params.id]
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PATCH: mettre à jour uniquement le poids restant (pesée kiosque)
router.patch('/:id/weigh', async (req, res) => {
  try {
    const { weight_remaining, gross_weight, spool_weight } = req.body;
    if (weight_remaining === undefined || weight_remaining === null)
      return res.status(400).json({ error: 'weight_remaining requis' });

    const netWeight = Math.max(0, parseFloat(weight_remaining));

    // Récupérer le poids actuel avant mise à jour
    const [[current]] = await db.query(
      'SELECT weight_remaining, weight_total, spool_weight, name FROM filaments WHERE id=?',
      [req.params.id]
    );
    const previousWeight = parseFloat(current?.weight_remaining || 0);

    // Mettre à jour le poids restant
    await db.query(
      'UPDATE filaments SET weight_remaining = ? WHERE id=?',
      [netWeight, req.params.id]
    );

    // Enregistrer dans l'historique des pesées
    const grossW = gross_weight !== undefined ? parseFloat(gross_weight) : netWeight + parseFloat(spool_weight || current?.spool_weight || 0);
    const spoolW = spool_weight !== undefined ? parseFloat(spool_weight) : parseFloat(current?.spool_weight || 0);
    const rules = require('../weighing-rules');
    const ev = await rules.evaluate({ id: req.params.id, weight_total: current?.weight_total }, grossW, spoolW || 0, netWeight);
    await db.query(
      `INSERT INTO filament_weighings (filament_id, gross_weight, spool_weight, net_weight, previous_weight, notes, flag)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.params.id, grossW, spoolW || null, netWeight, previousWeight, 'Pesée kiosque', rules.flagText(ev.issues)]
    );

    await logAction('filament', req.params.id, 'weigh',
      'Pesée kiosque : ' + Math.round(netWeight) + 'g — ' + (current?.name || ''));
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Archivage d'une bobine terminée : l'historique de pesées est conservé, le poids restant n'est pas modifié
router.post('/:id/archive', async (req, res) => {
  try {
    const archived = req.body && req.body.archived === 0 ? 0 : 1;
    const [[f]] = await db.query('SELECT id, name FROM filaments WHERE id=?', [req.params.id]);
    if (!f) return res.status(404).json({ error: 'Bobine introuvable' });
    await db.query('UPDATE filaments SET archived=? WHERE id=?', [archived, f.id]);
    await logAction('filament', f.id, archived ? 'archive' : 'unarchive',
      (archived ? 'Bobine terminée, archivée' : 'Bobine désarchivée') + ' — ' + f.name);
    res.json({ ok: true, archived });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// Archive d'un coup toutes les bobines actives dont le restant est sous le poids résiduel
router.post('/archive-empty', async (req, res) => {
  try {
    const { emptyGrams } = await require('../weighing-rules').getSettings();
    const [rows] = await db.query(
      'SELECT id, name FROM filaments WHERE archived=0 AND weight_remaining <= ?', [emptyGrams]);
    for (const f of rows) {
      await db.query('UPDATE filaments SET archived=1 WHERE id=?', [f.id]);
      await logAction('filament', f.id, 'archive', 'Bobine terminée, archivée — ' + f.name);
    }
    res.json({ ok: true, count: rows.length, names: rows.map(r => r.name) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    const [[fdel]] = await db.query('SELECT name FROM filaments WHERE id=?', [req.params.id]);
    await db.query('DELETE FROM filaments WHERE id=?', [req.params.id]);
    await db.query('UPDATE spool_numbers SET filament_id=NULL WHERE filament_id=?', [req.params.id]);   // le N° reste réservé
    await logAction('filament', req.params.id, 'delete', 'Filament supprimé : ' + (fdel?.name||'?'));
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/filaments/import-csv — import CSV
router.post('/import-csv', async (req, res) => {
  try {
    const { rows } = req.body; // tableau d'objets parsés côté frontend
    if (!Array.isArray(rows) || !rows.length)
      return res.status(400).json({ error: 'Aucune ligne valide' });

    let imported = 0, errors = [];
    for (const row of rows) {
      try {
        if (!row.name || !row.material) { errors.push('Ligne ignorée : nom/matière manquant'); continue; }
        await db.query(`
          INSERT INTO filaments
            (name, brand, material, color_hex, color_name, diameter,
             weight_total, weight_remaining, temp_nozzle_min, temp_nozzle_max,
             temp_bed_min, temp_bed_max, price, location, notes)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
          [row.name, row.brand||null, row.material,
           row.color_hex||null, row.color_name||null,
           parseFloat(row.diameter)||1.75,
           parseFloat(row.weight_total)||1000,
           parseFloat(row.weight_remaining)||(parseFloat(row.weight_total)||1000),
           row.temp_nozzle_min||null, row.temp_nozzle_max||null,
           row.temp_bed_min||null, row.temp_bed_max||null,
           row.price||null, row.location||null, row.notes||null]
        );
        imported++;
      } catch(e) { errors.push('Erreur ligne "' + row.name + '" : ' + e.message); }
    }
    res.json({ imported, errors });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// Routes filaments recommandés bibliothèque
module.exports = router;
