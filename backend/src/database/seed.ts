import * as bcrypt from 'bcryptjs';
import {
  PreferredLanguage,
  UserRole,
  UserStatus,
  VerificationStatus,
} from '../common/enums/user.enums';
import { CropUnit } from '../crops/entities/crop-unit.entity';
import { Crop } from '../crops/entities/crop.entity';
import { Mandi } from '../mandis/entities/mandi.entity';
import { BuyerProfile } from '../users/entities/buyer-profile.entity';
import { FarmerProfile } from '../users/entities/farmer-profile.entity';
import { User } from '../users/entities/user.entity';
import AppDataSource from './data-source';

/**
 * Idempotent demonstration seed script for MandiLens.
 * All accounts, crops, and mandis below are clearly labeled sample data for local development & demo.
 */
async function seed(): Promise<void> {
  await AppDataSource.initialize();

  try {
    const userRepo = AppDataSource.getRepository(User);
    const farmerProfileRepo = AppDataSource.getRepository(FarmerProfile);
    const buyerProfileRepo = AppDataSource.getRepository(BuyerProfile);
    const cropRepo = AppDataSource.getRepository(Crop);
    const cropUnitRepo = AppDataSource.getRepository(CropUnit);
    const mandiRepo = AppDataSource.getRepository(Mandi);

    // 1. Demonstration accounts (one per role)
    const demoUsers = [
      {
        name: 'Demo Admin',
        email: 'admin@mandilens.demo',
        phone: '03000000001',
        password: 'Admin1234!',
        role: UserRole.ADMIN,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      {
        name: 'Demo Market Reporter',
        email: 'reporter@mandilens.demo',
        phone: '03000000002',
        password: 'Reporter1234!',
        role: UserRole.REPORTER,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      {
        name: 'Demo Farmer (Faisalabad)',
        email: 'farmer@mandilens.demo',
        phone: '03000000003',
        password: 'Farmer1234!',
        role: UserRole.FARMER,
        verificationStatus: VerificationStatus.VERIFIED,
        farmerProfile: {
          farmName: 'Chenab Sample Farms',
          district: 'Faisalabad',
          address: 'Chak 204 RB (Sample Demo Location)',
          latitude: '31.4504000',
          longitude: '73.1350000',
        },
      },
      {
        name: 'Demo Buyer (Lahore)',
        email: 'buyer@mandilens.demo',
        phone: '03000000004',
        password: 'Buyer1234!',
        role: UserRole.BUYER,
        verificationStatus: VerificationStatus.VERIFIED,
        buyerProfile: {
          businessName: 'Punjab Grain Traders (Demo)',
          businessType: 'Wholesaler',
          district: 'Lahore',
        },
      },
    ];

    for (const item of demoUsers) {
      let user = await userRepo.findOne({ where: { email: item.email } });
      if (!user) {
        const passwordHash = await bcrypt.hash(item.password, 12);
        user = await userRepo.save(
          userRepo.create({
            name: item.name,
            email: item.email,
            phone: item.phone,
            passwordHash,
            role: item.role,
            status: UserStatus.ACTIVE,
            preferredLanguage: PreferredLanguage.EN,
            verificationStatus: item.verificationStatus,
          }),
        );
      }

      if (item.farmerProfile) {
        const exists = await farmerProfileRepo.findOne({
          where: { userId: user.id },
        });
        if (!exists) {
          await farmerProfileRepo.save(
            farmerProfileRepo.create({
              userId: user.id,
              ...item.farmerProfile,
              showPhonePublicly: false,
            }),
          );
        }
      }

      if (item.buyerProfile) {
        const exists = await buyerProfileRepo.findOne({
          where: { userId: user.id },
        });
        if (!exists) {
          await buyerProfileRepo.save(
            buyerProfileRepo.create({
              userId: user.id,
              ...item.buyerProfile,
              verificationStatus: item.verificationStatus,
              showPhonePublicly: false,
            }),
          );
        }
      }
    }

    // 2. Sample Pakistani crops and configurable sale units (base unit = 1 kg)
    const sampleCrops = [
      {
        nameEn: 'Wheat',
        nameUr: 'گندم',
        category: 'Grains',
        units: [
          { unitCode: 'kg', unitLabel: 'Kilogram (kg)', baseUnitFactor: '1.0000' },
          { unitCode: 'maund', unitLabel: 'Maund (40 kg)', baseUnitFactor: '40.0000' },
          { unitCode: 'bag_50kg', unitLabel: '50 kg Bag', baseUnitFactor: '50.0000' },
          { unitCode: 'tonne', unitLabel: 'Metric Tonne (1000 kg)', baseUnitFactor: '1000.0000' },
        ],
      },
      {
        nameEn: 'Basmati Rice',
        nameUr: 'باسمتی چاول',
        category: 'Grains',
        units: [
          { unitCode: 'kg', unitLabel: 'Kilogram (kg)', baseUnitFactor: '1.0000' },
          { unitCode: 'maund', unitLabel: 'Maund (40 kg)', baseUnitFactor: '40.0000' },
          { unitCode: 'bag_50kg', unitLabel: '50 kg Bag', baseUnitFactor: '50.0000' },
        ],
      },
      {
        nameEn: 'Cotton',
        nameUr: 'کپاس',
        category: 'Cash Crops',
        units: [
          { unitCode: 'kg', unitLabel: 'Kilogram (kg)', baseUnitFactor: '1.0000' },
          { unitCode: 'maund', unitLabel: 'Maund (40 kg)', baseUnitFactor: '40.0000' },
        ],
      },
      {
        nameEn: 'Maize',
        nameUr: 'مکئی',
        category: 'Grains',
        units: [
          { unitCode: 'kg', unitLabel: 'Kilogram (kg)', baseUnitFactor: '1.0000' },
          { unitCode: 'maund', unitLabel: 'Maund (40 kg)', baseUnitFactor: '40.0000' },
          { unitCode: 'bag_50kg', unitLabel: '50 kg Bag', baseUnitFactor: '50.0000' },
        ],
      },
      {
        nameEn: 'Potato',
        nameUr: 'آلو',
        category: 'Vegetables',
        units: [
          { unitCode: 'kg', unitLabel: 'Kilogram (kg)', baseUnitFactor: '1.0000' },
          { unitCode: 'maund', unitLabel: 'Maund (40 kg)', baseUnitFactor: '40.0000' },
          { unitCode: 'bag_50kg', unitLabel: '50 kg Bag', baseUnitFactor: '50.0000' },
        ],
      },
      {
        nameEn: 'Onion',
        nameUr: 'پیاز',
        category: 'Vegetables',
        units: [
          { unitCode: 'kg', unitLabel: 'Kilogram (kg)', baseUnitFactor: '1.0000' },
          { unitCode: 'maund', unitLabel: 'Maund (40 kg)', baseUnitFactor: '40.0000' },
        ],
      },
    ];

    for (const cropData of sampleCrops) {
      let crop = await cropRepo.findOne({ where: { nameEn: cropData.nameEn } });
      if (!crop) {
        crop = await cropRepo.save(
          cropRepo.create({
            nameEn: cropData.nameEn,
            nameUr: cropData.nameUr,
            category: cropData.category,
            active: true,
          }),
        );
      }

      for (const unitData of cropData.units) {
        const existingUnit = await cropUnitRepo.findOne({
          where: { cropId: crop.id, unitCode: unitData.unitCode },
        });
        if (!existingUnit) {
          await cropUnitRepo.save(
            cropUnitRepo.create({
              cropId: crop.id,
              unitCode: unitData.unitCode,
              unitLabel: unitData.unitLabel,
              baseUnitFactor: unitData.baseUnitFactor,
            }),
          );
        }
      }
    }

    // 3. Demonstration mandis (Faisalabad, Lahore, Multan — sample locations per blueprint Section 2.4)
    const sampleMandis = [
      {
        name: 'Ghalla Mandi Faisalabad (Demo)',
        city: 'Faisalabad',
        district: 'Faisalabad',
        address: 'Grain Market Road, Faisalabad (Sample Demo Entry)',
        latitude: '31.4187000',
        longitude: '73.0791000',
      },
      {
        name: 'Sabzi Mandi Faisalabad (Demo)',
        city: 'Faisalabad',
        district: 'Faisalabad',
        address: 'Jhang Road, Faisalabad (Sample Demo Entry)',
        latitude: '31.4041000',
        longitude: '73.0479000',
      },
      {
        name: 'Ghalla Mandi Lahore (Demo)',
        city: 'Lahore',
        district: 'Lahore',
        address: 'Badami Bagh, Lahore (Sample Demo Entry)',
        latitude: '31.6012000',
        longitude: '74.3168000',
      },
      {
        name: 'Singhpura Sabzi Mandi Lahore (Demo)',
        city: 'Lahore',
        district: 'Lahore',
        address: 'GT Road, Singhpura, Lahore (Sample Demo Entry)',
        latitude: '31.5772000',
        longitude: '74.3789000',
      },
      {
        name: 'Ghalla Mandi Multan (Demo)',
        city: 'Multan',
        district: 'Multan',
        address: 'Vehari Road, Multan (Sample Demo Entry)',
        latitude: '30.1815000',
        longitude: '71.4922000',
      },
      {
        name: 'Sabzi Mandi Multan (Demo)',
        city: 'Multan',
        district: 'Multan',
        address: 'Industrial Estate Road, Multan (Sample Demo Entry)',
        latitude: '30.1575000',
        longitude: '71.4660000',
      },
    ];

    for (const mandiData of sampleMandis) {
      const existing = await mandiRepo.findOne({
        where: { name: mandiData.name, city: mandiData.city },
      });
      if (!existing) {
        await mandiRepo.save(
          mandiRepo.create({
            ...mandiData,
            active: true,
          }),
        );
      }
    }

    console.log(
      'MandiLens Phase 3 demonstration seed complete: 4 demo accounts, 6 crops with units, 6 mandis.',
    );
  } finally {
    await AppDataSource.destroy();
  }
}

void seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
