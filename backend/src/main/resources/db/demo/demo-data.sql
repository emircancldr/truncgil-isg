-- Fictional demo plant for the "demo" profile (daily plan, day 10): one site with 17 locations,
-- 9 units, 11 categories, 14 pieces of equipment, 40 users and 150 hazard reports spread over
-- the last 90 days, most of them turned into work orders in every state. Loaded once by
-- DemoDataLoader inside one transaction; the loader then sets the demo password.
-- All names, codes and addresses are made up.

SELECT setseed(0.2026);

-- Site and locations -----------------------------------------------------------------------

INSERT INTO site (code, name, address, boundary)
VALUES ('DEMO', 'Örnek Metal Sanayi – Gebze Fabrikası',
        'Gebze Organize Sanayi Bölgesi, Kocaeli (kurgusal adres)',
        ST_Multi(ST_MakeEnvelope(29.4300, 40.8000, 29.4380, 40.8050, 4326)));

WITH roots (code, name, type, qr, x1, y1, x2, y2) AS (
    VALUES ('A', 'A Blok – Üretim Binası', 'BUILDING', 'L-DMA2BNA234', 29.4305, 40.8005, 29.4340, 40.8030),
           ('B', 'B Blok – Depo ve Sevkiyat', 'BUILDING', 'L-DMB2BNA235', 29.4345, 40.8005, 29.4375, 40.8025),
           ('C', 'C Blok – İdari Bina', 'BUILDING', 'L-DMC2BNA236', 29.4305, 40.8035, 29.4325, 40.8047),
           ('D', 'Yardımcı Tesisler', 'BUILDING', 'L-DMD2BNA237', 29.4330, 40.8035, 29.4350, 40.8047),
           ('E', 'Açık Alanlar', 'OUTDOOR', 'L-DME2BNA238', 29.4355, 40.8030, 29.4378, 40.8048)),
     rows AS (SELECT uuidv7() AS id, roots.* FROM roots)
INSERT INTO location (id, site_id, path, code, qr_code, name, type, area)
SELECT r.id, s.id, text2ltree(replace(CAST(r.id AS text), '-', '')), r.code, r.qr, r.name, r.type,
       ST_MakeEnvelope(r.x1, r.y1, r.x2, r.y2, 4326)
FROM rows r CROSS JOIN site s
WHERE s.code = 'DEMO';

WITH kids (parent, code, name, type, qr, x1, y1, x2, y2) AS (
    VALUES ('A', 'A-PRS1', 'Pres Hattı 1', 'LINE', 'L-DMAP2RS342', 29.4307, 40.8007, 29.4320, 40.8015),
           ('A', 'A-PRS2', 'Pres Hattı 2', 'LINE', 'L-DMAP3RS343', 29.4322, 40.8007, 29.4338, 40.8015),
           ('A', 'A-KYN', 'Kaynak Atölyesi', 'ZONE', 'L-DMAK2YN344', 29.4307, 40.8017, 29.4322, 40.8028),
           ('A', 'A-BYH', 'Boyahane', 'ZONE', 'L-DMAB2YH345', 29.4324, 40.8017, 29.4338, 40.8028),
           ('B', 'B-HMD', 'Hammadde Deposu', 'ZONE', 'L-DMBH2MD346', 29.4347, 40.8007, 29.4360, 40.8023),
           ('B', 'B-SVK', 'Sevkiyat Rampası', 'ZONE', 'L-DMBS2VK347', 29.4362, 40.8007, 29.4373, 40.8023),
           ('C', 'C-OFS', 'Ofis Katı', 'FLOOR', 'L-DMC2FS3482', 29.4306, 40.8036, 29.4324, 40.8041),
           ('C', 'C-YMK', 'Yemekhane', 'ROOM', 'L-DMCY2MK349', 29.4306, 40.8042, 29.4324, 40.8046),
           ('D', 'D-KZN', 'Kazan Dairesi', 'ROOM', 'L-DMDK2ZN352', 29.4331, 40.8036, 29.4340, 40.8046),
           ('D', 'D-KMP', 'Kompresör Odası', 'ROOM', 'L-DMDK3MP353', 29.4341, 40.8036, 29.4349, 40.8046),
           ('E', 'E-OTP', 'Otopark', 'OUTDOOR', 'L-DME2TP3542', 29.4356, 40.8031, 29.4377, 40.8039),
           ('E', 'E-ATK', 'Atık Sahası', 'OUTDOOR', 'L-DMEA2TK355', 29.4356, 40.8040, 29.4377, 40.8047)),
     rows AS (SELECT uuidv7() AS id, kids.* FROM kids)
INSERT INTO location (id, site_id, parent_id, path, code, qr_code, name, type, area)
SELECT r.id, p.site_id, p.id, p.path || text2ltree(replace(CAST(r.id AS text), '-', '')),
       r.code, r.qr, r.name, r.type, ST_MakeEnvelope(r.x1, r.y1, r.x2, r.y2, 4326)
FROM rows r
JOIN location p ON p.code = r.parent
JOIN site s ON s.id = p.site_id AND s.code = 'DEMO';

-- Units, categories and equipment ----------------------------------------------------------

