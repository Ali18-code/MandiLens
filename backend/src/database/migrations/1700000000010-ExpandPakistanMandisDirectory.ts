import { MigrationInterface, QueryRunner } from 'typeorm';

interface SeedMandiRow {
  name: string;
  city: string;
  district: string;
  address: string;
  latitude: string;
  longitude: string;
}

const EXPANDED_PAKISTAN_MANDIS: SeedMandiRow[] = [
  // Punjab (27 additional district mandis — covering all major agricultural districts)
  { name: 'Ghalla Mandi Okara', city: 'Okara', district: 'Okara', address: 'Grain Market, Okara, Punjab', latitude: '30.8081000', longitude: '73.4458000' },
  { name: 'Ghalla Mandi Rahim Yar Khan', city: 'Rahim Yar Khan', district: 'Rahim Yar Khan', address: 'Grain Market Road, Rahim Yar Khan, Punjab', latitude: '28.4212000', longitude: '70.2989000' },
  { name: 'Ghalla Mandi Sialkot', city: 'Sialkot', district: 'Sialkot', address: 'Grain Market, Sialkot, Punjab', latitude: '32.4945000', longitude: '74.5229000' },
  { name: 'Ghalla Mandi Kasur', city: 'Kasur', district: 'Kasur', address: 'Grain Market, Kasur, Punjab', latitude: '31.1180000', longitude: '74.4502000' },
  { name: 'Ghalla Mandi Sheikhupura', city: 'Sheikhupura', district: 'Sheikhupura', address: 'Grain Market, Sheikhupura, Punjab', latitude: '31.7131000', longitude: '73.9783000' },
  { name: 'Ghalla Mandi Jhang', city: 'Jhang', district: 'Jhang', address: 'Grain Market, Jhang, Punjab', latitude: '31.2681000', longitude: '72.3181000' },
  { name: 'Ghalla Mandi Dera Ghazi Khan', city: 'Dera Ghazi Khan', district: 'Dera Ghazi Khan', address: 'Grain Market, Dera Ghazi Khan, Punjab', latitude: '30.0561000', longitude: '70.6348000' },
  { name: 'Ghalla Mandi Vehari', city: 'Vehari', district: 'Vehari', address: 'Grain Market, Vehari, Punjab', latitude: '30.0445000', longitude: '72.3556000' },
  { name: 'Ghalla Mandi Khanewal', city: 'Khanewal', district: 'Khanewal', address: 'Grain Market, Khanewal, Punjab', latitude: '30.3017000', longitude: '71.9321000' },
  { name: 'Ghalla Mandi Pakpattan', city: 'Pakpattan', district: 'Pakpattan', address: 'Grain Market, Pakpattan, Punjab', latitude: '30.3410000', longitude: '73.3866000' },
  { name: 'Ghalla Mandi Bahawalnagar', city: 'Bahawalnagar', district: 'Bahawalnagar', address: 'Grain Market, Bahawalnagar, Punjab', latitude: '29.9987000', longitude: '73.2536000' },
  { name: 'Ghalla Mandi Toba Tek Singh', city: 'Toba Tek Singh', district: 'Toba Tek Singh', address: 'Grain Market, Toba Tek Singh, Punjab', latitude: '30.9712000', longitude: '72.4827000' },
  { name: 'Ghalla Mandi Chiniot', city: 'Chiniot', district: 'Chiniot', address: 'Grain Market, Chiniot, Punjab', latitude: '31.7200000', longitude: '72.9789000' },
  { name: 'Ghalla Mandi Gujrat', city: 'Gujrat', district: 'Gujrat', address: 'Grain Market, Gujrat, Punjab', latitude: '32.5731000', longitude: '74.0750000' },
  { name: 'Ghalla Mandi Mandi Bahauddin', city: 'Mandi Bahauddin', district: 'Mandi Bahauddin', address: 'Grain Market, Mandi Bahauddin, Punjab', latitude: '32.5861000', longitude: '73.4917000' },
  { name: 'Ghalla Mandi Hafizabad', city: 'Hafizabad', district: 'Hafizabad', address: 'Rice & Grain Market, Hafizabad, Punjab', latitude: '32.0709000', longitude: '73.6880000' },
  { name: 'Ghalla Mandi Narowal', city: 'Narowal', district: 'Narowal', address: 'Grain Market, Narowal, Punjab', latitude: '32.1020000', longitude: '74.8730000' },
  { name: 'Ghalla Mandi Jhelum', city: 'Jhelum', district: 'Jhelum', address: 'Grain Market, Jhelum, Punjab', latitude: '32.9425000', longitude: '73.7257000' },
  { name: 'Ghalla Mandi Chakwal', city: 'Chakwal', district: 'Chakwal', address: 'Grain Market, Chakwal, Punjab', latitude: '32.9328000', longitude: '72.8630000' },
  { name: 'Ghalla Mandi Attock', city: 'Attock', district: 'Attock', address: 'Grain Market, Attock, Punjab', latitude: '33.7660000', longitude: '72.3609000' },
  { name: 'Ghalla Mandi Mianwali', city: 'Mianwali', district: 'Mianwali', address: 'Grain Market, Mianwali, Punjab', latitude: '32.5839000', longitude: '71.5370000' },
  { name: 'Ghalla Mandi Bhakkar', city: 'Bhakkar', district: 'Bhakkar', address: 'Gram & Grain Market, Bhakkar, Punjab', latitude: '31.6253000', longitude: '71.0657000' },
  { name: 'Ghalla Mandi Layyah', city: 'Layyah', district: 'Layyah', address: 'Grain Market, Layyah, Punjab', latitude: '30.9613000', longitude: '70.9390000' },
  { name: 'Ghalla Mandi Muzaffargarh', city: 'Muzaffargarh', district: 'Muzaffargarh', address: 'Grain & Mango Market, Muzaffargarh, Punjab', latitude: '30.0703000', longitude: '71.1933000' },
  { name: 'Ghalla Mandi Lodhran', city: 'Lodhran', district: 'Lodhran', address: 'Grain Market, Lodhran, Punjab', latitude: '29.5405000', longitude: '71.6336000' },
  { name: 'Ghalla Mandi Rajanpur', city: 'Rajanpur', district: 'Rajanpur', address: 'Grain Market, Rajanpur, Punjab', latitude: '29.1035000', longitude: '70.3250000' },
  { name: 'Ghalla Mandi Khushab', city: 'Khushab', district: 'Khushab', address: 'Grain Market, Khushab, Punjab', latitude: '32.2967000', longitude: '72.3525000' },

  // Sindh (11 additional district mandis)
  { name: 'Anaj & Fruit Mandi Mirpurkhas', city: 'Mirpurkhas', district: 'Mirpurkhas', address: 'Mirpurkhas, Sindh, Pakistan', latitude: '25.5251000', longitude: '69.0159000' },
  { name: 'Anaj Mandi Nawabshah', city: 'Nawabshah', district: 'Shaheed Benazirabad', address: 'Nawabshah, Sindh, Pakistan', latitude: '26.2442000', longitude: '68.4100000' },
  { name: 'Anaj Mandi Jacobabad', city: 'Jacobabad', district: 'Jacobabad', address: 'Jacobabad, Sindh, Pakistan', latitude: '28.2819000', longitude: '68.4376000' },
  { name: 'Anaj Mandi Shikarpur', city: 'Shikarpur', district: 'Shikarpur', address: 'Shikarpur, Sindh, Pakistan', latitude: '27.9556000', longitude: '68.6382000' },
  { name: 'Anaj Mandi Khairpur', city: 'Khairpur', district: 'Khairpur', address: 'Khairpur, Sindh, Pakistan', latitude: '27.5295000', longitude: '68.7592000' },
  { name: 'Anaj Mandi Badin', city: 'Badin', district: 'Badin', address: 'Badin, Sindh, Pakistan', latitude: '24.6558000', longitude: '68.8383000' },
  { name: 'Anaj Mandi Thatta', city: 'Thatta', district: 'Thatta', address: 'Thatta, Sindh, Pakistan', latitude: '24.7461000', longitude: '67.9243000' },
  { name: 'Anaj Mandi Sanghar', city: 'Sanghar', district: 'Sanghar', address: 'Sanghar, Sindh, Pakistan', latitude: '26.0466000', longitude: '68.9481000' },
  { name: 'Anaj Mandi Dadu', city: 'Dadu', district: 'Dadu', address: 'Dadu, Sindh, Pakistan', latitude: '26.7329000', longitude: '67.7763000' },
  { name: 'Anaj Mandi Ghotki', city: 'Ghotki', district: 'Ghotki', address: 'Ghotki, Sindh, Pakistan', latitude: '28.0060000', longitude: '69.3161000' },
  { name: 'Mirchi & Anaj Mandi Kunri', city: 'Umerkot', district: 'Umerkot', address: 'Kunri, Umerkot, Sindh, Pakistan', latitude: '25.3616000', longitude: '69.7362000' },

  // Khyber Pakhtunkhwa (9 additional district mandis)
  { name: 'Sabzi & Fruit Mandi Abbottabad', city: 'Abbottabad', district: 'Abbottabad', address: 'Abbottabad, Khyber Pakhtunkhwa, Pakistan', latitude: '34.1688000', longitude: '73.2215000' },
  { name: 'Sabzi & Grain Mandi Swabi', city: 'Swabi', district: 'Swabi', address: 'Swabi, Khyber Pakhtunkhwa, Pakistan', latitude: '34.1202000', longitude: '72.4698000' },
  { name: 'Sabzi & Grain Mandi Charsadda', city: 'Charsadda', district: 'Charsadda', address: 'Charsadda, Khyber Pakhtunkhwa, Pakistan', latitude: '34.1482000', longitude: '71.7406000' },
  { name: 'Sabzi & Grain Mandi Nowshera', city: 'Nowshera', district: 'Nowshera', address: 'Nowshera, Khyber Pakhtunkhwa, Pakistan', latitude: '34.0158000', longitude: '71.9747000' },
  { name: 'Sabzi & Grain Mandi Kohat', city: 'Kohat', district: 'Kohat', address: 'Kohat, Khyber Pakhtunkhwa, Pakistan', latitude: '33.5869000', longitude: '71.4414000' },
  { name: 'Ghalla & Sabzi Mandi Bannu', city: 'Bannu', district: 'Bannu', address: 'Bannu, Khyber Pakhtunkhwa, Pakistan', latitude: '32.9889000', longitude: '70.6027000' },
  { name: 'Ghalla Mandi Dera Ismail Khan', city: 'Dera Ismail Khan', district: 'Dera Ismail Khan', address: 'Dera Ismail Khan, Khyber Pakhtunkhwa, Pakistan', latitude: '31.8314000', longitude: '70.9017000' },
  { name: 'Fruit & Sabzi Mandi Haripur', city: 'Haripur', district: 'Haripur', address: 'Haripur, Khyber Pakhtunkhwa, Pakistan', latitude: '33.9946000', longitude: '72.9341000' },
  { name: 'Sabzi & Fruit Mandi Mansehra', city: 'Mansehra', district: 'Mansehra', address: 'Mansehra, Khyber Pakhtunkhwa, Pakistan', latitude: '34.3313000', longitude: '73.1980000' },

  // Balochistan (6 additional district mandis)
  { name: 'Anaj & Sabzi Mandi Sibi', city: 'Sibi', district: 'Sibi', address: 'Sibi, Balochistan, Pakistan', latitude: '29.5430000', longitude: '67.8773000' },
  { name: 'Anaj Mandi Dera Allah Yar', city: 'Jaffarabad', district: 'Jaffarabad', address: 'Dera Allah Yar, Jaffarabad, Balochistan', latitude: '28.3735000', longitude: '68.3508000' },
  { name: 'Fruit & Sabzi Mandi Loralai', city: 'Loralai', district: 'Loralai', address: 'Loralai, Balochistan, Pakistan', latitude: '30.3705000', longitude: '68.5980000' },
  { name: 'Fruit & Sabzi Mandi Turbat', city: 'Turbat', district: 'Kech', address: 'Turbat, Kech, Balochistan, Pakistan', latitude: '26.0023000', longitude: '63.0544000' },
  { name: 'Sabzi Mandi Gwadar', city: 'Gwadar', district: 'Gwadar', address: 'Gwadar, Balochistan, Pakistan', latitude: '25.1264000', longitude: '62.3225000' },
  { name: 'Sabzi & Fruit Mandi Chaman', city: 'Chaman', district: 'Chaman', address: 'Chaman, Balochistan, Pakistan', latitude: '30.9210000', longitude: '66.4597000' },

  // Gilgit-Baltistan & Azad Jammu & Kashmir (4 regional mandis)
  { name: 'Sabzi & Fruit Mandi Gilgit', city: 'Gilgit', district: 'Gilgit', address: 'Gilgit, Gilgit-Baltistan, Pakistan', latitude: '35.9208000', longitude: '74.3089000' },
  { name: 'Fruit & Sabzi Mandi Skardu', city: 'Skardu', district: 'Skardu', address: 'Skardu, Gilgit-Baltistan, Pakistan', latitude: '35.2971000', longitude: '75.6333000' },
  { name: 'Sabzi & Grain Mandi Muzaffarabad', city: 'Muzaffarabad', district: 'Muzaffarabad', address: 'Muzaffarabad, Azad Jammu & Kashmir', latitude: '34.3700000', longitude: '73.4711000' },
  { name: 'Sabzi & Grain Mandi Mirpur', city: 'Mirpur', district: 'Mirpur', address: 'Mirpur, Azad Jammu & Kashmir', latitude: '33.1480000', longitude: '73.7518000' },
];

export class ExpandPakistanMandisDirectory1700000000010
  implements MigrationInterface
{
  name = 'ExpandPakistanMandisDirectory1700000000010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const m of EXPANDED_PAKISTAN_MANDIS) {
      const existing = (await queryRunner.query(
        'SELECT id FROM mandis WHERE LOWER(name) = LOWER(?) AND LOWER(city) = LOWER(?) LIMIT 1',
        [m.name, m.city],
      )) as Array<{ id: number }>;

      if (existing.length === 0) {
        await queryRunner.query(
          `INSERT INTO mandis (name, city, district, address, latitude, longitude, active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
          [m.name, m.city, m.district, m.address, m.latitude, m.longitude],
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const m of EXPANDED_PAKISTAN_MANDIS) {
      await queryRunner.query(
        'DELETE FROM mandis WHERE LOWER(name) = LOWER(?) AND LOWER(city) = LOWER(?)',
        [m.name, m.city],
      );
    }
  }
}
