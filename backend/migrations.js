/**
 * migrations.js — Mises à niveau de la base appliquées au démarrage du service
 *
 * Filet de sécurité : sql/schema.sql reste la référence (rejoué par scripts/patch.sh), mais une mise à jour
 * qui oublie de le rejouer ne doit pas casser l'application. Chaque instruction est idempotente.
 * À chaque changement de schéma, ajouter ici la même instruction que dans sql/schema.sql.
 */
const db = require('./db');

const STATEMENTS = [
  // v1.10.0 — Inventaire
  "ALTER TABLE `filaments` ADD COLUMN IF NOT EXISTS `inventory_checked_at` datetime DEFAULT NULL",
  // v1.13.0 — Pesées suspectes
  "ALTER TABLE `filament_weighings` ADD COLUMN IF NOT EXISTS `flag` varchar(120) DEFAULT NULL",
  // v1.18.0 — Liste d'achats
  `CREATE TABLE IF NOT EXISTS \`purchase_items\` (
  \`id\` int(11) NOT NULL AUTO_INCREMENT,
  \`filament_id\` int(11) DEFAULT NULL COMMENT 'Bobine d''origine (NULL = ligne manuelle) ; sans clé étrangère, la ligne lui survit',
  \`source_number\` varchar(50) DEFAULT NULL,
  \`product_key\` varchar(600) DEFAULT NULL COMMENT 'Identifie le même filament entre plusieurs bobines',
  \`label\` varchar(150) NOT NULL,
  \`brand\` varchar(100) DEFAULT NULL,
  \`material\` varchar(50) DEFAULT NULL,
  \`color_name\` varchar(50) DEFAULT NULL,
  \`color_hex\` varchar(7) DEFAULT NULL,
  \`finish_option\` varchar(50) DEFAULT NULL,
  \`special_option\` varchar(50) DEFAULT NULL,
  \`diameter\` decimal(4,2) DEFAULT NULL,
  \`weight_total\` decimal(8,2) DEFAULT NULL,
  \`supplier\` varchar(100) DEFAULT NULL,
  \`price\` decimal(8,2) DEFAULT NULL COMMENT 'Prix au kilo de la fiche (€/kg)',
  \`note\` varchar(255) DEFAULT NULL,
  \`qty\` int(11) NOT NULL DEFAULT 1,
  \`status\` enum('a_acheter','commande') NOT NULL DEFAULT 'a_acheter',
  \`ordered_at\` datetime DEFAULT NULL,
  \`created_at\` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  // v1.20.0 — Origine d'une ligne d'achat (proposition de PrepFlow)
  "ALTER TABLE `purchase_items` ADD COLUMN IF NOT EXISTS `origin` varchar(20) DEFAULT NULL",
  // v1.19.1 — N° de bobine unique, jamais réattribué
  `CREATE TABLE IF NOT EXISTS \`spool_numbers\` (
  \`spool_number\` varchar(50) NOT NULL,
  \`filament_id\` int(11) DEFAULT NULL COMMENT 'Bobine qui porte (ou portait) ce N° ; NULL si la bobine a été supprimée',
  \`created_at\` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (\`spool_number\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='N° de bobine déjà attribués : uniques, jamais réattribués (même après suppression)'`,
  "INSERT IGNORE INTO \`spool_numbers\` (spool_number, filament_id) SELECT TRIM(spool_number), MIN(id) FROM \`filaments\` WHERE spool_number IS NOT NULL AND TRIM(spool_number) <> '' GROUP BY TRIM(spool_number)",
];

async function run() {
  for (const sql of STATEMENTS) {
    try { await db.query(sql); }
    catch (e) { console.warn('[Migration] Échec :', sql.slice(0, 70), '→', e.message); }
  }
}

module.exports = { run };