INSERT INTO unit (code, name, type)
VALUES ('ELK', 'Elektrik Bakım', 'UNIT'),
       ('MEK', 'Mekanik Bakım', 'UNIT'),
       ('OTM', 'Otomasyon ve Enstrümantasyon', 'UNIT'),
       ('BT', 'Bilgi Teknolojileri', 'UNIT'),
       ('TES', 'Yapı ve Tesis Bakım', 'UNIT'),
       ('YNG', 'Yangın ve Acil Durum', 'UNIT'),
       ('YRD', 'Yardımcı Tesisler', 'UNIT'),
       ('DEP', 'Depo ve Lojistik', 'UNIT'),
       ('CEV', 'Çevre ve Temizlik', 'UNIT')
ON CONFLICT (code) DO NOTHING;

CREATE TEMPORARY TABLE demo_category (code varchar(32), name varchar(200), unit varchar(32),
    priority varchar(2), description text[], resolution text) ON COMMIT DROP;

INSERT INTO demo_category
VALUES ('ELK-KBL', 'Açıkta kablo ve pano', 'ELK', 'P1',
        ARRAY['Pano kapağı açık bırakılmış, iletkenler açıkta.',
              'Makine besleme kablosunun izolesi soyulmuş.',
              'Priz yuvası yanmış, kablo ucu dışarıda.'],
        'Kablo değiştirildi, pano kapağı kilitlendi ve izolasyon ölçümü yapıldı.'),
       ('ELK-AYD', 'Aydınlatma arızası', 'ELK', 'P3',
        ARRAY['Geçiş yolundaki armatürler yanmıyor, alan karanlık.',
              'Acil çıkış aydınlatması çalışmıyor.'],
        'Arızalı armatürler LED armatürle değiştirildi.'),
       ('MEK-KRY', 'Makine koruyucusu hasarı', 'MEK', 'P2',
        ARRAY['Pres koruyucu kapağının menteşesi kırık, kapak açık kalıyor.',
              'Konveyör kayış koruyucusu sökülmüş, takılmamış.',
              'Işık perdesi devre dışı bırakılmış.'],
        'Koruyucu onarıldı, emniyet anahtarı test edildi.'),
       ('MEK-SZN', 'Hidrolik ve pnömatik kaçak', 'MEK', 'P2',
        ARRAY['Hidrolik hortumdan yağ sızıyor, zemin kaygan.',
              'Pnömatik bağlantıdan sürekli hava kaçağı sesi geliyor.'],
        'Hortum ve rakorlar yenilendi, sızıntı kontrol edildi.'),
       ('OTM-SNS', 'Sensör ve kontrol paneli', 'OTM', 'P3',
        ARRAY['Acil stop butonuna basınca hat durmuyor.',
              'Kapı emniyet sensörü yanlış konumda, hat kapı açıkken çalışıyor.'],
        'Sensör ayarlandı, emniyet devresi doğrulandı.'),
       ('BT-AG', 'Ağ, kamera ve kartlı geçiş', 'BT', 'P4',
        ARRAY['Rampadaki güvenlik kamerası görüntü vermiyor.',
              'Kartlı geçiş turnikesi açık kalıyor.'],
        'Cihaz değiştirildi, kayıt kontrol edildi.'),
       ('TES-KRK', 'Korkuluk, merdiven ve zemin', 'TES', 'P2',
        ARRAY['Platform korkuluğunun bir bölümü eksik.',
              'Merdiven basamağı kırık, kaymaz bant kopmuş.',
              'Zeminde çukur oluşmuş, forklift geçişinde sarsıntı var.'],
        'Korkuluk ve basamak onarıldı, zemin yamandı.'),
       ('YNG-EKP', 'Yangın ekipmanı', 'YNG', 'P1',
        ARRAY['Yangın söndürücünün basıncı kırmızı bölgede.',
              'Yangın dolabının önü paletlerle kapatılmış.',
              'Sprinkler başlığı hasarlı.'],
        'Ekipman yenilendi, erişim yolu açıldı ve kontrol kartı güncellendi.'),
       ('YRD-BSN', 'Basınçlı hava, buhar ve kazan', 'YRD', 'P2',
        ARRAY['Kazan dairesinde buhar kaçağı var.',
              'Kompresör emniyet ventili sürekli öttürüyor.'],
        'Conta değiştirildi, basınç testi yapıldı.'),
       ('DEP-IST', 'Raf, istif ve forklift', 'DEP', 'P2',
        ARRAY['Raf ayağı forklift çarpması sonucu eğilmiş.',
              'Paletler üç kat üst üste dengesiz istiflenmiş.',
              'Forklift geri vites uyarı sesi çalışmıyor.'],
        'Raf ayağı değiştirildi, istif düzeni sağlandı.'),
       ('CEV-KMY', 'Kimyasal dökülme ve kaygan zemin', 'CEV', 'P1',
        ARRAY['Boya kimyasalı zemine dökülmüş, buhar kokusu var.',
              'Atık yağ variller etrafına taşmış.'],
        'Dökülme emici malzemeyle temizlendi, atıklar lisanslı firmaya verildi.');

INSERT INTO category (code, name, default_unit_id, default_priority)
SELECT c.code, c.name, u.id, c.priority
FROM demo_category c JOIN unit u ON u.code = c.unit
ON CONFLICT (code) DO NOTHING;

