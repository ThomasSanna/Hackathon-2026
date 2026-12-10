# Schéma de base de données (PostgreSQL)

Proposition de modèle de données pour FiereLink, construite à partir de la problématique (`04-fierelink-problem-statement.md`) et des fichiers de `LISTING FOIRE/`. Implémentation prévue avec SQLAlchemy et Alembic (voir `README.md`).

## Principes

- **Multi-associations** : plusieurs associations (Corse, puis Italie) partagent l'application. Les données d'une association sont isolées par `organization_id`.
- **Comptes uniques, rôles par association** : une personne a un seul compte (`users`) et un rôle différent dans chaque association (`memberships`). Un exposant peut participer à des foires de plusieurs associations.
- **Multilingue** : français, italien, corse. Les textes affichés au public (programme, offres locales, annonces) sont stockés en JSONB `{"fr": "...", "it": "...", "co": "..."}`.
- **Pays différents** : identifiants légaux, documents obligatoires et tarifs sont paramétrables par association ou par foire, rien n'est codé en dur pour la France.
- **Une ligne par entité, une ligne par participation annuelle** : un exposant ou un sponsor existe une fois, chaque édition crée une inscription ou une commande. Cela supprime les doublons des fichiers Excel et garde l'historique.
- **Statuts en enum** : les statuts en texte libre ("dossier complet", "RAPPELER", "PAS REGLE"…) deviennent des valeurs normalisées.
- **RGPD** : consentement horodaté, suppression logique (`deleted_at`) puis anonymisation, données personnelles limitées aux tables `users`, `exhibitors`, `sponsors`, `suppliers`.

Toutes les tables ont `id` (UUID), `created_at`, `updated_at`. Les montants sont en `numeric(10,2)`, devise EUR.

## Vue d'ensemble

```mermaid
erDiagram
    organizations ||--o{ memberships : ""
    users ||--o{ memberships : ""
    organizations ||--o{ fairs : ""
    fairs ||--o{ sites : ""
    sites ||--o{ zones : ""
    zones ||--o{ stands : ""
    users ||--o| exhibitors : ""
    exhibitors ||--o{ exhibitor_registrations : ""
    fairs ||--o{ exhibitor_registrations : ""
    stands ||--o{ exhibitor_registrations : ""
    fairs ||--o{ program_events : ""
    fairs ||--o{ shifts : ""
    shifts ||--o{ shift_assignments : ""
    users ||--o{ shift_assignments : ""
    fairs ||--o{ sponsorships : ""
    sponsors ||--o{ sponsorships : ""
    fairs ||--o{ orders : ""
    suppliers ||--o{ orders : ""
    orders ||--o{ order_lines : ""
    organizations ||--o{ grant_applications : ""
    funders ||--o{ grant_applications : ""
    organizations ||--o{ organization_documents : ""
    fairs ||--o{ surveys : ""
    surveys ||--o{ survey_questions : ""
    survey_questions ||--o{ survey_question_options : ""
    surveys ||--o{ survey_responses : ""
    survey_responses ||--o{ survey_answers : ""
```

## 1. Associations, comptes et paramétrage

| Table | Colonnes principales |
|---|---|
| `organizations` | name, slug, country (ISO, `FR`/`IT`), default_locale (`fr`, `it`, `co`), legal_id_type, legal_id (SIRET, codice fiscale…), federation (ex. FFRAAC), address, logo_path, bank_iban |
| `users` | email (unique), password_hash, full_name, phone, locale, birth_year (optionnel), consent_at, last_login_at, deleted_at |
| `memberships` | user_id, organization_id, role (`admin`, `organizer`, `volunteer`, `exhibitor`, `board_member`), joined_at. Unique (user_id, organization_id, role) |
| `document_types` | organization_id, code, label (JSONB), applies_to (`exhibitor`, `organization`, `grant`), required, has_expiry. Ex. FR : `kbis`, `rc_pro`, `ffraac_declaration` ; IT : `visura_camerale`, `durc` |

