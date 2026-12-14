import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTrustReviewsDisputesInventory1700000000011
  implements MigrationInterface
{
  name = 'CreateTrustReviewsDisputesInventory1700000000011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Add 'completed' status + completed_at timestamp to offers lifecycle
    await queryRunner.query(`
      ALTER TABLE offers
      MODIFY COLUMN status ENUM('submitted','countered','accepted','completed','rejected','withdrawn','expired')
      NOT NULL DEFAULT 'submitted'
    `);

    const cols = (await queryRunner.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'offers' AND COLUMN_NAME = 'completed_at'`,
    )) as Array<{ COLUMN_NAME: string }>;
    if (cols.length === 0) {
      await queryRunner.query(`
        ALTER TABLE offers
        ADD COLUMN completed_at DATETIME(6) NULL AFTER last_action_by
      `);
    }

    // 2. Verified post-transaction reviews (1 review per party per completed offer)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        offer_id INT UNSIGNED NOT NULL,
        reviewer_id INT UNSIGNED NOT NULL,
        reviewee_id INT UNSIGNED NOT NULL,
        rating TINYINT UNSIGNED NOT NULL,
        comment VARCHAR(500) NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE KEY uq_reviews_offer_reviewer (offer_id, reviewer_id),
        KEY idx_reviews_reviewee (reviewee_id),
        CONSTRAINT fk_reviews_offer FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE CASCADE,
        CONSTRAINT fk_reviews_reviewer FOREIGN KEY (reviewer_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_reviews_reviewee FOREIGN KEY (reviewee_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 3. Reports & disputes moderation table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS reports_disputes (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        reporter_id INT UNSIGNED NOT NULL,
        target_type ENUM('listing','offer','user') NOT NULL,
        target_id INT UNSIGNED NOT NULL,
        reason VARCHAR(120) NOT NULL,
        details VARCHAR(600) NULL,
        status ENUM('open','investigating','resolved','dismissed') NOT NULL DEFAULT 'open',
        admin_note VARCHAR(400) NULL,
        resolved_by INT UNSIGNED NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        KEY idx_disputes_status (status),
        KEY idx_disputes_target (target_type, target_id),
        CONSTRAINT fk_disputes_reporter FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_disputes_resolver FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // 4. Farm Inventory Management table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS farm_inventory (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        farmer_id INT UNSIGNED NOT NULL,
        crop_id INT UNSIGNED NOT NULL,
        unit_id INT UNSIGNED NOT NULL,
        grade VARCHAR(40) NOT NULL DEFAULT 'A',
        total_quantity DECIMAL(12,2) NOT NULL,
        sold_quantity DECIMAL(12,2) NOT NULL DEFAULT 0.00,
        harvest_date DATE NULL,
        expected_sell_date DATE NULL,
        storage_note VARCHAR(300) NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        KEY idx_inventory_farmer (farmer_id),
        CONSTRAINT fk_inventory_farmer FOREIGN KEY (farmer_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT fk_inventory_crop FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE RESTRICT,
        CONSTRAINT fk_inventory_unit FOREIGN KEY (unit_id) REFERENCES crop_units(id) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS farm_inventory');
    await queryRunner.query('DROP TABLE IF EXISTS reports_disputes');
    await queryRunner.query('DROP TABLE IF EXISTS reviews');
    await queryRunner.query('ALTER TABLE offers DROP COLUMN IF EXISTS completed_at');
    await queryRunner.query(`
      ALTER TABLE offers
      MODIFY COLUMN status ENUM('submitted','countered','accepted','rejected','withdrawn','expired')
      NOT NULL DEFAULT 'submitted'
    `);
  }
}