INSERT INTO equipment (location_id, unit_id, code, qr_code, name, type, criticality)
SELECT l.id, u.id, e.code, e.qr, e.name, e.type, e.criticality
FROM (VALUES ('A-PRS1', 'MEK', 'PRS-01', 'E-DMPRS22345', '400 ton eksantrik pres', 'Pres', 'CRITICAL'),
             ('A-PRS1', 'ELK', 'EP-01', 'E-DMEP223456', 'Pres hattı 1 ana panosu', 'Elektrik panosu', 'HIGH'),
             ('A-PRS2', 'MEK', 'PRS-02', 'E-DMPRS22346', '250 ton hidrolik pres', 'Pres', 'CRITICAL'),
             ('A-PRS2', 'OTM', 'PLC-02', 'E-DMPKC22347', 'Pres hattı 2 kontrol paneli', 'PLC', 'HIGH'),
             ('A-KYN', 'MEK', 'KYN-R1', 'E-DMKYN2R348', 'Kaynak robotu hücresi', 'Robot', 'HIGH'),
             ('A-BYH', 'CEV', 'BYH-K1', 'E-DMBYH2K349', 'Boya kabini', 'Kabin', 'HIGH'),
             ('B-HMD', 'DEP', 'FRK-03', 'E-DMFRK22352', 'Akülü forklift 3', 'Forklift', 'MEDIUM'),
             ('B-HMD', 'DEP', 'RAF-12', 'E-DMRAF22353', 'Selektif raf sırası 12', 'Raf', 'MEDIUM'),
             ('B-SVK', 'BT', 'KMR-07', 'E-DMKMR22354', 'Rampa güvenlik kamerası', 'Kamera', 'LOW'),
             ('D-KZN', 'YRD', 'KZN-01', 'E-DMKZN22355', 'Buhar kazanı', 'Kazan', 'CRITICAL'),
             ('D-KMP', 'YRD', 'KMP-K1', 'E-DMKMP2K356', 'Vidalı kompresör K1', 'Kompresör', 'HIGH'),
             ('A-KYN', 'YNG', 'YD-04', 'E-DMYD223457', 'Yangın dolabı 4', 'Yangın dolabı', 'HIGH'),
             ('B-SVK', 'YNG', 'YSC-11', 'E-DMYSC22358', 'Yangın söndürücü 11', 'Söndürücü', 'MEDIUM'),
             ('C-YMK', 'ELK', 'EP-09', 'E-DMEP923459', 'Yemekhane tali panosu', 'Elektrik panosu', 'MEDIUM'))
         AS e (location, unit, code, qr, name, type, criticality)
JOIN location l ON l.code = e.location
JOIN site s ON s.id = l.site_id AND s.code = 'DEMO'
JOIN unit u ON u.code = e.unit
ON CONFLICT (code) DO NOTHING;

-- People -----------------------------------------------------------------------------------

CREATE TEMPORARY TABLE demo_people (employee_no varchar(32), full_name varchar(200),
    job_title varchar(120), roles text[], unit varchar(32), member_role varchar(16))
    ON COMMIT DROP;

