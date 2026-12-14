import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddListingPhotosColumn1700000000008 implements MigrationInterface {
  name = 'AddListingPhotosColumn1700000000008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE crop_listings
      ADD COLUMN photo_urls JSON NULL AFTER description
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE crop_listings
      DROP COLUMN photo_urls
    `);
  }
}