## 2. Foires, lieux et stands (module Programme et emplacements)

| Table | Colonnes principales |
|---|---|
| `fairs` | organization_id, name (JSONB), edition (ex. 30), start_date, end_date, expected_attendance, actual_attendance, status (`draft`, `registrations_open`, `registrations_closed`, `live`, `archived`), registration_deadline |
| `fair_pricing` | fair_id, base_fee (50 €), base_meters (3), extra_meter_fee (10 €), electricity_fee (0 en 2027, 30 € en 2026), payment_cashing_date |
| `sites` | fair_id, name (`VEZZANI`, `PADULA`), address, latitude, longitude |
| `zones` | site_id, type (`stands`, `kitchen`, `bar`, `stage`, `kids`, `parking`, `first_aid`, `toilets`, `reception`), name (JSONB), capacity, map_geometry (JSONB) |
| `stands` | zone_id, number, length_m, has_electricity, map_geometry (JSONB) |
| `program_events` | fair_id, zone_id, order_id (nullable, ex. animation enfants réservée), title (JSONB), description (JSONB), category (`concert`, `demo`, `kids`, `meal`, `ceremony`, `other`), starts_at, ends_at, is_public |

### Exposants

| Table | Colonnes principales |
|---|---|
| `exhibitors` | user_id (unique, le compte qui gère la fiche), company_name, legal_id_type (`siret`, `partita_iva`, `codice_fiscale`, `other`), legal_id, legal_id_valid (bool, contrôle de format), activity_category (`food`, `wood_craft`, `misc_craft`, `cosmetics`, `institution`, `forestry`…), activity_detail, address, postal_code, city, country, website |
| `exhibitor_quality_labels` | exhibitor_id, label (AOP, bio, Marque Corse…) |
| `exhibitor_registrations` | exhibitor_id, fair_id, stand_id (nullable), status (`draft`, `submitted`, `incomplete`, `to_call_back`, `complete`, `confirmed`, `rejected`, `cancelled`), products, linear_meters, needs_gazebo, needs_electricity, electricity_voltage, does_demonstration, demonstration_description, is_paid_partnership, fee_amount (calculé depuis `fair_pricing`), submitted_at, validated_by, notes |
| `registration_documents` | registration_id, document_type_id, file_path, uploaded_at, validated_at, expires_at |

L'exposant ne peut modifier son inscription qu'en `draft` ou `incomplete`. `fee_amount` = base_fee + max(0, linear_meters − base_meters) × extra_meter_fee + electricity_fee.

## 3. Bénévoles

| Table | Colonnes principales |
|---|---|
| `skills` | organization_id, code, label (JSONB). Ex. bar, cuisine, parking, accueil, montage, secours, démarchage sponsors, réseaux sociaux |
| `volunteer_skills` | user_id, skill_id, level (1 à 3) |
| `availabilities` | user_id, fair_id, starts_at, ends_at |
| `shifts` | fair_id, zone_id, program_event_id (nullable), title (JSONB), starts_at, ends_at, required_count, required_skill_id (nullable) |
| `shift_assignments` | shift_id, user_id, status (`proposed`, `accepted`, `declined`, `done`, `no_show`), hours_done |
| `tasks` | fair_id, title, description, assignee_id, due_date, status (`todo`, `doing`, `done`). Tâches de préparation hors créneau : démarcher un sponsor, rappeler un exposant, monter un dossier de subvention |

`hours_done` sert aussi à valoriser le bénévolat dans les dossiers de subvention (voir section 7).

## 4. Communication

| Table | Colonnes principales |
|---|---|
| `local_offers` | organization_id, fair_id (nullable), type (`accommodation`, `restaurant`, `activity`), name, description (JSONB), address, phone, url, latitude, longitude |
| `announcements` | fair_id, title (JSONB), body (JSONB), audience (`public`, `volunteers`, `exhibitors`, `sponsors`), published_at |
| `invitations` | organization_id, fair_id (nullable), email ou phone, role, token, sent_at, accepted_at, invited_by |