INSERT INTO demo_people
VALUES ('isg1', 'Selin Aydın', 'İSG Müdürü', ARRAY['EMPLOYEE', 'OHS_SPECIALIST', 'EXECUTIVE'], NULL, NULL),
       ('isg2', 'Murat Kaya', 'İş Güvenliği Uzmanı (A)', ARRAY['EMPLOYEE', 'OHS_SPECIALIST'], NULL, NULL),
       ('isg3', 'Elif Şahin', 'İş Güvenliği Uzmanı (B)', ARRAY['EMPLOYEE', 'OHS_SPECIALIST'], NULL, NULL),
       ('yonetim1', 'Kemal Arslan', 'Fabrika Müdürü', ARRAY['EMPLOYEE', 'EXECUTIVE'], NULL, NULL),
       ('yonetim2', 'Ayşe Doğan', 'Bakım Müdürü', ARRAY['EMPLOYEE', 'EXECUTIVE'], NULL, NULL),
       ('sorumlu.elk', 'Hakan Yıldız', 'Elektrik Bakım Şefi', ARRAY['EMPLOYEE'], 'ELK', 'MANAGER'),
       ('sorumlu.mek', 'Serkan Öztürk', 'Mekanik Bakım Şefi', ARRAY['EMPLOYEE'], 'MEK', 'MANAGER'),
       ('sorumlu.otm', 'Burak Çelik', 'Otomasyon Şefi', ARRAY['EMPLOYEE'], 'OTM', 'MANAGER'),
       ('sorumlu.bt', 'Zeynep Koç', 'BT Sorumlusu', ARRAY['EMPLOYEE'], 'BT', 'MANAGER'),
       ('sorumlu.tes', 'Mehmet Kurt', 'Tesis Bakım Şefi', ARRAY['EMPLOYEE'], 'TES', 'MANAGER'),
       ('sorumlu.yng', 'Ali Erdem', 'İtfaiye Amiri', ARRAY['EMPLOYEE'], 'YNG', 'MANAGER'),
       ('sorumlu.yrd', 'Cem Aksoy', 'Yardımcı Tesisler Şefi', ARRAY['EMPLOYEE'], 'YRD', 'MANAGER'),
       ('sorumlu.dep', 'Fatma Polat', 'Depo Şefi', ARRAY['EMPLOYEE'], 'DEP', 'MANAGER'),
       ('sorumlu.cev', 'Deniz Güneş', 'Çevre Sorumlusu', ARRAY['EMPLOYEE'], 'CEV', 'MANAGER'),
       ('personel.elk1', 'Okan Tekin', 'Elektrik Teknisyeni', ARRAY['EMPLOYEE'], 'ELK', 'STAFF'),
       ('personel.elk2', 'Emre Bulut', 'Elektrik Teknisyeni', ARRAY['EMPLOYEE'], 'ELK', 'STAFF'),
       ('personel.mek1', 'Volkan Acar', 'Mekanik Bakım Ustası', ARRAY['EMPLOYEE'], 'MEK', 'STAFF'),
       ('personel.mek2', 'Tolga Kılıç', 'Bakım Teknisyeni', ARRAY['EMPLOYEE'], 'MEK', 'STAFF'),
       ('personel.otm1', 'Gökhan Eren', 'Otomasyon Teknisyeni', ARRAY['EMPLOYEE'], 'OTM', 'STAFF'),
       ('personel.otm2', 'Sibel Uçar', 'Enstrüman Teknisyeni', ARRAY['EMPLOYEE'], 'OTM', 'STAFF'),
       ('personel.bt1', 'Kaan Demir', 'BT Destek Uzmanı', ARRAY['EMPLOYEE'], 'BT', 'STAFF'),
       ('personel.bt2', 'İrem Tan', 'Ağ Teknisyeni', ARRAY['EMPLOYEE'], 'BT', 'STAFF'),
       ('personel.tes1', 'Hüseyin Şen', 'Tesis Bakım Personeli', ARRAY['EMPLOYEE'], 'TES', 'STAFF'),
       ('personel.tes2', 'Recep Avcı', 'İnşaat Ustası', ARRAY['EMPLOYEE'], 'TES', 'STAFF'),
       ('personel.yng1', 'Uğur Yalçın', 'İtfaiye Eri', ARRAY['EMPLOYEE'], 'YNG', 'STAFF'),
       ('personel.yng2', 'Barış Keskin', 'Acil Durum Ekip Üyesi', ARRAY['EMPLOYEE'], 'YNG', 'STAFF'),
       ('personel.yrd1', 'Ercan Toprak', 'Kazan Operatörü', ARRAY['EMPLOYEE'], 'YRD', 'STAFF'),
       ('personel.yrd2', 'Nihat Özer', 'Kompresör Teknisyeni', ARRAY['EMPLOYEE'], 'YRD', 'STAFF'),
       ('personel.dep1', 'Yusuf Işık', 'Forklift Operatörü', ARRAY['EMPLOYEE'], 'DEP', 'STAFF'),
       ('personel.dep2', 'Gamze Altun', 'Depo Personeli', ARRAY['EMPLOYEE'], 'DEP', 'STAFF'),
       ('personel.cev1', 'Sinan Karaca', 'Çevre Teknisyeni', ARRAY['EMPLOYEE'], 'CEV', 'STAFF'),
       ('personel.cev2', 'Hatice Oral', 'Temizlik Personeli', ARRAY['EMPLOYEE'], 'CEV', 'STAFF'),
       ('calisan01', 'Ahmet Yılmaz', 'Pres Operatörü', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan02', 'Büşra Aslan', 'Kalite Kontrol Teknisyeni', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan03', 'Mustafa Çınar', 'Kaynakçı', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan04', 'Merve Kaplan', 'Boya Operatörü', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan05', 'İbrahim Güler', 'Vardiya Amiri', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan06', 'Esra Koçak', 'Planlama Uzmanı', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan07', 'Osman Bayram', 'Sevkiyat Görevlisi', ARRAY['EMPLOYEE'], NULL, NULL),
       ('calisan08', 'Ceren Duman', 'Satın Alma Uzmanı', ARRAY['EMPLOYEE'], NULL, NULL);

INSERT INTO app_user (employee_no, full_name, email, job_title, password_hash, kvkk_consent_at)
SELECT employee_no, full_name, employee_no || '@ornek-fabrika.test', job_title, '!', now()
FROM demo_people
ON CONFLICT (employee_no) DO NOTHING;

INSERT INTO user_role (user_id, role_id)
SELECT u.id, r.id
FROM demo_people p
JOIN app_user u ON u.employee_no = p.employee_no
CROSS JOIN LATERAL unnest(p.roles) AS granted (role_code)
JOIN role r ON r.code = granted.role_code
ON CONFLICT DO NOTHING;

INSERT INTO unit_member (unit_id, user_id, member_role, title)
SELECT un.id, u.id, p.member_role, p.job_title
FROM demo_people p
JOIN app_user u ON u.employee_no = p.employee_no
JOIN unit un ON un.code = p.unit
ON CONFLICT DO NOTHING;

-- Hazard reports ---------------------------------------------------------------------------
-- Report n (1 oldest, 150 newest) is about 14 hours after report n - 1. The newest six wait for
-- review, a few are under review or rejected, the rest became work orders.

ALTER TABLE demo_category ADD COLUMN places text[];

