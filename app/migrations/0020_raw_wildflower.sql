UPDATE products SET active = 1, category = 'honey', name_ar = 'عسل الأزهار البرية الخام الأمريكي', name_en = 'Raw American Wildflower Honey',
  desc_ar = 'عسل خام غير مصفى من أزهار برية متنوعة في الولايات المتحدة. لونه ذهبي برتقالي وقوامه عكر قليلا لأنه لم يمر بأي تصفية، وطعمه زهري طبيعي متوازن.',
  desc_en = 'Raw, unfiltered honey from mixed wildflowers in the United States. Golden orange and slightly cloudy because it is never filtered, with a natural, balanced floral taste.',
  image = '/assets/products/wildflower-honey.jpg?v=4',
  gallery = '/assets/products/wildflower-honey-info.jpg
/assets/products/wildflower-honey-cert.jpg',
  featured = 0, sort = 17
WHERE slug = 'wildflower-honey';
UPDATE variants SET stock = 0 WHERE label_en IN ('250 g', '500 g') AND product_id = (SELECT id FROM products WHERE slug = 'wildflower-honey');
UPDATE variants SET active = 0 WHERE label_en NOT IN ('250 g', '500 g') AND product_id = (SELECT id FROM products WHERE slug = 'wildflower-honey');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',0,0,'WILDFLOWER-HONEY-250G',1 FROM products WHERE slug='wildflower-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',0,0,'WILDFLOWER-HONEY-500G',2 FROM products WHERE slug='wildflower-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
