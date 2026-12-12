-- Starter inventory. setup.js runs this only when the vehicles table is empty.

INSERT INTO categories (name) VALUES
    ('Trucks'), ('Vans'), ('Cars'), ('SUVs')
ON CONFLICT (name) DO NOTHING;

INSERT INTO vehicles (category_id, make, model, year, price, mileage, description) VALUES
    ((SELECT id FROM categories WHERE name = 'Trucks'), 'Chevrolet', 'Silverado 1500', 2019, 28995.00, 61250,
     'Crew cab with a 5.3L V8, tow package, and a clean one-owner history.'),
    ((SELECT id FROM categories WHERE name = 'Trucks'), 'Ford', 'F-150', 2018, 26500.00, 74800,
     'XLT SuperCrew with four-wheel drive and a spray-in bedliner.'),
    ((SELECT id FROM categories WHERE name = 'Vans'), 'Ford', 'Transit 250', 2017, 21900.00, 88400,
     'Cargo van with shelving, a rear camera, and recent brake service.'),
    ((SELECT id FROM categories WHERE name = 'Vans'), 'Honda', 'Odyssey', 2018, 23750.00, 69300,
     'Seats eight, power sliding doors, and a rear entertainment system.'),
    ((SELECT id FROM categories WHERE name = 'Cars'), 'Toyota', 'Camry', 2020, 22495.00, 42100,
     'SE trim with lane-keep assist, a backup camera, and excellent fuel economy.'),
    ((SELECT id FROM categories WHERE name = 'Cars'), 'BMW', '430i', 2019, 27900.00, 38650,
     '4 Series coupe with leather seats, a sunroof, and a full service record.'),
    ((SELECT id FROM categories WHERE name = 'SUVs'), 'Ford', 'Explorer', 2019, 29800.00, 52900,
     'XLT with third-row seating, a tow package, and a new set of tires.'),
    ((SELECT id FROM categories WHERE name = 'SUVs'), 'Honda', 'CR-V', 2021, 26450.00, 33200,
     'EX trim with all-wheel drive, Apple CarPlay, and a spotless interior.');

-- Photos we have are used where they exist; everything else shows the placeholder.
INSERT INTO vehicle_images (vehicle_id, image_url, is_primary)
SELECT v.id,
       CASE v.model
           WHEN 'Silverado 1500' THEN '/images/vehicles/silverado.jpg'
           WHEN 'Camry'          THEN '/images/vehicles/camry.jpg'
           WHEN '430i'           THEN '/images/vehicles/4series.jpg'
           WHEN 'Explorer'       THEN '/images/vehicles/explorer.jpg'
           ELSE '/images/vehicles/imageComingSoon.jpg'
       END,
       TRUE
FROM vehicles v;