UPDATE demo_category c
SET places = p.places
FROM (VALUES ('ELK-KBL', ARRAY['A-PRS1', 'A-PRS2', 'A-KYN', 'C-YMK', 'D-KMP']),
             ('ELK-AYD', ARRAY['C-OFS', 'B-HMD', 'A-KYN', 'E-OTP']),
             ('MEK-KRY', ARRAY['A-PRS1', 'A-PRS2', 'A-KYN']),
             ('MEK-SZN', ARRAY['A-PRS2', 'A-PRS1', 'D-KMP']),
             ('OTM-SNS', ARRAY['A-PRS2', 'A-PRS1', 'A-KYN']),
             ('BT-AG', ARRAY['B-SVK', 'C-OFS', 'E-OTP']),
             ('TES-KRK', ARRAY['A-BYH', 'B-HMD', 'C-YMK', 'E-OTP']),
             ('YNG-EKP', ARRAY['A-KYN', 'B-SVK', 'A-BYH', 'C-YMK']),
             ('YRD-BSN', ARRAY['D-KZN', 'D-KMP']),
             ('DEP-IST', ARRAY['B-HMD', 'B-SVK']),
             ('CEV-KMY', ARRAY['A-BYH', 'E-ATK', 'B-HMD'])) AS p (code, places)
WHERE c.code = p.code;

CREATE TEMPORARY TABLE demo_report ON COMMIT DROP AS
WITH draws AS (
    SELECT n, random() AS r_cat, random() AS r_place, random() AS r_text, random() AS r_eq,
           random() AS r_rep, random() AS r_x, random() AS r_y, random() AS r_type,
           random() AS r_src,
           now() - make_interval(mins => (150 - n) * 864 + floor(random() * 600)::int)
               AS created_at
    FROM generate_series(1, 150) AS n),
     picked AS (
    SELECT d.*, c.code AS category_code,
           c.description[1 + floor(d.r_text * cardinality(c.description))::int] AS description,
           c.places[1 + floor(d.r_place * cardinality(c.places))::int] AS place
    FROM draws d
    JOIN (SELECT demo_category.*, row_number() OVER (ORDER BY code) - 1 AS ordinal
          FROM demo_category) c ON c.ordinal = floor(d.r_cat * 11))
SELECT uuidv7() AS id, p.n, p.created_at, p.description,
       (ARRAY['UNSAFE_CONDITION', 'UNSAFE_CONDITION', 'UNSAFE_ACT', 'NEAR_MISS', 'FAULT'])
           [1 + floor(p.r_type * 5)::int] AS type,
       (ARRAY['WEB', 'IOS', 'ANDROID', 'ANDROID'])[1 + floor(p.r_src * 4)::int] AS source,
       cat.id AS category_id, l.id AS location_id, l.site_id,
       ST_SetSRID(ST_MakePoint(ST_XMin(l.area) + p.r_x * (ST_XMax(l.area) - ST_XMin(l.area)),
                               ST_YMin(l.area) + p.r_y * (ST_YMax(l.area) - ST_YMin(l.area))),
                  4326) AS position,
       CASE WHEN p.r_eq < 0.5 THEN (SELECT e.id FROM equipment e
                                    WHERE e.location_id = l.id
                                    ORDER BY md5(e.code || p.n) LIMIT 1) END AS equipment_id,
       (SELECT u.id FROM app_user u
        WHERE u.employee_no = CASE
            WHEN p.r_rep < 0.6 THEN 'calisan0' || (1 + floor(p.r_rep / 0.6 * 8))::int
            ELSE (SELECT dp.employee_no FROM demo_people dp
                  ORDER BY md5(dp.employee_no || p.n) LIMIT 1) END) AS reporter_id,
       (SELECT u.id FROM app_user u
        WHERE u.employee_no = 'isg' || (1 + p.n % 3)) AS specialist_id,
       CASE WHEN p.n >= 145 THEN 'SUBMITTED'
            WHEN p.n >= 120 AND p.n % 9 = 4 THEN 'UNDER_REVIEW'
            WHEN p.n % 11 = 5 THEN 'REJECTED'
            ELSE 'CONVERTED' END AS plan,
       p.created_at + make_interval(mins => 15 + (p.n % 4) * 10) AS reviewed_at
FROM picked p
JOIN category cat ON cat.code = p.category_code
JOIN location l ON l.code = p.place
JOIN site s ON s.id = l.site_id AND s.code = 'DEMO';

-- Work orders: due dates from the SLA policy, state from the age of the work, times that keep
-- their order and never lie in the future.