## 5. Sponsors et livret

| Table | Colonnes principales |
|---|---|
| `sponsors` | organization_id, company_name, contact_name, email, phone, address, is_institution |
| `ad_formats` | fair_id, code (`quarter`, `half`, `full`, `inside_back_cover`, `back_cover`), page_fraction (0.25, 0.5, 1), width_mm, height_mm, price |
| `sponsorships` | sponsor_id, fair_id, type (`booklet_ad`, `donation`, `raffle_prize`, `in_kind`), ad_format_id (nullable), pages (pour les institutionnels qui prennent plusieurs pages), amount, canvassed_by (user_id du bénévole démarcheur), visual_status (`same_as_last_year`, `new_received`, `missing`), visual_path, invoice_number, invoice_sent_at, booklet_delivered_at, status (`contacted`, `agreed`, `invoiced`, `paid`, `declined`) |

## 6. Commandes et logistique

| Table | Colonnes principales |
|---|---|
| `suppliers` | organization_id, name, category (`drinks`, `food`, `tent_rental`, `toilet_rental`, `kids_entertainment`, `security`, `sound_light`, `other`), contact_name, phone, email |
| `orders` | fair_id, supplier_id, category, title, status (`to_order`, `ordered`, `confirmed`, `delivered`, `returned`, `cancelled`), ordered_at, delivery_at, return_at, zone_id, total_amount, responsible_id |
| `order_lines` | order_id, label, quantity, unit, unit_price |
| `order_documents` | order_id, type (`quote`, `invoice`, `delivery_note`), file_path |

## 7. Subventions

Objectif : ne plus refaire chaque dossier à la main. Les pièces administratives sont déposées une fois, les chiffres sont calculés depuis les autres modules.

| Table | Colonnes principales |
|---|---|
| `organization_documents` | organization_id, document_type_id (statuts, RIB, avis SIRENE, PV d'AG, rapport financier, attestation d'assurance…), file_path, valid_from, expires_at |
| `funders` | organization_id, name (Collectivité de Corse, ODARC, commune, Région Sardaigne, fonds européens…), type (`public`, `private`, `eu`), contact, portal_url |
| `grant_calls` | funder_id, title, opens_at, deadline, max_amount, required_document_type_ids (array), notes |
| `grant_applications` | organization_id, fair_id, funder_id, grant_call_id (nullable), status (`to_prepare`, `in_progress`, `submitted`, `granted`, `partially_granted`, `rejected`, `report_due`, `closed`), amount_requested, amount_granted, submitted_at, decision_at, paid_at, report_due_at, responsible_id |
| `grant_application_documents` | grant_application_id, organization_document_id ou file_path, document_type_id |

Données générées automatiquement pour un dossier :

- **Budget prévisionnel ou réalisé** : dépenses = `orders` ; recettes = `exhibitor_registrations` + `sponsorships` + autres `grant_applications`.
- **Valorisation du bénévolat** (contributions volontaires en nature) : somme de `shift_assignments.hours_done` × taux horaire.
- **Bilan d'activité** : nombre d'exposants par catégorie, part de producteurs locaux, fréquentation, nombre de bénévoles et de jeunes bénévoles, programme réalisé.
- **Rappels** : échéances `grant_calls.deadline`, `report_due_at`, pièces expirées dans `organization_documents`.

## 8. Paiements

| Table | Colonnes principales |
|---|---|
| `payments` | organization_id, payable_type (`registration`, `sponsorship`, `grant`), payable_id, amount, method (`klarna`, `cheque`, `transfer`, `cash`), reference (n° de chèque ou id Klarna), status (`pending`, `paid`, `failed`, `refunded`), received_at, cashed_at |

## 9. Sondage visiteurs

