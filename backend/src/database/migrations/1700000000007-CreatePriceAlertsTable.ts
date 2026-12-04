import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePriceAlertsTable1700000000007 implements MigrationInterface {
  name = 'CreatePriceAlertsTable1700000000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE price_alerts (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id INT UNSIGNED NOT NULL,
        crop_id INT UNSIGNED NOT NULL,
        mandi_id INT UNSIGNED NULL,
        condition_type ENUM('above', 'below') NOT NULL DEFAULT 'above',
        unit_code VARCHAR(30) NOT NULL DEFAULT 'maund',
        target_price DECIMAL(12, 2) NOT NULL,
        target_price_per_kg DECIMAL(12, 4) NOT NULL,
        active TINYINT(1) NOT NULL DEFAULT 1,
        last_triggered_at DATETIME(6) NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        INDEX idx_price_alerts_user (user_id, active),
        INDEX idx_price_alerts_crop_mandi (crop_id, mandi_id, active),
        CONSTRAINT fk_price_alerts_user
          FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        CONSTRAINT fk_price_alerts_crop
          FOREIGN KEY (crop_id) REFERENCES crops (id) ON DELETE CASCADE,
        CONSTRAINT fk_price_alerts_mandi
          FOREIGN KEY (mandi_id) REFERENCES mandis (id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS price_alerts`);
  }
}