CREATE TEMPORARY TABLE demo_work ON COMMIT DROP AS
WITH base AS (
    SELECT r.id AS report_id, r.n, r.specialist_id, r.reviewed_at, cat.code AS category_code,
           u.id AS unit_id, r.category_id, r.location_id, r.equipment_id,
           r.reviewed_at + make_interval(mins => 10 + floor(random() * 120)::int) AS created_at,
           CASE WHEN random() < 0.12 AND cat.default_priority <> 'P1'
                    THEN 'P' || (CAST(substr(cat.default_priority, 2) AS int) - 1)
                ELSE cat.default_priority END AS priority,
           random() AS r_state, random() AS r1, random() AS r2, random() AS r3,
           random() AS r_hold, random() AS r_staff
    FROM demo_report r
    JOIN category cat ON cat.id = r.category_id
    JOIN unit u ON u.id = cat.default_unit_id
    WHERE r.plan = 'CONVERTED'),
     timed AS (
    SELECT b.*, sp.id AS sla_policy_id, sp.response_minutes AS resp,
           sp.resolution_minutes AS res,
           EXTRACT(EPOCH FROM now() - b.created_at) / 60 - 5 AS elapsed,
           CASE
               WHEN b.created_at < now() - interval '20 days' THEN
                   CASE WHEN b.r_state < 0.86 THEN 'CLOSED' WHEN b.r_state < 0.92 THEN 'CANCELLED'
                        WHEN b.r_state < 0.96 THEN 'ON_HOLD' ELSE 'IN_PROGRESS' END
               WHEN b.created_at < now() - interval '7 days' THEN
                   CASE WHEN b.r_state < 0.55 THEN 'CLOSED' WHEN b.r_state < 0.70 THEN 'RESOLVED'
                        WHEN b.r_state < 0.82 THEN 'IN_PROGRESS'
                        WHEN b.r_state < 0.90 THEN 'ON_HOLD' ELSE 'ASSIGNED' END
               ELSE
                   CASE WHEN b.r_state < 0.20 THEN 'OPEN' WHEN b.r_state < 0.42 THEN 'ASSIGNED'
                        WHEN b.r_state < 0.67 THEN 'IN_PROGRESS'
                        WHEN b.r_state < 0.80 THEN 'ON_HOLD'
                        WHEN b.r_state < 0.92 THEN 'RESOLVED' ELSE 'CLOSED' END
           END AS status
    FROM base b
    JOIN sla_policy sp ON sp.priority = b.priority),
     offsets AS (
    SELECT t.*,
           5 + t.r1 * LEAST(t.resp * 0.3, 120) AS o_assign,
           GREATEST(t.resp * (0.25 + 1.1 * t.r2), 5 + t.r1 * LEAST(t.resp * 0.3, 120) + 5)
               AS o_start
    FROM timed t),
     planned AS (
    SELECT o.*,
           o.o_start + (o.res - o.resp) * (0.1 + 1.05 * o.r3) + 30 AS o_resolve,
           o.o_assign + 30 + o.r2 * 2000 AS o_cancel
    FROM offsets o),
     scaled AS (
    SELECT p.*,
           p.o_resolve + 60 + p.r1 * 1440 AS o_close,
           p.o_start + (p.o_resolve - p.o_start) * 0.3 AS o_hold
    FROM planned p),
     fitted AS (
    SELECT s.*,
           LEAST(1.0, s.elapsed / GREATEST(1.0, CASE s.status
               WHEN 'ASSIGNED' THEN s.o_assign
               WHEN 'IN_PROGRESS' THEN s.o_start
               WHEN 'ON_HOLD' THEN s.o_hold
               WHEN 'RESOLVED' THEN s.o_resolve
               WHEN 'CLOSED' THEN s.o_close
               WHEN 'CANCELLED' THEN s.o_cancel
               ELSE 1 END)) AS f
    FROM scaled s)
SELECT uuidv7() AS id, f.report_id, f.n, f.specialist_id, f.category_code, f.unit_id,
       f.category_id, f.location_id, f.equipment_id, f.priority, f.status, f.sla_policy_id,
       f.created_at,
       f.created_at + make_interval(mins => f.resp) AS response_due_at,
       f.created_at + make_interval(mins => f.res) AS resolution_due_at,
       CASE WHEN f.status <> 'OPEN'
                THEN f.created_at + make_interval(secs => f.o_assign * f.f * 60) END
           AS assigned_at,
       CASE WHEN f.status IN ('IN_PROGRESS', 'ON_HOLD', 'RESOLVED', 'CLOSED')
                THEN f.created_at + make_interval(secs => f.o_start * f.f * 60) END AS started_at,
       CASE WHEN f.status = 'ON_HOLD'
                THEN f.created_at + make_interval(secs => f.o_hold * f.f * 60) END AS hold_at,
       CASE WHEN f.status IN ('RESOLVED', 'CLOSED')
                THEN f.created_at + make_interval(secs => f.o_resolve * f.f * 60) END
           AS resolved_at,
       CASE WHEN f.status = 'CLOSED'
                THEN f.created_at + make_interval(secs => f.o_close * f.f * 60) END AS closed_at,
       CASE WHEN f.status = 'CANCELLED'
                THEN f.created_at + make_interval(secs => f.o_cancel * f.f * 60) END
           AS cancelled_at,
       f.status = 'CLOSED' AND f.r_hold < 0.2 AS had_hold,
       f.created_at + make_interval(secs => (f.o_start + (f.o_resolve - f.o_start) * 0.2) * f.f * 60)
           AS past_hold_start,
       f.created_at + make_interval(secs => (f.o_start + (f.o_resolve - f.o_start) * 0.6) * f.f * 60)
           AS past_hold_end,
       (ARRAY['MATERIAL', 'APPROVAL', 'CONTRACTOR', 'PRODUCTION_STOP'])
           [1 + floor(f.r_hold * 4)::int] AS hold_reason,
       (SELECT m.user_id FROM unit_member m
        WHERE m.unit_id = f.unit_id AND m.member_role = 'MANAGER'
        ORDER BY m.user_id LIMIT 1) AS manager_id,
       (SELECT m.user_id FROM unit_member m
        WHERE m.unit_id = f.unit_id AND m.member_role = 'STAFF'
        ORDER BY md5(CAST(m.user_id AS text) || f.n) LIMIT 1) AS assignee_id
