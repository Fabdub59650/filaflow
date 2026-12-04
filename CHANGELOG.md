# Changelog — FilaFlow

## 1.20.0 — décembre 2026 — Propositions d'achat de PrepFlow

- **Lignes proposées par PrepFlow** : la page Besoins de PrepFlow (1.53.0) peut ajouter à la liste d'achats les filaments qui manquent. Ces lignes portent l'étiquette **Proposé par PrepFlow** et un motif en note (projets concernés, date, manque en grammes). Ce sont des propositions, pas des achats fermes : vous les passez en « Commandé » ou vous les retirez.
- **Jamais de doublon** : si le même filament, ou la même référence (matière et couleur), est déjà dans la liste, à acheter ou commandé, rien n'est ajouté.
- PrepFlow **ne modifie ni ne supprime jamais** une ligne : si le besoin disparaît, la ligne reste jusqu'à ce que vous la retiriez.
- Base de données : une colonne `origin` ajoutée à `purchase_items` (ajoutée automatiquement par `patch.sh`, sans perte).

## 1.19.1 — décembre 2026 — N° de bobine unique et jamais réattribué

- Un **N° de bobine est unique** : FilaFlow refuse d'enregistrer un N° déjà porté par une autre bobine (archivées comprises), au lieu de simplement avertir
- Un N° n'est **jamais réattribué**, même si la bobine est supprimée ou si son N° est modifié : nouveau registre `spool_numbers` (rempli au démarrage avec les N° existants, sauvegardé avec la base). La suggestion du prochain N° s'appuie sur ce registre, donc ne repasse jamais sur un numéro déjà utilisé
- Une bobine peut retrouver un N° qu'elle a elle-même porté

## 1.19.0 — décembre 2026 — N° de bobine suggéré, « Reçu » crée la bobine

- **Prochain N° de bobine proposé** à la création d'une bobine : le plus grand N° au format `B-nnn` (bobines archivées comprises) + 1, par exemple `B-103`. Il est modifiable ; le N° reste un texte libre
- **Alerte de doublon** sous le champ N° de bobine si le numéro est déjà utilisé (non bloquante)
- **Reçu** (page Achats) ouvre la fiche de la nouvelle bobine déjà remplie : marque, nom, matière, finition, propriété, couleur, diamètre, format, fournisseur, prix, date du jour, et, si la bobine d'origine existe encore, températures, tare et sous-type ELEGOO. La ligne n'est retirée qu'une fois la bobine créée ; si on annule, elle reste « Commandé ». Quantité supérieure à 1 : une fiche après l'autre
- L'adresse `/#purchases` ouvre directement la page Achats (lien depuis l'Accueil de PrepFlow)
- Nouvelle route `GET /api/filaments/spool-numbers`

## 1.18.1 — novembre 2026 — Haut des cartes de bobine

- Corrigé : en vue grille, matière et diamètre étaient tronqués (« PLA · Ø1.… ») depuis l'ajout du bouton panier ; ils s'affichent maintenant sur deux lignes

## 1.18.0 — novembre 2026 — Liste d'achats

- Nouvelle page **Achats** (menu, avec compteur des lignes à acheter ; touche « a »)
- Bouton **panier** sur chaque bobine (en haut de la carte, vue liste, menu •••, fiche bobine), y compris archivée : la ligne reprend marque, nom, matière, finition, propriété, couleur, diamètre, format, fournisseur et prix au kilo, et reste lisible après archivage de la bobine
- **Pas de doublon silencieux** : si le même filament est déjà listé, FilaFlow propose d'augmenter la quantité ; s'il est déjà commandé, de créer une nouvelle ligne
- La ligne indique les **bobines de ce filament encore en stock**
- **Ligne manuelle** (seule la désignation est obligatoire), quantité, modification
- **Commandé** → « En attente de livraison » → **Reçu** retire la ligne ; **Copier la liste** pour une note ou un message
- Rien n'est ajouté automatiquement ; les alertes existantes sont inchangées
- Base : nouvelle table `purchase_items` (créée par `patch.sh`, incluse dans la sauvegarde de la base)

## 1.17.1 — novembre 2026 — Largeur du contenu

- Le contenu est **limité à 1600 px et centré** sur les grands écrans, comme dans PrepFlow et ModelFlow (l'en-tête et la barre d'état restent pleine largeur). Aucun changement en dessous de 1600 px ni sur mobile.

## 1.17.0 — novembre 2026 — Menu dans l'en-tête

