-- New jar photos: bust browser caches for the honey products whose image is still the stock file.
UPDATE products SET image = image || '?v=2'
WHERE image IN (
  '/assets/products/sidr-honey.jpg','/assets/products/samar-honey.jpg','/assets/products/luban-honey.jpg',
  '/assets/products/wildflower-honey.jpg','/assets/products/multifloral-honey.jpg','/assets/products/annual-honey.jpg',
  '/assets/products/seasonal-limited.jpg','/assets/products/suhail-saffron-blend.jpg','/assets/products/suhail-thyme-blend.jpg'
);