FROM fitted f;

ALTER TABLE demo_work ADD COLUMN wo_no varchar(20);
ALTER TABLE demo_report ADD COLUMN report_no varchar(20);

UPDATE demo_report r
SET report_no = numbered.report_no
FROM (SELECT d.id, 'BLD-' || d.year || '-' || lpad(CAST(coalesce(c.last_value, 0)
              + row_number() OVER (PARTITION BY d.year ORDER BY d.created_at) AS text), 6, '0')
              AS report_no
      FROM (SELECT id, created_at,
                   CAST(EXTRACT(YEAR FROM created_at AT TIME ZONE 'Europe/Istanbul') AS int)
                       AS year
            FROM demo_report) d
      LEFT JOIN document_counter c ON c.kind = 'BLD' AND c.year = d.year) numbered
WHERE numbered.id = r.id;

UPDATE demo_work w
SET wo_no = numbered.wo_no
FROM (SELECT d.id, 'IE-' || d.year || '-' || lpad(CAST(coalesce(c.last_value, 0)
              + row_number() OVER (PARTITION BY d.year ORDER BY d.created_at) AS text), 6, '0')
              AS wo_no
      FROM (SELECT id, created_at,
                   CAST(EXTRACT(YEAR FROM created_at AT TIME ZONE 'Europe/Istanbul') AS int)
                       AS year
            FROM demo_work) d
      LEFT JOIN document_counter c ON c.kind = 'IE' AND c.year = d.year) numbered
WHERE numbered.id = w.id;

INSERT INTO document_counter (kind, year, last_value)
SELECT kind, CAST(split_part(no, '-', 2) AS smallint), max(CAST(split_part(no, '-', 3) AS int))
FROM (SELECT 'BLD' AS kind, report_no AS no FROM demo_report
      UNION ALL
      SELECT 'IE', wo_no FROM demo_work) numbers
GROUP BY 1, 2
ON CONFLICT (kind, year) DO UPDATE SET last_value = GREATEST(document_counter.last_value,
                                                             excluded.last_value);

INSERT INTO hazard_report (id, report_no, type, status, description, category_id, equipment_id,
                           site_id, location_id, position, reporter_id, source,
                           client_request_id, reviewed_by, reviewed_at, rejection_reason,
                           created_at, created_by, updated_at, updated_by)
SELECT r.id, r.report_no, r.type,
       CASE r.plan
           WHEN 'CONVERTED' THEN CASE w.status WHEN 'CLOSED' THEN 'CLOSED'
                                               WHEN 'CANCELLED' THEN 'UNDER_REVIEW'
                                               ELSE 'CONVERTED' END
           ELSE r.plan END,
       r.description, r.category_id, r.equipment_id, r.site_id, r.location_id, r.position,
       r.reporter_id, r.source, gen_random_uuid(),
       CASE WHEN r.plan <> 'SUBMITTED' THEN r.specialist_id END,
       CASE WHEN r.plan <> 'SUBMITTED' THEN r.reviewed_at END,
       CASE WHEN r.plan = 'REJECTED'
                THEN 'İSG kapsamında değil; ilgili birime yönlendirildi.' END,
       r.created_at, r.reporter_id, coalesce(w.closed_at, w.cancelled_at, r.created_at),
       r.reporter_id
FROM demo_report r
LEFT JOIN demo_work w ON w.report_id = r.id;

INSERT INTO work_order (id, wo_no, title, description, status, priority, unit_id, assignee_id,
                        category_id, location_id, equipment_id, sla_policy_id, response_due_at,
                        resolution_due_at, interim_measure, resolution_note, started_at,
                        resolved_at, closed_at, closed_by, created_at, created_by, updated_at,
                        updated_by)
SELECT w.id, w.wo_no, left(c.name || ': ' || r.description, 150), r.description, w.status,
       w.priority, w.unit_id,
       CASE WHEN w.status <> 'OPEN' THEN w.assignee_id END,
       w.category_id, w.location_id, w.equipment_id, w.sla_policy_id, w.response_due_at,
       w.resolution_due_at,
       CASE WHEN w.priority = 'P1' THEN 'Alan şeritle kapatıldı, enerji kesildi ve uyarı levhası asıldı.' END,
       CASE WHEN w.status IN ('RESOLVED', 'CLOSED') THEN c.resolution END,
       w.started_at, w.resolved_at, w.closed_at,
       CASE WHEN w.status = 'CLOSED' THEN w.specialist_id END,
       w.created_at, w.specialist_id,
       coalesce(w.closed_at, w.cancelled_at, w.resolved_at, w.hold_at, w.started_at,
                w.assigned_at, w.created_at),
       w.specialist_id
FROM demo_work w
JOIN demo_report r ON r.id = w.report_id
JOIN demo_category c ON c.code = w.category_code;

INSERT INTO work_order_report (work_order_id, report_id, link_type, linked_by, linked_at,
                               unlinked_at)
SELECT id, report_id, 'ORIGIN', specialist_id, created_at, cancelled_at
FROM demo_work;

INSERT INTO work_order_assignment (work_order_id, unit_id, assignee_id, assigned_by,
                                   assigned_at, ended_at, end_reason)