- Le **menu passe de la colonne de gauche à l'en-tête**, comme dans PrepFlow et ModelFlow : logo, onglets (Filaments, Stats, Bobines réf., Paramètres, Historique), puis à droite thème, barre d'applis et version
- Les pastilles **Lecteur NFC** et **Balance** sont dans une **barre d'état fixe en bas** de l'écran (clic sur NFC : scanner une bobine)
- Le bouton « Installer l'application » devient une petite icône de l'en-tête (visible seulement quand l'installation est possible)
- Mobile : plus de bouton ☰, le menu défile horizontalement ; la barre d'état se réduit à deux points colorés
- Aucun changement de base de données

## 1.16.0 — novembre 2026 — Barre d'applis et sauvegarde de ModelFlow

- Nouvelle **barre d'applis** dans l'en-tête : FilaFlow · PrepFlow · ModelFlow, l'appli courante est mise en avant. Elle remplace le bouton « Ouvrir PrepFlow » et affiche toujours les trois liens
- La **sauvegarde NAS** inclut désormais la base de **ModelFlow** (`modelflow.sql.gz`) et sa configuration (`.env`, service systemd) dans `system.tar.gz`, si ModelFlow est installé (sinon ignoré sans erreur)
- Historique des sauvegardes (Paramètres) : nouvelle colonne **ModelFlow**
- Le service worker ne met plus en cache `/modelflow/`
- `docs/RECONSTRUCTION.md` : nouvelle étape « 10 bis. ModelFlow »
- Aucun changement de base de données

## 1.15.0 — octobre 2026 — Annuler une pesée

- Nouveau bouton **Annuler** sur chaque ligne de « Historique des pesées » d'une bobine : pour corriger une erreur de bobine ou de puce NFC (pesée de la balance connectée comprise)
- Si c'est la **dernière pesée** de la bobine et que son poids restant n'a pas changé depuis (ni impression, ni correction à la main), le poids d'avant la pesée est rétabli
- Sinon (pesée plus ancienne, ou poids modifié depuis), la ligne est supprimée et le poids restant actuel est laissé tel quel ; le « avant » de la pesée suivante est recalé pour garder l'historique cohérent
- Confirmation avant l'annulation, et trace dans l'historique des modifications (« Pesée annulée »)
- Pour une pesée faite sur la mauvaise bobine : annuler, puis peser la bonne bobine
- API : `DELETE /api/weighings/:id` (renvoie `restored` : poids rétabli ou non) ; aucun changement de base de données

## 1.14.3 — octobre 2026 — Mises à jour : même fonctionnement que PrepFlow

- Paramètres › Version › Vérifier : la dernière version est maintenant le **tag** le plus récent (vX.Y.Z) du dépôt GitHub, et non plus la dernière « Release » : pousser un tag suffit, aucune release à créer
- Les notes affichées viennent du **CHANGELOG.md** de ce tag (toutes les versions entre la vôtre et la dernière)
- Le navigateur n'envoie plus qu'un numéro de version : l'adresse téléchargée est construite côté serveur à partir de la version vérifiée
- La mise à jour fait comme `patch.sh` : fichiers, modules Node.js et **schéma SQL** (idempotent), puis redémarrage ; la progression et les erreurs s'affichent
- Si FilaFlow tourne depuis un dépôt Git, la mise à jour automatique est refusée (utiliser `git pull` et `patch.sh`)
- Un changement du service systemd ou du bloc Nginx dans la nouvelle version est signalé par l'API (`infra_changes`)

## 1.14.2 — octobre 2026 — Stats : liste des bobines presque vides

- Correctif : dans Stats › Aperçu, le bouton « Détail » de « bobines presque vides » ouvrait l'onglet Stock, qui ne montrait pas ces bobines. L'onglet Stock affiche maintenant en haut de la colonne de gauche une carte « Bobines presque vides » (bobine, restant, %), triée de la plus vide à la moins vide, selon le seuil des réglages

## 1.14.1 — octobre 2026 — le prix d'une fiche est un prix au kilo

- Correctif : le prix saisi sur une fiche est un **prix au kilo** (€/kg), comme l'indique le champ ; la valeur du stock, le coût estimé de la consommation, les bobines dormantes et l'historique des prix le divisaient à tort par le poids total de la bobine. Sans effet pour une bobine de 1 kg ; pour une bobine de 500 g à 30 €/kg, la valeur était surestimée d'un facteur 2 (15 € au lieu de 7,50 € pour 250 g restants)
- Le champ Prix reprend son libellé « Prix (€/kg) » ; le préremplissage à la création d'une bobine reprend le dernier prix au kilo tel quel (il ne dépend plus du poids total)
- Historique des prix : la dépense d'un achat est prix au kilo × kilos de la bobine
- PrepFlow lisait le même prix de la même façon : corrigé dans sa v1.19.2

## 1.14.0 — octobre 2026 — historique des prix

- Nouveau sous-onglet **Prix** dans Stats (masqué si « Gestion des prix » est désactivée) : courbe du prix au kilo par mois et par matière, tableau par matière et par couleur (dernier prix, prix moyen pondéré, min – max, nombre d'achats, date du dernier achat, flèche ↑ ou ↓ quand le dernier prix s'écarte de plus de 5 % de la moyenne) et comparaison des fournisseurs pour les matières achetées chez plusieurs d'entre eux
- L'historique est déduit des bobines existantes, archivées comprises, avec leur date d'achat (à défaut leur date de création) : aucune saisie supplémentaire, aucun changement de base. Les restes de bobines sont exclus pour ne pas compter deux fois un achat
- Création d'une bobine : le champ Prix est prérempli avec le dernier prix payé pour la même matière et la même couleur, avec la mention « Dernier prix payé : … » ; il suit le poids total tant qu'il n'a pas été modifié à la main, et ne s'applique ni à une fiche existante ni à un reste de bobine
- Le champ s'intitule désormais « Prix de la bobine (€) » : c'est bien le prix de la bobine, ramené au gramme pour la valeur du stock, les coûts et PrepFlow ; l'ancien libellé « €/kg » prêtait à confusion pour les bobines qui ne pèsent pas 1 kg
- API : `GET /api/stats` expose `prices` (dont `weighted` par couleur) ; `GET /api/filaments/last-price?material=&color_name=`

## 1.13.1 — octobre 2026 — mise à niveau de la base au démarrage

- Correctif : si `sql/schema.sql` n'est pas rejoué lors d'une mise à jour (`scripts/patch.sh` non lancé), la colonne `filament_weighings.flag` manquait et les Stats, l'Inventaire et les pesées échouaient. Le service applique désormais au démarrage les ajouts de colonnes idempotents (nouveau `backend/migrations.js`)

## 1.13.0 — octobre 2026 — pesées suspectes et archivage de fin de bobine

- Contrôle des pesées à l'enregistrement, désormais fait par le serveur avec les mêmes règles pour tous les points d'entrée (nouveau `backend/weighing-rules.js`) : poids qui remonte, plus que plein, brut sous la tare, et baisse brutale (plus de la moitié du poids d'origine depuis la pesée précédente)
- Saisie manuelle : une pesée inhabituelle ouvre une fenêtre de confirmation qui liste les motifs (*Corriger la saisie* ou *Enregistrer quand même*) ; elle remplace l'ancien contrôle côté écran, limité au poids qui remonte
- Balance TigerTag : la pesée suspecte est enregistrée mais marquée ; une notification indique les motifs, et la bobine apparaît dans Outils › Inventaire (« Pesée automatique suspecte »). Tant qu'elle n'est pas confirmée, cette pesée est ignorée des statistiques (consommation, autonomie). *Confirmer* dans l'Inventaire lève le marquage
- Fin de bobine : après une pesée sous le poids résiduel (15 g par défaut), proposition d'archiver la bobine ; nouvelle bande « N bobines vides à archiver » sur l'écran Filaments avec *Tout archiver* (l'historique de pesées est conservé, le poids restant n'est pas modifié)
- Paramètres › Interface : interrupteur « Contrôle des pesées » et poids résiduel d'archivage
- Base : colonne `filament_weighings.flag` (ajoutée automatiquement, idempotente) ; API : `POST /api/filaments/:id/archive`, `POST /api/filaments/archive-empty`, `POST /api/weighings` renvoie 409 avec `issues` tant que `confirmed` n'est pas vrai

## 1.12.2 — octobre 2026 — indicateurs Stats au-dessus des sous-onglets

- Les quatre indicateurs (bobines actives, filament en stock, valeur, consommation estimée) restent affichés en haut de l'onglet Stats, au-dessus des sous-onglets, quel que soit le sous-onglet ouvert

## 1.12.1 — octobre 2026 — onglet Stats en quatre sous-onglets

- L'onglet Stats est réorganisé en sous-onglets : **Aperçu** (indicateurs, carte « À surveiller », graphique mensuel), **Stock** (par matière et par couleur), **Consommation** (par matière et autonomie complète) et **Suivi** (fraîcheur des pesées, bobines dormantes)
- Nouvelle carte « À surveiller » : couleurs à racheter, bobines presque vides, pesées à refaire et bobines dormantes en une ligne chacune, avec un bouton Détail qui ouvre le bon sous-onglet
- Le dernier sous-onglet ouvert est mémorisé ; le sélecteur de période est grisé sur Stock
- Le tableau d'autonomie n'est plus limité à 12 lignes

## 1.12.0 — octobre 2026 — consommation mensuelle, autonomie par couleur, rapport hebdomadaire

- Onglet Stats : graphique de consommation mensuelle (barres empilées par matière, mois civils, le dernier étant partiel ; suit le sélecteur de période) ; tableau de repli si Chart.js n'est pas disponible
- Onglet Stats : carte « Autonomie par couleur » = stock ÷ consommation moyenne des 90 derniers jours (fenêtre réduite si le suivi est récent), avec alerte « à racheter » sous un seuil réglable ; les couleurs consommées de moins de 30 g/mois ne sont pas jugées
- Paramètres › Interface : seuil d'alerte d'autonomie en jours (30 par défaut)
- Paramètres › Données : nouveau rapport hebdomadaire par e-mail, désactivé par défaut. Jour et heure d'envoi, contenu au choix (résumé du stock, consommation, à racheter, bobines presque vides, bobines dormantes, pesées à refaire), option « n'envoyer que s'il y a quelque chose à signaler », aperçu, envoi immédiat et état du dernier envoi. Il réutilise le serveur SMTP et le destinataire du rapport de sauvegarde
- Pas de rattrapage si le Raspberry Pi était éteint à l'heure prévue
- API : `GET /api/report/weekly/status|preview`, `POST /api/report/weekly/send` ; `GET /api/stats` expose `monthly`, `autonomy`, `low_stock`

## 1.11.4 — octobre 2026 — n° de bobine dans les vignettes de lecture

- La vignette qui apparaît en bas de page à la lecture d'une puce NFC affiche le n° de bobine entre
  parenthèses après le nom, par exemple « Black (B-065) » ; même chose pour la vignette de pesée
  automatique par la balance
- Le nom de la bobine est désormais échappé dans la vignette NFC (un nom contenant « < » ou « & » s'affiche correctement)

## 1.11.3 — octobre 2026 — thème commun avec PrepFlow

- Nouveau fichier `frontend/css/theme.css` (polices, palette graphite / béton, espacements typographiques),
  identique dans les dépôts FilaFlow et PrepFlow ; il remplace le bloc de polices et de variables qui
  figurait en tête de `app.css` (aucun changement d'affichage dans FilaFlow)
- L'accent orange, les rayons et les largeurs de menu restent dans `app.css`
- Cache hors-ligne : `theme.css` ajouté à la liste précachée

## 1.11.2 — octobre 2026 — onglet Stats : bobines neuves exclues des dormantes

- Une bobine neuve (poids restant = poids total, à la tolérance de balance de l'inventaire près, 10 g par défaut)
  n'apparaît plus dans les bobines dormantes : seules les bobines entamées sans baisse de poids mesurée y figurent
- Les bobines neuves restent comptées dans le stock et dans les valeurs par matière et par couleur

## 1.11.1 — octobre 2026 — onglet Stats : mise en page en deux colonnes

- Colonne de gauche : stock par matière, consommation estimée, fraîcheur des pesées (cartes à taille fixe) ;
  colonne de droite : stock par couleur et bobines dormantes (les deux listes qui peuvent grandir)
- Stock par couleur : groupes repliables par matière (total visible, un clic déplie les couleurs),
  boutons « Tout déplier / Tout replier », état conservé à l'actualisation
- Bobines dormantes : toutes les bobines sont listées (plus de limite à 20), dans une liste à hauteur limitée
  avec défilement et en-tête de colonnes fixe
- Une seule colonne sous 1024 px, dans l'ordre : matière, consommation, fraîcheur, couleur, dormantes

## 1.11.0 — octobre 2026 — onglet Stats

- Nouvel onglet **Stats** (menu latéral, raccourci clavier `s`) : stock par matière et par couleur
  (bobines, entamées, poids restant, valeur), consommation estimée, fraîcheur des pesées, bobines dormantes
- Consommation estimée = baisses de poids entre deux pesées sur la période choisie (3, 6, 12 mois ou tout),
  avec coût estimé d'après le prix de chaque bobine. La première pesée de chaque bobine (écart avec le poids
  théorique de départ) et les pesées où le poids remonte sont ignorées ; la date d'une consommation est celle
  de la pesée, donc l'estimation est d'autant moins précise que les pesées sont espacées
- Bobines dormantes : bobines avec du filament restant et sans baisse de poids mesurée sur la période
  (une baisse inférieure à la tolérance de l'inventaire est considérée comme du bruit de balance)
- Fraîcheur : répartition des bobines actives selon l'âge de leur dernière pesée ou validation d'inventaire
  (seuil = délai de l'inventaire)
- Aucune modification du schéma de la base ; nouvelle route `GET /api/stats?months=0|3|6|12`

## 1.10.4 — octobre 2026 — historique des pesées : carte « Consommé total » retirée

- La carte « Consommé total » restait à 0 (calcul à l'envers, sans objet depuis la suppression du suivi
  des impressions) : elle est retirée. La colonne « Écart » du tableau et le graphique donnent la même information

## 1.10.3 — octobre 2026 — lien bobine principale ↔ partielles (vue Grille)

- Bobine partielle : pastille « ↳ de N° 12 » (ou le nom si la principale n'a pas de numéro) ; un clic fait
  défiler jusqu'à la principale et la fait clignoter. Si la principale est archivée : « ↳ principale archivée »
- Bobine principale : pastille « 2 partielles » (clic = les partielles clignotent) et ligne
  « Σ 980 g restants avec les partielles » (principale + partielles non archivées, comme en vue Liste)
- Survol d'une carte : toute la famille est mise en évidence ; filet de couleur du filament sur le bord gauche
  des cartes d'une même famille

## 1.10.2 — octobre 2026 — N° de bobine toujours visible

- Vue Grille des filaments : le N° de bobine est affiché dans un badge dédié (fond neutre, police plus grande),
  en haut à gauche de la carte, et n'est plus tronqué sur les bobines partielles ou en stock bas
- Les étiquettes (Stock bas, Partielle, NFC) passent sur une ligne à part, qui revient à la ligne si besoin
- Bobine sans numéro : « N° — » discret, pour garder les cartes alignées

## 1.10.1 — octobre 2026 — année dans les dates

- Toutes les dates avec heure s'affichent avec l'année, au format 01.10.2026 19:21 : cartes,
  historique des pesées de la bobine, fenêtre « Pesée incohérente », historique NFC, onglet Historique
- Cartes : la date de dernière pesée est affichée seule (infobulle « Dernière pesée »), pour tenir
  à côté du bouton ; le pied de carte passe à la ligne si la place manque (il débordait vers 1100 px)

## 1.10.0 — octobre 2026 — inventaire des bobines

- Outils › Inventaire : liste des bobines actives dont le poids est à vérifier, regroupées par priorité
  - Valeurs incohérentes : poids qui remonte d'une pesée à l'autre (au-delà de la tolérance),
    pesée sous la tare, poids restant supérieur au poids total
  - Données à compléter : tare manquante, bobine à 0 g non archivée
  - Pesées anciennes : jamais pesée, ou dernière pesée / validation plus vieille que le délai
- Actions : Peser (note « Inventaire » pré-remplie), Confirmer (valide le poids sans pesée, remet le délai
  à zéro, tracé dans le journal mais pas dans l'historique des pesées), Fiche, Archiver
- Compteur de bobines à vérifier sur le bouton Outils
- Paramètres › Apparence : activation, délai (90 jours par défaut), tolérance (10 g par défaut)
- Cartes : la date de dernière pesée affiche l'année quand ce n'est pas l'année en cours
- Base : colonne filaments.inventory_checked_at (ajoutée automatiquement à la mise à jour)

## 1.9.1 — septembre 2026 — lien vers PrepFlow

- Bouton « Ouvrir PrepFlow » dans la barre du haut, à côté du bouton clair/sombre
- Affiché seulement si PrepFlow est installé et répond sur /prepflow/ (vérification au chargement)
- Service worker : n'intercepte plus /prepflow/ ni /adminer/. Auparavant, ses règles de cache
  s'appliquaient aussi à PrepFlow (même hôte) et pouvaient servir une réponse d'API PrepFlow
  périmée sur réseau lent. Nom du cache changé pour purger ces entrées.

## 1.9.0 — septembre 2026 — sauvegarde de la base PrepFlow

- Chaque sauvegarde contient aussi prepflow.sql.gz, dump de la base de PrepFlow réalisé avec les
  identifiants de /opt/prepflow/backend/.env (mot de passe transmis par MYSQL_PWD, jamais affiché)
- Non bloquant : si PrepFlow n'est pas installé, rien n'est fait ; si le dump échoue, la sauvegarde
  FilaFlow est conservée et l'échec apparaît dans le rapport email (« [OK, base PrepFlow manquante] »)
- Rapport email : ligne « Base PrepFlow » ; Paramètres › Sauvegarde : colonne « PrepFlow »
- system.tar.gz inclut le .env et le service systemd de PrepFlow
- docs/RECONSTRUCTION.md : nouvelle étape PrepFlow, copie du bloc Nginx /prepflow/ avec la configuration

## 1.8.2 — septembre 2026 — procédure de reconstruction restructurée

- docs/RECONSTRUCTION.md en trois temps : récupérer, installer, restaurer, puis vérifier
- Nouvelle étape « Installations préalables » : mise à jour du système, git, Docker et Compose,
  Cockpit, log2ram (méthode officielle via le dépôt APT de son auteur), un seul redémarrage
- Contrôle des paquets oubliés : comparaison avec l'inventaire de l'ancien Pi (system-info.txt)
- Dossier de travail ~/restore au lieu de /tmp (vidé au redémarrage) ; LISEZMOI.txt aligné

## 1.8.1 — septembre 2026 — procédure de reconstruction

- Nouveau docs/RECONSTRUCTION.md : reconstruire le Pi sur une carte SD neuve à partir des
  sauvegardes du NAS (restauration du .env avant install.sh, base, Nginx et certificat, réseau,
  Adminer, outils système, vérifications) ; lien depuis le README et depuis LISEZMOI.txt
- system.tar.gz inclut désormais /etc/mysql (bind-address nécessaire à Adminer)

## 1.8.0 — septembre 2026 — sauvegarde de la configuration système

- Chaque sauvegarde contient désormais system.tar.gz à côté de database.sql.gz : configuration
  Nginx et certificats, .env (identifiants de la base et clé de chiffrement), stack Docker
  Adminer, service systemd, réseau, crontabs, config.txt/cmdline.txt, plus un inventaire
  (system-info.txt : paquets, services, conteneurs, versions) et une procédure de reconstruction
  (LISEZMOI.txt). Archive en mode 600 : elle contient des secrets.
- Un échec de l'archive système ne fait pas échouer la sauvegarde : il est signalé dans le
  rapport email (« config système manquante ») et dans les logs
- Tableau des sauvegardes : colonne « Système »
- .env.example mis à jour (valeurs FilaFlow)

## 1.7.1 — septembre 2026 — PrintFlow retiré du Pi

- Suppression de scripts/migrate-from-printflow.sh (migration terminée)
- install.sh : plus de détection ni d'arrêt de PrintFlow
- setup-https.sh : certificat au nom d'hôte du Pi (plus de printflow.local codé en dur) ;
  si Nginx est déjà en HTTPS, seul le certificat est régénéré et la configuration
  existante (Adminer, Cockpit…) est conservée
- Onglet Système : champ « version PrintFlow » retiré de l'API
- README mis à jour (sections migration et retour à PrintFlow retirées)

## 1.7.0 — septembre 2026 — rapport de sauvegarde par email

- Paramètres › Sauvegarde : rapport par email « Après chaque sauvegarde », « En cas d'erreur
  uniquement » ou « Désactivé », configuration SMTP (mot de passe chiffré) et bouton « Envoyer un test »
- Nouveau module backend/mailer.js (nodemailer), limité au rapport de sauvegarde
- Correction : un échec de mysqldump était masqué par gzip et la sauvegarde notée « OK » avec
  un fichier vide (pipefail + contrôle de taille) ; le dossier de la sauvegarde ratée est supprimé
- Correction : le message d'erreur de sauvegarde ne contient plus le mot de passe de la base
- Correction : désactiver/réactiver la sauvegarde ne réinitialise plus la configuration NAS
  (seuls les champs envoyés sont enregistrés)

## 1.6.2 — septembre 2026 — élagage des restes PrintFlow

- Sauvegarde : dump de la base uniquement (sections photos et bibliothèque retirées),
  type « Complète » ; tableau des sauvegardes réduit à Date, Type et BDD
- Export complet : base + configuration, `_export_version` lu depuis package.json
- Restauration : branche « bibliothèque » retirée
- Suppression du code mort : ancien format de sauvegarde en fichiers .sql à plat
  (fonctions de rétention/liste, routes download et delete, fonctions front orphelines)
- Historique : libellés limités aux entités FilaFlow (Filament, NFC, Paramètres)
- Updater : exclusions `prints` et `library` retirées
- CSS : styles imprimantes retirés
- Réglages orphelins à supprimer en base : backup_library_enabled, library_path, prints_photo_path

## 1.6.1 — septembre 2026

- Correction : une puce inconnue posée sur le lecteur NFC ne déclenchait rien si la fenêtre NFC
  n'était pas déjà ouverte. Une notification « Puce inconnue — non liée » s'affiche désormais,
  avec « Lire la puce » (lecture et création de fiche ELEGOO) et « Lier à une bobine »
- Balance : la notification de puce inconnue propose « Nouvelle fiche » (liée à la puce)
  et « Lier à une bobine », au lieu d'un simple message
- Notification « bobine détectée » (puce connue) harmonisée avec le style Atelier
- Sélecteur de liaison : les bobines sans puce sont listées en premier

## 1.6.0 — septembre 2026 — suggestions de saisie

- Fiche filament : les champs « Nom couleur » et « Marque » proposent les valeurs déjà utilisées
- Si la saisie correspond à une valeur existante écrite autrement (casse, accents, espaces),
  indication « Déjà utilisé sous la forme … » avec correction en un clic
- Pour chaque nom, l'orthographe proposée est la plus fréquente dans l'inventaire
- Création depuis une puce ELEGOO : le nom de couleur approché reprend l'orthographe existante

## 1.5.0 — septembre 2026 — fiche créée depuis une puce ELEGOO

- Fenêtre NFC › « Lire la puce » : sur une puce ELEGOO non liée, bouton
  « Créer la fiche depuis cette puce »
- Fiche pré-remplie : nom (sous-type + couleur), marque ELEGOO, matière, sous-type, couleur,
  nom de couleur approché, températures buse, diamètre, poids ; tout reste modifiable
- À l'enregistrement, la puce est liée automatiquement à la nouvelle bobine

## 1.4.0 — septembre 2026 — pesées en temps réel

- Balance connectée : dès qu'une bobine est pesée, une notification apparaît sur tous les écrans
  ouverts (nom, couleur, poids restant, % et variation depuis la dernière pesée)
- La carte de la bobine se met à jour sans recharger la page, avec une brève surbrillance ;
  aucun rafraîchissement pendant qu'une fenêtre ou un menu est ouvert
- Puce inconnue posée sur la balance : notification avec l'UID pour pouvoir la lier
- Les pesées manuelles mettent aussi à jour les autres écrans ouverts
- Barre latérale : heure de dernière pesée actualisée immédiatement
- Diffusion via le flux temps réel existant (SSE du module NFC), sans nouvelle dépendance

## 1.3.1 — septembre 2026

- Fenêtre NFC : le bouton « Dump » devient « Lire la puce » et reste disponible dans tous les cas —
  puce liée, puce inconnue (ex. bobine ELEGOO d'origine) et juste après une écriture ELEGOO
- Lecture unifiée : format ELEGOO décodé et format FilaFlow (remplace l'ancien bouton « Lire les données »),
  données brutes des pages 16-24 dans un bloc repliable

## 1.3.0 — septembre 2026 — format ELEGOO complet

Tables reprises de github.com/Savion/elegoo-rfid-editor, croisées avec github.com/DnG-Crafts/ELG-RFID.

- 15 matières ELEGOO (ajout de CPE, BVOH, EVA, PP, PPA, PPS ; HIPS a désormais son vrai code
  au lieu d'être codé en ABS) et 50 sous-types officiels
- Fiche filament : liste des sous-types filtrée selon la matière, avec la mention
  « non affiché CC2 » pour les sous-types écrits sur la puce mais ignorés par l'imprimante
- Correction : températures buse ≥ 256 °C (ASA, PC, PA…) mal encodées
  (ex. 260 °C écrit comme 4 °C) — désormais 2 × 16 bits big-endian
- Correction : une bobine non-PLA sans sous-type était codée avec le sous-type PLA
  (0x0000) ; elle reçoit maintenant la variante standard de sa famille (PETG → 0x0100…)
- Correction : sous-types estimés erronés (PA-CF, ASA-CF, ABS-CF, TPU 87A…) remplacés par les codes officiels
- Page 22 laissée à zéro comme sur les puces d'origine (au lieu de températures plateau supposées)
- Contrôle de cohérence matière / sous-type à l'écriture, avec avertissements affichés
- Dump NFC : décodage lisible d'une puce ELEGOO (matière, sous-type, couleur, températures, poids)
- Migration automatique des anciens libellés de sous-types vers les noms officiels
- Code de l'encodage regroupé dans `backend/elegoo.js`

## 1.2.0 — septembre 2026 — regroupement par couleur

- Écran Filaments : nouveau sélecteur « Regrouper » (Aucun / Matière / Couleur), en vue Grille
  comme en vue Liste ; le choix est mémorisé séparément pour chaque vue
- Regroupement sur le champ « Nom couleur » des fiches, insensible à la casse, aux accents et
  aux espaces (« Noir », « noir » et « noir  » forment un seul groupe) ; groupe « Sans couleur » en fin
- Chaque groupe affiche les pastilles des teintes qu'il contient et son nombre de bobines ;
  un clic sur l'en-tête filtre sur ce groupe (pastille « Couleur : … ✕ » pour revenir)
- Tri : l'option « Matière » devient « Par défaut »

## 1.1.2 — septembre 2026

- Paramètres › Système : suppression de la jauge « SSD USB (/mnt/data) », le disque externe
  n'étant plus utilisé (elle affichait en réalité l'espace de la carte SD une fois le disque retiré).
  La jauge disque est renommée « Carte SD ».

## 1.1.1 — septembre 2026 — mises à jour visibles immédiatement

- PWA : stratégie « réseau d'abord » pour les pages, scripts et styles ; le cache ne sert plus
  qu'en cas de coupure réseau (délai de bascule 4 s). Une nouvelle version s'affiche dès le
  premier chargement, sans Ctrl+F5.
- Polices et bibliothèques externes toujours servies depuis le cache (fichiers immuables)
- Le service worker n'intercepte plus l'API ni le flux NFC (SSE)
- Rechargement automatique unique quand une nouvelle version du service worker prend la main
- Flux NFC recyclé toutes les 60 s avec reconnexion silencieuse : débloque la transition
  depuis l'ancien service worker, sans clignotement du badge NFC

## 1.1.0 — septembre 2026 — look « Atelier »

- Nouvelle identité visuelle : graphite par défaut, accent orange « Signal », variante claire « béton »
- Typographies auto-hébergées (Barlow Condensed, IBM Plex Mono, IBM Plex Sans) : aucun appel externe
- Écran Filaments en grille de cartes : anneau dans la couleur réelle du filament, poids et longueur
  restants, date de la dernière pesée, étiquettes Stock bas / NFC / Partielle / Archivée
- Vue Liste (tableau) toujours disponible via le sélecteur Grille / Liste (choix mémorisé)
- Filtres par matière en pastilles, tri Matière / Stock restant / Nom
- Bandeau de stock bas à rayures de signalisation
- Barre supérieure allégée : actions secondaires regroupées dans le menu « Outils »
- État du lecteur NFC et de la dernière pesée de la balance dans la barre latérale
- Mobile : cartes compactes et barre d'actions « Lecteur NFC » / « Pesée »
- API : la liste des filaments renvoie la date de dernière pesée (`last_weighed_at`)

## 1.0.0 — septembre 2026

Première version de FilaFlow, dérivée de PrintFlow-3D v2.9.10.

- Recentrage sur la gestion des filaments : inventaire, pesées, balance TigerTag Scale, NFC
- Supprimés : impressions, imprimantes, planning, devis, projets, bibliothèque 3D, galerie, statistiques,
  maintenance, consommables, kiosque, Telegram, PixelIt, prises Tapo, Spoolman, rapport hebdomadaire,
  recherche globale, aide en ligne
- Nouveau bandeau « stock faible » en tête de la liste des filaments (remplace l'alerte du tableau de bord)
- Sauvegardes : préfixe `filaflow_` et dossier par défaut `/filaflow` (plus de risque d'effacer celles de PrintFlow)
- Routes API inconnues : réponse 404 JSON au lieu de la page d'accueil
- Scripts : installation compatible avec un Pi PrintFlow existant, migration des données, patch
- `node_modules` et `.env` ne sont plus versionnés
- Webhook de la balance inchangé (même route, même format)
- Sécurité : l'authentification s'applique désormais aux requêtes relayées par Nginx
  (auparavant toutes considérées comme locales). Seules les requêtes lancées sur le Pi
  lui-même restent exemptées.
- Balance : webhook exempté de l'authentification de l'interface, avec jeton optionnel
  (`?token=…` ou en-tête `X-Webhook-Token`) configurable dans Paramètres → Balance
- Poids de bobines de référence par défaut insérés uniquement à la première installation
- Service systemd : limite de redémarrages placée dans la section [Unit]
- Connexion : rechargement automatique après login, jeton envoyé aussi sur les
  téléchargements et restaurations

Historique de PrintFlow : voir le dépôt printflow-3d.
