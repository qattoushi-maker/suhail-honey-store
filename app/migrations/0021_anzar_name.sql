UPDATE products SET name_ar = 'عسل أنزار التركي',
  desc_ar = REPLACE(REPLACE(desc_ar, 'هضبة أنزر', 'هضبة أنزار'), 'عسل أنزر', 'عسل أنزار'),
  image = '/assets/products/anzer-honey.jpg?v=2',
  gallery = '/assets/products/anzer-honey-info.jpg?v=2
/assets/products/anzer-honey-cert.jpg?v=2'
WHERE slug = 'anzer-honey';