Objectif : connaître le public de chaque foire (âge, provenance, comment il a connu la foire…) pour mieux cibler la communication. Le sondage est anonyme : aucun compte, aucun nom, aucune adresse IP stockée.

| Table | Colonnes principales |
|---|---|
| `survey_templates` | organization_id, name, description. Modèle réutilisé d'une édition à l'autre pour comparer les années |
| `surveys` | fair_id, template_id (nullable), title (JSONB), public_slug (lien et QR code), status (`draft`, `open`, `closed`), opens_at, closes_at |
| `survey_questions` | survey_id (ou template_id), position, type (`single_choice`, `multiple_choice`, `scale_1_5`, `number`, `short_text`), label (JSONB), help_text (JSONB), required, stat_key (nullable) |
| `survey_question_options` | question_id, position, code, label (JSONB) |
| `survey_responses` | survey_id, submitted_on (date seule, sans heure), locale, channel (`qr_code`, `link`, `volunteer_tablet`) |
| `survey_answers` | response_id, question_id, option_id (nullable), value_number (nullable), value_text (nullable, 300 caractères max) |

`stat_key` identifie les questions standard, pour que les statistiques se comparent entre éditions et entre associations même si le libellé change :

| stat_key | Exemple de choix |
|---|---|
| `age_bracket` | moins de 18, 18–25, 26–40, 41–60, 61–75, plus de 75 |
| `discovery_channel` (choix multiple) | bouche-à-oreille, Facebook, Instagram, affiche, livret, presse, radio, office de tourisme, panneau routier, exposant, autre |
| `origin` | commune ou alentours, reste du département, autre département de Corse, France continentale, Italie, autre pays |
| `group_type` | seul, en couple, en famille avec enfants, entre amis, en groupe organisé |
| `visit_count` | première visite, 2 à 5 fois, plus de 5 fois |
| `stay` | journée, nuit dans un hébergement local, résident |
| `satisfaction` | échelle de 1 à 5 |
| `next_year` | texte court : ce qu'ils aimeraient trouver l'an prochain |

Règles :

- **Anonymat** : pas de lien avec `users`. Un visiteur qui veut recevoir le programme de l'an prochain s'inscrit à part (table `consents` / newsletter), sans lien avec ses réponses.
- **Doublons** : un marqueur local dans le navigateur et une limite de débit en mémoire, sans conserver l'IP.
- **Mode tablette** : un bénévole peut faire remplir le sondage sur une tablette à l'entrée, hors connexion (PWA), pour les visiteurs peu à l'aise avec le téléphone.
- **Accessibilité** : 8 questions maximum, une question par écran, gros boutons, disponible en français, italien et corse.
- **Statistiques** : agrégées par foire, par édition et par `stat_key`, avec croisements (ex. canal de découverte × tranche d'âge). Un croisement de moins de 5 réponses n'est pas affiché, pour éviter de reconnaître quelqu'un.
- **Texte libre** : peut contenir des données personnelles malgré la consigne. Visible par les organisateurs uniquement, exclu des exports publics, supprimé après 2 ans. Les réponses à choix sont conservées sans limite car anonymes.

## Reprise des fichiers existants

| Fichier | Tables cibles |
|---|---|
| `LISTING EXPOSANTS.xlsx`, `fichier exposant 2025/2026.xlsx` | `exhibitors`, `exhibitor_registrations`, `stands` (fusion des doublons par SIRET puis nom normalisé) |
| `Sponsors livret 2025.xlsx` | `sponsors`, `sponsorships`, `payments` (colonnes QUI/DEMARCHEUR → `canvassed_by`, nb pages → `pages`) |
| `DOSSIER EXPOSANT`, `Fiche FFRAAC`, `INSCRIPTION LIVRET` | `fair_pricing`, `ad_formats`, `document_types` |

Les SIRET invalides sont importés avec `legal_id_valid = false` et les e-mails mal formés sont mis de côté pour correction, plutôt que rejetés.
