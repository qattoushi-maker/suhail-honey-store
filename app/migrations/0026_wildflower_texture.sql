UPDATE products SET image = '/assets/products/wildflower-honey.jpg?v=5',
  gallery = REPLACE(gallery, '/assets/products/wildflower-honey-info.jpg', '/assets/products/wildflower-honey-info.jpg?v=2')
WHERE slug = 'wildflower-honey' AND gallery NOT LIKE '%wildflower-honey-info.jpg?v=2%';
UPDATE products SET image = '/assets/products/wildflower-honey.jpg?v=5' WHERE slug = 'wildflower-honey';
