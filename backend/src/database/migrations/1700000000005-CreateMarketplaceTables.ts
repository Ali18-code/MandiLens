import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMarketplaceTables1700000000005
  implements MigrationInterface
{
  name = 'CreateMarketplaceTables1700000000005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE crop_listings (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        farmer_id INT UNSIGNED NOT NULL,
        crop_id INT UNSIGNED NOT NULL,
        unit_id INT UNSIGNED NOT NULL,
        quantity DECIMAL(12, 2) NOT NULL,
        available_quantity DECIMAL(12, 2) NOT NULL,
        grade VARCHAR(40) NOT NULL DEFAULT 'Standard',
        expected_price DECIMAL(12, 2) NOT NULL,
        location VARCHAR(150) NOT NULL,
        available_from DATE NULL,
        description VARCHAR(500) NULL,
        view_count INT UNSIGNED NOT NULL DEFAULT 0,
        status ENUM('draft', 'published', 'paused', 'closed') NOT NULL DEFAULT 'published',
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        INDEX idx_crop_listings_search (crop_id, status, created_at),
        INDEX idx_crop_listings_farmer (farmer_id, status),
        CONSTRAINT fk_crop_listings_farmer
          FOREIGN KEY (farmer_id) REFERENCES users (id) ON DELETE RESTRICT,
        CONSTRAINT fk_crop_listings_crop
          FOREIGN KEY (crop_id) REFERENCES crops (id) ON DELETE RESTRICT,
        CONSTRAINT fk_crop_listings_unit
          FOREIGN KEY (unit_id) REFERENCES crop_units (id) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE offers (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        listing_id INT UNSIGNED NOT NULL,
        buyer_id INT UNSIGNED NOT NULL,
        quantity DECIMAL(12, 2) NOT NULL,
        offered_price DECIMAL(12, 2) NOT NULL,
        valid_until DATETIME(6) NOT NULL,
        note VARCHAR(300) NULL,
        status ENUM('submitted', 'countered', 'accepted', 'rejected', 'withdrawn', 'expired') NOT NULL DEFAULT 'submitted',
        last_action_by INT UNSIGNED NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        INDEX idx_offers_listing_status (listing_id, status),
        INDEX idx_offers_buyer_created (buyer_id, created_at),
        CONSTRAINT fk_offers_listing
          FOREIGN KEY (listing_id) REFERENCES crop_listings (id) ON DELETE CASCADE,
        CONSTRAINT fk_offers_buyer
          FOREIGN KEY (buyer_id) REFERENCES users (id) ON DELETE RESTRICT,
        CONSTRAINT fk_offers_last_action_by
          FOREIGN KEY (last_action_by) REFERENCES users (id) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE offer_events (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        offer_id INT UNSIGNED NOT NULL,
        actor_id INT UNSIGNED NOT NULL,
        old_status VARCHAR(30) NULL,
        new_status VARCHAR(30) NOT NULL,
        offered_price DECIMAL(12, 2) NULL,
        quantity DECIMAL(12, 2) NULL,
        note VARCHAR(300) NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        INDEX idx_offer_events_offer (offer_id, created_at),
        CONSTRAINT fk_offer_events_offer
          FOREIGN KEY (offer_id) REFERENCES offers (id) ON DELETE CASCADE,
        CONSTRAINT fk_offer_events_actor
          FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS offer_events`);
    await queryRunner.query(`DROP TABLE IF EXISTS offers`);
    await queryRunner.query(`DROP TABLE IF EXISTS crop_listings`);
  }
}
