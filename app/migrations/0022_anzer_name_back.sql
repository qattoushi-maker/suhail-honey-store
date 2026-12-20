UPDATE products SET name_ar = 'عسل أنزر التركي',
  desc_ar = REPLACE(REPLACE(desc_ar, 'هضبة أنزار', 'هضبة أنزر'), 'عسل أنزار', 'عسل أنزر'),
  image = '/assets/products/anzer-honey.jpg?v=3',
  gallery = '/assets/products/anzer-honey-info.jpg?v=3
/assets/products/anzer-honey-cert.jpg?v=3'
WHERE slug = 'anzer-honey';
