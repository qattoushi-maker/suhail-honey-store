-- Suhail store schema (additive only).
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  desc_ar TEXT NOT NULL DEFAULT '',
  desc_en TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS variants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  label_ar TEXT NOT NULL,
  label_en TEXT NOT NULL,
  price REAL NOT NULL,
  compare_at REAL,
  stock INTEGER NOT NULL DEFAULT 0,
  sku TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_variants_product ON variants(product_id);
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  pass TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  pass TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_attempts_key ON login_attempts(key, at);
CREATE TABLE IF NOT EXISTS wishlist (
  customer_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (customer_id, product_id)
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  customer_id INTEGER,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  zone TEXT NOT NULL,
  address TEXT NOT NULL,
  slot TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  gift_wrap INTEGER NOT NULL DEFAULT 0,
  gift_message TEXT NOT NULL DEFAULT '',
  subtotal REAL NOT NULL,
  discount REAL NOT NULL DEFAULT 0,
  discount_code TEXT NOT NULL DEFAULT '',
  delivery_fee REAL NOT NULL DEFAULT 0,
  extras_fee REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  payment TEXT NOT NULL DEFAULT 'cod',
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  status TEXT NOT NULL DEFAULT 'new',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  variant_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  variant_label TEXT NOT NULL,
  qty INTEGER NOT NULL,
  price REAL NOT NULL,
  gift_group TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);
CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  by_name TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS discounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL DEFAULT 'percent',
  value REAL NOT NULL,
  min_subtotal REAL NOT NULL DEFAULT 0,
  max_uses INTEGER NOT NULL DEFAULT 0,
  used INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  expires_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS stock_moves (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  variant_id INTEGER NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  ref TEXT NOT NULL DEFAULT '',
  by_name TEXT NOT NULL DEFAULT '',
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'general',
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS subscribers (
  email TEXT PRIMARY KEY,
  code TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'footer',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('sidr-honey','honey','عسل السدر العماني','Omani Sidr Honey','عسل سدر من جبال ظفار، كثيف القوام بطعم عميق ونهاية دافئة. يجمع في موسم إزهار السدر مرة واحدة في السنة.','Sidr honey from the Dhofar mountains, thick with a deep taste and a warm finish. Harvested once a year when the sidr trees flower.','/assets/products/sidr-honey.jpg','strong,thick,plain,gift,wellness',1,1,1);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',125,20,'SIDR-HONEY-250G',1 FROM products WHERE slug='sidr-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',230,20,'SIDR-HONEY-500G',2 FROM products WHERE slug='sidr-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'1 كغ','1 kg',425,20,'SIDR-HONEY-1KG',3 FROM products WHERE slug='sidr-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='1 kg');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('luban-honey','honey','عسل اللبان','Frankincense Honey','عسل فاتح بلمسة من رائحة اللبان الظفاري، ناعم على اللسان ومناسب للهدايا.','A light honey with a hint of Dhofari frankincense aroma, smooth on the palate and a favourite for gifting.','/assets/products/luban-honey.jpg','medium,runny,plain,gift,signature',1,1,2);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',140,20,'LUBAN-HONE-250G',1 FROM products WHERE slug='luban-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',260,20,'LUBAN-HONE-500G',2 FROM products WHERE slug='luban-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'1 كغ','1 kg',475,20,'LUBAN-HONE-1KG',3 FROM products WHERE slug='luban-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='1 kg');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('samar-honey','honey','عسل السمر','Samar Honey','عسل داكن من أشجار السمر البرية، قوي النكهة وقليل الحلاوة الحادة.','A dark honey from wild samar acacia trees, bold in flavour and less sharply sweet.','/assets/products/samar-honey.jpg','strong,thick,plain,daily,wellness',1,1,3);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',115,20,'SAMAR-HONE-250G',1 FROM products WHERE slug='samar-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',215,20,'SAMAR-HONE-500G',2 FROM products WHERE slug='samar-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'1 كغ','1 kg',390,20,'SAMAR-HONE-1KG',3 FROM products WHERE slug='samar-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='1 kg');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('wildflower-honey','honey','عسل الزهور البرية','Wildflower Honey','عسل ذهبي خفيف من أزهار برية متنوعة، مناسب للفطور والشاي يوميا.','A light golden honey from mixed wildflowers, made for breakfast and everyday tea.','/assets/products/wildflower-honey.jpg','mild,runny,plain,daily',0,1,4);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',105,20,'WILDFLOWER-250G',1 FROM products WHERE slug='wildflower-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',195,20,'WILDFLOWER-500G',2 FROM products WHERE slug='wildflower-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'1 كغ','1 kg',355,20,'WILDFLOWER-1KG',3 FROM products WHERE slug='wildflower-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='1 kg');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('multifloral-honey','honey','عسل متعدد الأزهار','Multifloral Honey','عسل متوازن من رحيق أزهار متعددة، طعمه لطيف ويناسب كل العائلة.','A balanced honey from many blossoms, gentle in taste and loved by the whole family.','/assets/products/multifloral-honey.jpg','mild,runny,plain,daily',0,1,5);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',98,20,'MULTIFLORA-250G',1 FROM products WHERE slug='multifloral-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',180,20,'MULTIFLORA-500G',2 FROM products WHERE slug='multifloral-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'1 كغ','1 kg',335,20,'MULTIFLORA-1KG',3 FROM products WHERE slug='multifloral-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='1 kg');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('annual-honey','honey','العسل الحولي','Annual Honey','عسل يترك في الخلية موسما كاملا قبل القطف، قوامه كثيف ولونه كهرماني عميق.','Left in the hive for a full season before harvest, thick in body and deep amber in colour.','/assets/products/annual-honey.jpg','strong,thick,plain,wellness',0,1,6);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',155,20,'ANNUAL-HON-250G',1 FROM products WHERE slug='annual-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',285,20,'ANNUAL-HON-500G',2 FROM products WHERE slug='annual-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'1 كغ','1 kg',525,20,'ANNUAL-HON-1KG',3 FROM products WHERE slug='annual-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='1 kg');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('suhail-thyme-blend','honey','تركيبة سهيل بالزعتر البري','Suhail Wild Thyme Blend','تركيبة من بيت سهيل: عسل مختار مع أوراق الزعتر البري، عطرية ومنعشة.','A Suhail house blend of selected honey with wild thyme leaves, aromatic and fresh.','/assets/products/suhail-thyme-blend.jpg','medium,thick,herbs,wellness,signature',1,1,7);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',145,20,'SUHAIL-THY-250G',1 FROM products WHERE slug='suhail-thyme-blend' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',270,20,'SUHAIL-THY-500G',2 FROM products WHERE slug='suhail-thyme-blend' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'1 كغ','1 kg',495,20,'SUHAIL-THY-1KG',3 FROM products WHERE slug='suhail-thyme-blend' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='1 kg');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('suhail-saffron-blend','honey','تركيبة سهيل بالزعفران','Suhail Saffron Blend','تركيبة من بيت سهيل: عسل ذهبي مع خيوط الزعفران الأصلي، لون دافئ ورائحة فاخرة.','A Suhail house blend of golden honey with real saffron threads, warm in colour and rich in aroma.','/assets/products/suhail-saffron-blend.jpg','medium,thick,saffron,gift,signature',1,1,8);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',165,20,'SUHAIL-SAF-250G',1 FROM products WHERE slug='suhail-saffron-blend' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',305,20,'SUHAIL-SAF-500G',2 FROM products WHERE slug='suhail-saffron-blend' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'1 كغ','1 kg',560,20,'SUHAIL-SAF-1KG',3 FROM products WHERE slug='suhail-saffron-blend' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='1 kg');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('seasonal-limited','honey','إصدار موسمي محدود','Limited Seasonal Edition','كمية محدودة من أفضل قطفة في الموسم، تقدم في علبة هدية خاصة.','A limited run of the season''s finest harvest, presented in a special gift box.','/assets/products/seasonal-limited.jpg','strong,thick,plain,gift,signature',0,1,9);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',175,20,'SEASONAL-L-250G',1 FROM products WHERE slug='seasonal-limited' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',325,20,'SEASONAL-L-500G',2 FROM products WHERE slug='seasonal-limited' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'1 كغ','1 kg',595,20,'SEASONAL-L-1KG',3 FROM products WHERE slug='seasonal-limited' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='1 kg');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('oud-honey-mist','beauty','رذاذ عود وعسل','Oud and Honey Mist','رذاذ للجسم والشعر يجمع دفء العود مع نعومة العسل.','A body and hair mist pairing the warmth of oud with the softness of honey.','/assets/products/oud-honey-mist.jpg','gift',1,1,10);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'100 مل','100 ml',140,20,'OUD-HONEY--100ML',1 FROM products WHERE slug='oud-honey-mist' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='100 ml');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('honey-hair-oil','beauty','زيت العسل للشعر','Honey Hair Oil','زيت خفيف للشعر بخلاصة العسل وزيوت طبيعية، يمنح لمعانا ونعومة.','A light hair oil with honey extract and natural oils for shine and softness.','/assets/products/honey-hair-oil.jpg','',0,1,11);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'50 مل','50 ml',75,20,'HONEY-HAIR-50ML',1 FROM products WHERE slug='honey-hair-oil' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='50 ml');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('honey-face-mask','beauty','قناع العسل للبشرة','Honey Face Mask','قناع كريمي بالعسل للعناية الأسبوعية بالبشرة.','A creamy honey mask for a weekly skin care ritual.','/assets/products/honey-face-mask.jpg','',0,1,12);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'150 غ','150 g',85,20,'HONEY-FACE-150G',1 FROM products WHERE slug='honey-face-mask' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='150 g');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('body-honey-scrub','beauty','مقشر الجسم بالعسل','Honey Body Scrub','مقشر بالسكر والعسل يترك البشرة ناعمة ومعطرة.','A sugar and honey scrub that leaves skin soft and lightly scented.','/assets/products/body-honey-scrub.jpg','',0,1,13);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'200 غ','200 g',90,20,'BODY-HONEY-200G',1 FROM products WHERE slug='body-honey-scrub' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='200 g');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('wild-chamomile','special','بابونج بري','Wild Chamomile','أزهار بابونج مجففة لشاي مسائي هادئ.','Dried chamomile flowers for a calm evening tea.','/assets/products/wild-chamomile.jpg','herbs',0,1,14);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'100 غ','100 g',42,20,'WILD-CHAMO-100G',1 FROM products WHERE slug='wild-chamomile' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='100 g');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('saffron-pouch','special','زعفران','Saffron','خيوط زعفران أصلية بلون أحمر عميق ورائحة قوية.','Genuine saffron threads with a deep red colour and strong aroma.','/assets/products/saffron-pouch.jpg','saffron,gift',1,1,15);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'5 غ','5 g',95,20,'SAFFRON-PO-5G',1 FROM products WHERE slug='saffron-pouch' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='5 g');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('sumac','special','سماق','Sumac','سماق مطحون بلون أحمر وطعم حامض منعش للسلطات والمشاوي.','Ground sumac with a red colour and fresh tang for salads and grills.','/assets/products/sumac.jpg','',0,1,16);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'200 غ','200 g',38,20,'SUMAC-200G',1 FROM products WHERE slug='sumac' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='200 g');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('lemon-verbena','special','لويزة','Lemon Verbena','أوراق لويزة مجففة لشاي عطري بنكهة الليمون.','Dried lemon verbena leaves for a fragrant lemony tea.','/assets/products/lemon-verbena.jpg','herbs',0,1,17);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'100 غ','100 g',45,20,'LEMON-VERB-100G',1 FROM products WHERE slug='lemon-verbena' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='100 g');
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,tags,featured,active,sort) VALUES ('gift-set-classic','special','مجموعة هدايا كلاسيكية','Classic Gift Set','علبة هدية فاخرة تضم عسل السدر وعسل اللبان مع زعفران وملعقة عسل خشبية.','A luxury gift box with Sidr and Frankincense honey, saffron and a wooden honey dipper.','/assets/products/gift-set-classic.jpg','gift',1,1,18);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'علبة','Box',320,20,'GIFT-SET-C-BOX',1 FROM products WHERE slug='gift-set-classic' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='Box');
