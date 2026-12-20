UPDATE products SET image = '/assets/products/sidr-honey.jpg?v=3' WHERE slug = 'sidr-honey';
UPDATE products SET image = '/assets/products/luban-honey.jpg?v=3' WHERE slug = 'luban-honey';
UPDATE products SET image = '/assets/products/majra-honey.jpg?v=3' WHERE slug = 'majra-honey';
UPDATE products SET image = '/assets/products/parsley-honey.jpg?v=3' WHERE slug = 'parsley-honey';
UPDATE products SET image = '/assets/products/wildflower-honey.jpg?v=3' WHERE slug = 'wildflower-honey';
UPDATE products SET gallery = REPLACE(gallery, '/assets/products/sidr-honey-info.jpg', '/assets/products/sidr-honey-info.jpg?v=2') WHERE slug = 'sidr-honey' AND gallery NOT LIKE '%sidr-honey-info.jpg?v=2%';
UPDATE products SET gallery = REPLACE(gallery, '/assets/products/luban-honey-info.jpg', '/assets/products/luban-honey-info.jpg?v=2') WHERE slug = 'luban-honey' AND gallery NOT LIKE '%luban-honey-info.jpg?v=2%';
UPDATE products SET gallery = REPLACE(gallery, '/assets/products/majra-honey-info.jpg', '/assets/products/majra-honey-info.jpg?v=2') WHERE slug = 'majra-honey' AND gallery NOT LIKE '%majra-honey-info.jpg?v=2%';
UPDATE products SET gallery = REPLACE(gallery, '/assets/products/parsley-honey-info.jpg', '/assets/products/parsley-honey-info.jpg?v=2') WHERE slug = 'parsley-honey' AND gallery NOT LIKE '%parsley-honey-info.jpg?v=2%';
