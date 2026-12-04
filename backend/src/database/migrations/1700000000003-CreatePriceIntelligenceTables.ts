import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePriceIntelligenceTables1700000000003
  implements MigrationInterface
{
  name = 'CreatePriceIntelligenceTables1700000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE market_prices (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        crop_id INT UNSIGNED NOT NULL,
        mandi_id INT UNSIGNED NOT NULL,
        unit_id INT UNSIGNED NOT NULL,
        grade VARCHAR(40) NOT NULL DEFAULT 'Standard',
        price DECIMAL(12, 2) NOT NULL,
        normalized_price_per_kg DECIMAL(12, 4) NOT NULL,
        observed_at DATETIME(6) NOT NULL,
        source VARCHAR(150) NOT NULL,
        status ENUM('pending', 'verified', 'rejected', 'flagged') NOT NULL DEFAULT 'pending',
        entered_by INT UNSIGNED NOT NULL,
        reviewed_by INT UNSIGNED NULL,
        reviewed_at DATETIME(6) NULL,
        review_note VARCHAR(255) NULL,
        is_sample_data TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        INDEX idx_market_prices_lookup (crop_id, mandi_id, observed_at),
        INDEX idx_market_prices_status (status),
        INDEX idx_market_prices_entered_by (entered_by),
        CONSTRAINT fk_market_prices_crop
          FOREIGN KEY (crop_id) REFERENCES crops (id) ON DELETE RESTRICT,
        CONSTRAINT fk_market_prices_mandi
          FOREIGN KEY (mandi_id) REFERENCES mandis (id) ON DELETE RESTRICT,
        CONSTRAINT fk_market_prices_unit
          FOREIGN KEY (unit_id) REFERENCES crop_units (id) ON DELETE RESTRICT,
        CONSTRAINT fk_market_prices_entered_by
          FOREIGN KEY (entered_by) REFERENCES users (id) ON DELETE RESTRICT,
        CONSTRAINT fk_market_prices_reviewed_by
          FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE audit_logs (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        actor_id INT UNSIGNED NULL,
        action VARCHAR(80) NOT NULL,
        entity_type VARCHAR(60) NOT NULL,
        entity_id INT UNSIGNED NULL,
        metadata JSON NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        INDEX idx_audit_logs_entity (entity_type, entity_id, created_at),
        INDEX idx_audit_logs_actor (actor_id, created_at),
        CONSTRAINT fk_audit_logs_actor
          FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS audit_logs`);
    await queryRunner.query(`DROP TABLE IF EXISTS market_prices`);
  }
}
