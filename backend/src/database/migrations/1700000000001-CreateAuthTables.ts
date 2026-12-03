import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAuthTables1700000000001 implements MigrationInterface {
  name = 'CreateAuthTables1700000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(191) NULL,
        phone VARCHAR(30) NULL,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('farmer', 'buyer', 'reporter', 'admin') NOT NULL DEFAULT 'farmer',
        status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
        preferred_language ENUM('en', 'ur') NOT NULL DEFAULT 'en',
        verification_status ENUM('unverified', 'pending', 'verified') NOT NULL DEFAULT 'unverified',
        refresh_token_hash VARCHAR(255) NULL,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE INDEX uq_users_email (email),
        UNIQUE INDEX uq_users_phone (phone),
        INDEX idx_users_role_status (role, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE farmer_profiles (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id INT UNSIGNED NOT NULL,
        farm_name VARCHAR(150) NULL,
        district VARCHAR(100) NULL,
        address VARCHAR(255) NULL,
        latitude DECIMAL(10, 7) NULL,
        longitude DECIMAL(10, 7) NULL,
        show_phone_publicly TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE INDEX uq_farmer_profiles_user_id (user_id),
        INDEX idx_farmer_profiles_district (district),
        CONSTRAINT fk_farmer_profiles_user
          FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await queryRunner.query(`
      CREATE TABLE buyer_profiles (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT,
        user_id INT UNSIGNED NOT NULL,
        business_name VARCHAR(150) NULL,
        business_type VARCHAR(100) NULL,
        district VARCHAR(100) NULL,
        verification_status ENUM('unverified', 'pending', 'verified') NOT NULL DEFAULT 'unverified',
        show_phone_publicly TINYINT(1) NOT NULL DEFAULT 0,
        created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (id),
        UNIQUE INDEX uq_buyer_profiles_user_id (user_id),
        INDEX idx_buyer_profiles_district (district),
        CONSTRAINT fk_buyer_profiles_user
          FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS buyer_profiles`);
    await queryRunner.query(`DROP TABLE IF EXISTS farmer_profiles`);
    await queryRunner.query(`DROP TABLE IF EXISTS users`);
  }
}
