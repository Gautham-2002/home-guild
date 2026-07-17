import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedCategories1717000017000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      INSERT INTO categories (id, slug, name_en, name_te, name_hi, icon, is_active)
      VALUES
        (gen_random_uuid(), 'plumbing',        'Plumbing',         'ప్లంబింగ్',        'प्लंबिंग',         'tool',           TRUE),
        (gen_random_uuid(), 'electrical',      'Electrical',       'ఎలక్ట్రికల్',      'इलेक्ट्रिकल',      'bolt',           TRUE),
        (gen_random_uuid(), 'carpentry',       'Carpentry',        'వడ్రంగి',          'बढ़ईगीरी',         'armchair',       TRUE),
        (gen_random_uuid(), 'painting',        'Painting',         'పెయింటింగ్',       'पेंटिंग',          'paint',          TRUE),
        (gen_random_uuid(), 'cleaning',        'Home Cleaning',    'గృహ శుభ్రత',       'घर की सफाई',       'sparkles',       TRUE),
        (gen_random_uuid(), 'ac-repair',       'AC Repair',        'ఏసీ రిపేర్',       'एसी रिपेयर',       'wind',           TRUE),
        (gen_random_uuid(), 'appliance-repair','Appliance Repair', 'ఉపకరణ రిపేర్',    'उपकरण मरम्मत',    'settings',       TRUE),
        (gen_random_uuid(), 'pest-control',    'Pest Control',     'కీటక నియంత్రణ',   'कीट नियंत्रण',    'bug',            TRUE),
        (gen_random_uuid(), 'shifting',        'Packers & Movers', 'ప్యాకర్స్ మూవర్స్','पैकर्स एंड मूवर्स','truck',          TRUE),
        (gen_random_uuid(), 'welding',         'Welding',          'వెల్డింగ్',        'वेल्डिंग',         'flame',          TRUE)
      ON CONFLICT (slug) DO NOTHING;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM categories WHERE slug IN (
        'plumbing', 'electrical', 'carpentry', 'painting', 'cleaning',
        'ac-repair', 'appliance-repair', 'pest-control', 'shifting', 'welding'
      );
    `);
  }
}
