import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateTransportEstimatesTable1700000000004
  implements MigrationInterface
{
  name = 'CreateTransportEstimatesTable1700000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE transport_estimates (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        origin_label VARCHAR(100) NOT NULL,
        mandi_id INT UNSIGNED NOT NULL,
        distance_km DECIMAL(8, 2) NOT NULL,
        estimated_cost DECIMAL(12, 2) NOT NULL,
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE INDEX uq_transport_origin_mandi (origin_label, mandi_id),
        INDEX idx_transport_mandi (mandi_id),
        CONSTRAINT fk_transport_estimates_mandi
          FOREIGN KEY (mandi_id) REFERENCES mandis (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS transport_estimates`);
  }
}