SELECT id, unit_id, assignee_id, manager_id, assigned_at,
       coalesce(closed_at, cancelled_at),
       CASE WHEN closed_at IS NOT NULL THEN 'CLOSED'
            WHEN cancelled_at IS NOT NULL THEN 'CANCELLED: Mükerrer iş, başka iş emriyle giderildi.'
       END
FROM demo_work
WHERE status <> 'OPEN';

INSERT INTO work_order_hold (work_order_id, reason, started_at, ended_at, created_by)
SELECT id, hold_reason, hold_at, NULL, assignee_id FROM demo_work WHERE status = 'ON_HOLD'
UNION ALL
SELECT id, hold_reason, past_hold_start, past_hold_end, assignee_id FROM demo_work WHERE had_hold;

-- Timelines --------------------------------------------------------------------------------

INSERT INTO timeline_event (report_id, actor_id, event_type, from_status, to_status, payload,
                            occurred_at)
SELECT id, reporter_id, 'REPORT_SUBMIT', NULL, 'SUBMITTED',
       jsonb_build_object('type', type, 'source', source, 'attachments', '0'), created_at
FROM demo_report
UNION ALL
SELECT id, specialist_id, 'REPORT_REVIEW', 'SUBMITTED', 'UNDER_REVIEW', '{}', reviewed_at
FROM demo_report WHERE plan <> 'SUBMITTED'
UNION ALL
SELECT id, specialist_id, 'REPORT_REJECT', 'UNDER_REVIEW', 'REJECTED',
       jsonb_build_object('reason', 'İSG kapsamında değil; ilgili birime yönlendirildi.'),
       reviewed_at + interval '5 minutes'
FROM demo_report WHERE plan = 'REJECTED'
UNION ALL
SELECT r.id, w.specialist_id, 'REPORT_CONVERT', 'UNDER_REVIEW', 'CONVERTED',
       jsonb_build_object('workOrderId', w.id, 'woNo', w.wo_no), w.created_at
FROM demo_report r JOIN demo_work w ON w.report_id = r.id
UNION ALL
SELECT r.id, w.specialist_id, 'REPORT_CLOSE', 'CONVERTED', 'CLOSED',
       jsonb_build_object('workOrderId', w.id, 'woNo', w.wo_no), w.closed_at
FROM demo_report r JOIN demo_work w ON w.report_id = r.id WHERE w.status = 'CLOSED'
UNION ALL
SELECT r.id, w.specialist_id, 'REPORT_RETURN_TO_REVIEW', 'CONVERTED', 'UNDER_REVIEW',
       jsonb_build_object('workOrderId', w.id, 'woNo', w.wo_no,
                          'reason', 'Mükerrer iş, başka iş emriyle giderildi.'), w.cancelled_at
FROM demo_report r JOIN demo_work w ON w.report_id = r.id WHERE w.status = 'CANCELLED';

INSERT INTO timeline_event (work_order_id, actor_id, event_type, from_status, to_status,
                            payload, occurred_at)
SELECT id, specialist_id, 'WORK_ORDER_CREATE', NULL, 'OPEN',
       jsonb_build_object('reportId', report_id, 'unitId', unit_id, 'priority', priority,
                          'responseDueAt', response_due_at, 'resolutionDueAt', resolution_due_at),
       created_at
FROM demo_work
UNION ALL
SELECT id, manager_id, 'WORK_ORDER_ASSIGN', 'OPEN', 'ASSIGNED',
       jsonb_build_object('assigneeId', assignee_id, 'reassigned', 'false'), assigned_at
FROM demo_work WHERE status <> 'OPEN'
UNION ALL
SELECT id, assignee_id, 'WORK_ORDER_START', 'ASSIGNED', 'IN_PROGRESS', '{}', started_at
FROM demo_work WHERE started_at IS NOT NULL
UNION ALL
SELECT id, assignee_id, 'WORK_ORDER_HOLD', 'IN_PROGRESS', 'ON_HOLD',
       jsonb_build_object('holdReason', hold_reason), coalesce(hold_at, past_hold_start)
FROM demo_work WHERE status = 'ON_HOLD' OR had_hold
UNION ALL
SELECT id, assignee_id, 'WORK_ORDER_RESUME', 'ON_HOLD', 'IN_PROGRESS', '{}', past_hold_end
FROM demo_work WHERE had_hold
UNION ALL
SELECT w.id, w.assignee_id, 'WORK_ORDER_RESOLVE', 'IN_PROGRESS', 'RESOLVED',
       jsonb_build_object('resolutionNote', c.resolution, 'evidencePhotos', '0'), w.resolved_at
FROM demo_work w JOIN demo_category c ON c.code = w.category_code
WHERE w.resolved_at IS NOT NULL
UNION ALL
SELECT id, specialist_id, 'WORK_ORDER_VERIFY', 'RESOLVED', 'CLOSED', '{}', closed_at
FROM demo_work WHERE status = 'CLOSED'
UNION ALL
SELECT id, specialist_id, 'WORK_ORDER_CANCEL', 'ASSIGNED', 'CANCELLED',
       jsonb_build_object('reason', 'Mükerrer iş, başka iş emriyle giderildi.'), cancelled_at
FROM demo_work WHERE status = 'CANCELLED';
