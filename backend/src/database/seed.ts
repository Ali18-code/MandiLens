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
import { TransportEstimate } from '../profit-engine/entities/transport-estimate.entity';
import { BuyerProfile } from '../users/entities/buyer-profile.entity';
import { FarmerProfile } from '../users/entities/farmer-profile.entity';
import { User } from '../users/entities/user.entity';
import AppDataSource from './data-source';

/**
 * Idempotent seed script for MandiLens.
 * Seeds role accounts, Pakistani agricultural crops & units, and nationwide mandis
 * across Punjab, Sindh, Khyber Pakhtunkhwa, Balochistan, and Islamabad.
 * Real market prices are synced live from UN WFP / HDX (POST /api/v1/admin/market-prices/sync-wfp)
 * or imported via Admin CSV / Market Reporters — no fake prices are seeded.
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
    const transportRepo = AppDataSource.getRepository(TransportEstimate);

    // 1. Role accounts for testing & administration
    const seedUsers = [
      {
        name: 'Platform Admin',
        email: 'admin@mandilens.demo',
        phone: '03000000001',
        password: 'Admin1234!',
        role: UserRole.ADMIN,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      {
        name: 'Market Reporter',
        email: 'reporter@mandilens.demo',
        phone: '03000000002',
        password: 'Reporter1234!',
        role: UserRole.REPORTER,
        verificationStatus: VerificationStatus.VERIFIED,
      },
      {
        name: 'Farmer Account (Faisalabad)',
        email: 'farmer@mandilens.demo',
        phone: '03000000003',
        password: 'Farmer1234!',
        role: UserRole.FARMER,
        verificationStatus: VerificationStatus.VERIFIED,
        farmerProfile: {
          farmName: 'Chenab Farms',
          district: 'Faisalabad',
          address: 'Faisalabad, Punjab',
          latitude: '31.4504000',
          longitude: '73.1350000',
        },
      },
      {
        name: 'Buyer Account (Lahore)',
        email: 'buyer@mandilens.demo',
        phone: '03000000004',
        password: 'Buyer1234!',
        role: UserRole.BUYER,
        verificationStatus: VerificationStatus.VERIFIED,
        buyerProfile: {
          businessName: 'Punjab Grain Traders',
          businessType: 'Wholesaler',
          district: 'Lahore',
        },
      },
    ];

    for (const item of seedUsers) {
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

    // 2. Pakistani agricultural crops & configurable sale units (base unit = 1 kg)
    const defaultUnits = [
      { unitCode: 'kg', unitLabel: 'Kilogram (kg)', baseUnitFactor: '1.0000' },
      { unitCode: 'maund', unitLabel: 'Maund (40 kg)', baseUnitFactor: '40.0000' },
      { unitCode: 'bag_50kg', unitLabel: '50 kg Bag', baseUnitFactor: '50.0000' },
      { unitCode: 'tonne', unitLabel: 'Metric Tonne (1000 kg)', baseUnitFactor: '1000.0000' },
    ];

    const pakCrops = [
      { nameEn: 'Wheat', nameUr: 'گندم', category: 'Grains' },
      { nameEn: 'Basmati Rice', nameUr: 'باسمتی چاول', category: 'Grains' },
      { nameEn: 'Coarse Rice (Irri)', nameUr: 'موٹا چاول', category: 'Grains' },
      { nameEn: 'Maize', nameUr: 'مکئی', category: 'Grains' },
      { nameEn: 'Cotton', nameUr: 'کپاس', category: 'Cash Crops' },
      { nameEn: 'Sugarcane', nameUr: 'گنا', category: 'Cash Crops' },
      { nameEn: 'Mash Dal (Black Gram)', nameUr: 'دال ماش', category: 'Pulses' },
      { nameEn: 'Chana Dal (Gram)', nameUr: 'دال چنا', category: 'Pulses' },
      { nameEn: 'Masoor Dal (Red Lentils)', nameUr: 'دال مسور', category: 'Pulses' },
      { nameEn: 'Moong Dal (Green Gram)', nameUr: 'دال مونگ', category: 'Pulses' },
      { nameEn: 'Potato', nameUr: 'آلو', category: 'Vegetables' },
      { nameEn: 'Onion', nameUr: 'پیاز', category: 'Vegetables' },
      { nameEn: 'Tomato', nameUr: 'ٹماٹر', category: 'Vegetables' },
    ];

    for (const cropData of pakCrops) {
      let crop = await cropRepo.findOne({ where: { nameEn: cropData.nameEn } });
      if (!crop) {
        crop = await cropRepo.save(
          cropRepo.create({
            ...cropData,
            active: true,
          }),
        );
      }

      for (const unitData of defaultUnits) {
        const existingUnit = await cropUnitRepo.findOne({
          where: { cropId: crop.id, unitCode: unitData.unitCode },
        });
        if (!existingUnit) {
          await cropUnitRepo.save(
            cropUnitRepo.create({
              cropId: crop.id,
              ...unitData,
            }),
          );
        }
      }
    }

    // 3. Nationwide Pakistani agricultural markets across all provinces + Islamabad
    const nationwideMandis = [
      // Punjab
      { name: 'Central Market Lahore', city: 'Lahore', district: 'Lahore', address: 'Lahore, Punjab, Pakistan', latitude: '31.5500000', longitude: '74.3400000' },
      { name: 'Ghalla Mandi Faisalabad', city: 'Faisalabad', district: 'Faisalabad', address: 'Grain Market Road, Faisalabad, Punjab', latitude: '31.4187000', longitude: '73.0791000' },
      { name: 'Central Market Multan', city: 'Multan', district: 'Multan', address: 'Multan, Punjab, Pakistan', latitude: '30.2000000', longitude: '71.4800000' },
      { name: 'Sabzi & Ghalla Mandi Rawalpindi', city: 'Rawalpindi', district: 'Rawalpindi', address: 'IJP Road, Rawalpindi, Punjab', latitude: '33.6361000', longitude: '73.0479000' },
      { name: 'Ghalla Mandi Gujranwala', city: 'Gujranwala', district: 'Gujranwala', address: 'GT Road, Gujranwala, Punjab', latitude: '32.1877000', longitude: '74.1945000' },
      { name: 'Ghalla Mandi Sargodha', city: 'Sargodha', district: 'Sargodha', address: 'Grain Market, Sargodha, Punjab', latitude: '32.0836000', longitude: '72.6711000' },
      { name: 'Ghalla Mandi Bahawalpur', city: 'Bahawalpur', district: 'Bahawalpur', address: 'Grain Market, Bahawalpur, Punjab', latitude: '29.3956000', longitude: '71.6836000' },
      { name: 'Ghalla Mandi Sahiwal', city: 'Sahiwal', district: 'Sahiwal', address: 'Grain Market, Sahiwal, Punjab', latitude: '30.6682000', longitude: '73.1114000' },
      // Sindh
      { name: 'Central Market Karachi', city: 'Karachi', district: 'Karachi', address: 'Karachi, Sindh, Pakistan', latitude: '24.9100000', longitude: '67.0800000' },
      { name: 'Sabzi & Grain Mandi Hyderabad', city: 'Hyderabad', district: 'Hyderabad', address: 'Hali Road, Hyderabad, Sindh', latitude: '25.3960000', longitude: '68.3578000' },
      { name: 'Anaj Mandi Sukkur', city: 'Sukkur', district: 'Sukkur', address: 'Sukkur, Sindh, Pakistan', latitude: '27.7052000', longitude: '68.8574000' },
      { name: 'Anaj Mandi Larkana', city: 'Larkana', district: 'Larkana', address: 'Larkana, Sindh, Pakistan', latitude: '27.5590000', longitude: '68.2120000' },
      // Khyber Pakhtunkhwa
      { name: 'Central Market Peshawar', city: 'Peshawar', district: 'Peshawar', address: 'Peshawar, Khyber Pakhtunkhwa, Pakistan', latitude: '34.0100000', longitude: '71.5800000' },
      { name: 'Sabzi & Grain Mandi Mardan', city: 'Mardan', district: 'Mardan', address: 'Mardan, Khyber Pakhtunkhwa, Pakistan', latitude: '34.1989000', longitude: '72.0231000' },
      { name: 'Fruit & Sabzi Mandi Mingora', city: 'Mingora', district: 'Swat', address: 'Swat, Khyber Pakhtunkhwa, Pakistan', latitude: '34.7717000', longitude: '72.3602000' },
      // Balochistan
      { name: 'Central Market Quetta', city: 'Quetta', district: 'Quetta', address: 'Quetta, Balochistan, Pakistan', latitude: '30.1900000', longitude: '67.0100000' },
      { name: 'Sabzi Mandi Khuzdar', city: 'Khuzdar', district: 'Khuzdar', address: 'Khuzdar, Balochistan, Pakistan', latitude: '27.8120000', longitude: '66.6110000' },
      // Islamabad
      { name: 'Sabzi Mandi Islamabad (I-11)', city: 'Islamabad', district: 'Islamabad', address: 'Sector I-11/4, Islamabad Capital Territory', latitude: '33.6518000', longitude: '73.0258000' },
    ];

    for (const mandiData of nationwideMandis) {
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

    // 4. Baseline inter-city road transport estimates across Pakistan (editable by farmers)
    const allMandis = await mandiRepo.find();
    const mandiByName = new Map(allMandis.map((m) => [m.name, m]));
    const highwayRoutes: Array<{
      origin: string;
      mandiName: string;
      distanceKm: number;
      estimatedCost: number;
    }> = [
      // From Faisalabad
      { origin: 'Faisalabad', mandiName: 'Ghalla Mandi Faisalabad', distanceKm: 12, estimatedCost: 1500 },
      { origin: 'Faisalabad', mandiName: 'Central Market Lahore', distanceKm: 150, estimatedCost: 6750 },
      { origin: 'Faisalabad', mandiName: 'Central Market Multan', distanceKm: 245, estimatedCost: 11025 },
      { origin: 'Faisalabad', mandiName: 'Central Market Peshawar', distanceKm: 410, estimatedCost: 18450 },
      { origin: 'Faisalabad', mandiName: 'Central Market Quetta', distanceKm: 830, estimatedCost: 37350 },
      { origin: 'Faisalabad', mandiName: 'Central Market Karachi', distanceKm: 1140, estimatedCost: 51300 },
      // From Lahore
      { origin: 'Lahore', mandiName: 'Central Market Lahore', distanceKm: 15, estimatedCost: 1500 },
      { origin: 'Lahore', mandiName: 'Ghalla Mandi Faisalabad', distanceKm: 150, estimatedCost: 6750 },
      { origin: 'Lahore', mandiName: 'Central Market Multan', distanceKm: 345, estimatedCost: 15525 },
      { origin: 'Lahore', mandiName: 'Central Market Peshawar', distanceKm: 515, estimatedCost: 23175 },
      { origin: 'Lahore', mandiName: 'Central Market Karachi', distanceKm: 1210, estimatedCost: 54450 },
      // From Multan
      { origin: 'Multan', mandiName: 'Central Market Multan', distanceKm: 12, estimatedCost: 1500 },
      { origin: 'Multan', mandiName: 'Ghalla Mandi Faisalabad', distanceKm: 245, estimatedCost: 11025 },
      { origin: 'Multan', mandiName: 'Central Market Lahore', distanceKm: 345, estimatedCost: 15525 },
      { origin: 'Multan', mandiName: 'Central Market Quetta', distanceKm: 615, estimatedCost: 27675 },
      { origin: 'Multan', mandiName: 'Central Market Karachi', distanceKm: 885, estimatedCost: 39825 },
      // From Karachi & Hyderabad
      { origin: 'Karachi', mandiName: 'Central Market Karachi', distanceKm: 18, estimatedCost: 1800 },
      { origin: 'Hyderabad', mandiName: 'Central Market Karachi', distanceKm: 165, estimatedCost: 7425 },
      // From Peshawar & Rawalpindi/Islamabad
      { origin: 'Peshawar', mandiName: 'Central Market Peshawar', distanceKm: 12, estimatedCost: 1500 },
      { origin: 'Rawalpindi', mandiName: 'Central Market Peshawar', distanceKm: 185, estimatedCost: 8325 },
      { origin: 'Rawalpindi', mandiName: 'Central Market Lahore', distanceKm: 375, estimatedCost: 16875 },
      // From Quetta
      { origin: 'Quetta', mandiName: 'Central Market Quetta', distanceKm: 12, estimatedCost: 1500 },
    ];

    for (const r of highwayRoutes) {
      const mandi = mandiByName.get(r.mandiName);
      if (!mandi) continue;
      const existingRoute = await transportRepo.findOne({
        where: { originLabel: r.origin, mandiId: mandi.id },
      });
      if (!existingRoute) {
        await transportRepo.save(
          transportRepo.create({
            originLabel: r.origin,
            mandiId: mandi.id,
            distanceKm: r.distanceKm.toFixed(2),
            estimatedCost: r.estimatedCost.toFixed(2),
          }),
        );
      }
    }

    console.log(
      'MandiLens nationwide seed complete: 4 accounts, 13 Pakistani crops, 18 mandis across all provinces + Islamabad, baseline highway transport routes.',
    );
  } finally {
    await AppDataSource.destroy();
  }
}

void seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
