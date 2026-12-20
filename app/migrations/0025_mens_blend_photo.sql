UPDATE products SET image = '/assets/products/suhail-saffron-blend.jpg?v=3',
  gallery = REPLACE(REPLACE(gallery, '/assets/products/suhail-saffron-blend-info.jpg', '/assets/products/suhail-saffron-blend-info.jpg?v=2'), '/assets/products/suhail-saffron-blend-cert.jpg', '/assets/products/suhail-saffron-blend-cert.jpg?v=2')
WHERE slug = 'suhail-saffron-blend' AND gallery NOT LIKE '%saffron-blend-info.jpg?v=2%';
UPDATE products SET image = '/assets/products/suhail-saffron-blend.jpg?v=3' WHERE slug = 'suhail-saffron-blend';
