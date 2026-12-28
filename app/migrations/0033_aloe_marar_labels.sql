-- Jar labels now match the product names (عسل الصبار / عسل المرار).
UPDATE products SET image = '/assets/products/aloe-honey.jpg?v=5' WHERE slug = 'aloe-honey';
UPDATE products SET image = '/assets/products/marar-honey.jpg?v=5' WHERE slug = 'marar-honey';
UPDATE products SET gallery = REPLACE(REPLACE(gallery, '/assets/products/aloe-honey-info.jpg', '/assets/products/aloe-honey-info.jpg?v=5'), '/assets/products/aloe-honey-cert.jpg', '/assets/products/aloe-honey-cert.jpg?v=5') WHERE slug = 'aloe-honey' AND gallery NOT LIKE '%aloe-honey-info.jpg?v=5%';
UPDATE posts SET image = '/assets/products/aloe-honey.jpg?v=5' WHERE image LIKE '/assets/products/aloe-honey.jpg%';
UPDATE posts SET image = '/assets/products/marar-honey.jpg?v=5' WHERE image LIKE '/assets/products/marar-honey.jpg%';
