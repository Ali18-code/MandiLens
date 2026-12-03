import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCatalogTables1700000000002 implements MigrationInterface {
  name = 'CreateCatalogTables1700000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE crops (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name_en VARCHAR(120) NOT NULL,
        name_ur VARCHAR(120) NULL,
        category VARCHAR(80) NOT NULL,
        active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE INDEX uq_crops_name_en (name_en),
        INDEX idx_crops_category_active (category, active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE crop_units (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        crop_id INT UNSIGNED NOT NULL,
        unit_code VARCHAR(40) NOT NULL,
        unit_label VARCHAR(80) NOT NULL,
        base_unit_factor DECIMAL(12, 4) NOT NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE INDEX uq_crop_units_crop_code (crop_id, unit_code),
        CONSTRAINT fk_crop_units_crop
          FOREIGN KEY (crop_id) REFERENCES crops (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE mandis (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(150) NOT NULL,
        city VARCHAR(100) NOT NULL,
        district VARCHAR(100) NOT NULL,
        address VARCHAR(255) NULL,
        latitude DECIMAL(10, 7) NULL,
        longitude DECIMAL(10, 7) NULL,
        active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE INDEX uq_mandis_name_city (name, city),
        INDEX idx_mandis_city_district_active (city, district, active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS mandis`);
    await queryRunner.query(`DROP TABLE IF EXISTS crop_units`);
    await queryRunner.query(`DROP TABLE IF EXISTS crops`);
  }
}
