INSERT OR IGNORE INTO posts (slug,title_ar,title_en,excerpt_ar,excerpt_en,body_ar,body_en,image,tags,health,published,published_at) VALUES
('about-jijan-honey','عسل الجيجان البري (عسل الحلاب): نادر من شمال سوريا','Wild Jijan (Hallab) honey: a rarity from northern Syria','عسل الحلاب النادر من أزهار نبات الجيجان البري في شمال سوريا. تعرف على مصدره وسبب ندرته وطعمه.','The rare Hallab honey from wild jijan flowers in northern Syria. Its source, why it is rare and how it tastes.','عسل الجيجان البري، ويعرف أيضا باسم «عسل الحلاب»، عسل نادر يجمعه النحل من أزهار نبات الجيجان البري، وهو من فصيلة الفربيون (Euphorbia helioscopia). يشتهر في بلاد الشام، وخاصة في شمال سوريا والبادية السورية، حيث ينبت الجيجان بريا متفرقا في الأراضي بعد الحصاد.

## لماذا هو نادر؟
لأن نبات الجيجان ينبت متفرقا وليس في حقول واسعة، فإنتاج عسله محدود في كل موسم، ولا يتوفر بكميات كبيرة.

## طعمه وقوامه
طعمه قوي بنكهة برية مميزة يعرفها من تذوقه، وقوامه سائل متوسط. ومثل كل عسل أصلي، قد يتبلور مع الوقت، وهذا طبيعي.

## ماذا يقول العلم؟
تنتشر عن عسل الجيجان ادعاءات علاجية كثيرة، لكن لا توجد دراسات كافية تثبتها. هو عسل بري نادر بطعم مميز، وفوائده هي فوائد العسل الطبيعي عموما.

## كيف تستمتع به؟
- ملعقة صغيرة وحدها لتتذوق نكهته البرية.
- على الفطور مع اللبنة وزيت الزيتون، كما في بيوت الشام.
- مع الشاي أو الزهورات الدافئة.

## كيف تحفظه؟
احفظه في مكان جاف بعيد عن الشمس، وأغلق العلبة جيدا، واستعمل ملعقة جافة. لا تضعه في الثلاجة. وإذا تبلور فهذا أمر طبيعي، ضع العلبة في ماء دافئ (لا مغلي) حتى يعود سائلا.

## تنبيه مهم
لا يعطى العسل بأي نوع للرضع دون سنة. ومرضى السكري يحسبونه ضمن السكريات اليومية. والعسل غذاء طيب، لكنه لا يغني عن العلاج الذي يصفه الطبيب.','Wild Jijan honey, also known as "Hallab honey", is a rare honey that bees gather from the flowers of the wild jijan plant, a spurge (Euphorbia helioscopia). It is known across the Levant, especially in northern Syria and the Syrian steppe, where jijan grows wild and scattered on land after the harvest.

## Why is it rare?
Because jijan grows scattered rather than in wide fields, each season yields only a limited amount of its honey.

## Taste and texture
A strong, distinctive wild flavour, medium and runny. Like all real honey, it may crystallize over time, which is natural.

## What does science say?
Many medical claims circulate about Jijan honey, but there are not enough studies to prove them. It is a rare wild honey with a distinctive taste, and its benefits are those of natural honey in general.

## How to enjoy it
- A small spoon on its own to taste its wild character.
- At breakfast with labneh and olive oil, as in Levantine homes.
- With tea or warm herbal infusions.

## How to store it
Keep it somewhere dry and out of the sun, close the jar well and use a dry spoon. Do not refrigerate it. If it crystallizes, that is natural: stand the jar in warm (not boiling) water until it turns liquid again.

## Important
Never give honey of any kind to babies under one year. People with diabetes should count it as sugar. Honey is a good food, but it does not replace treatment prescribed by a doctor.','/assets/blog/about-jijan-honey.jpg','أنواع العسل',1,1,datetime('now'));
INSERT OR IGNORE INTO products (slug,category,name_ar,name_en,desc_ar,desc_en,image,gallery,tags,featured,active,sort) VALUES ('jijan-honey','honey','عسل الجيجان البري','Wild Jijan Honey','عسل الجيجان البري، ويعرف أيضا بعسل الحلاب، عسل نادر من أزهار نبات الجيجان البري في شمال سوريا والبادية السورية. إنتاجه محدود لأن النبات ينبت متفرقا. لونه ذهبي كهرماني، وطعمه قوي بنكهة برية مميزة.','Wild Jijan honey, also known as Hallab honey, is a rare honey from the flowers of the wild jijan plant in northern Syria and the Syrian steppe. Production is limited because the plant grows scattered. Golden amber with a strong, distinctive wild flavour.','/assets/products/jijan-honey.jpg?v=1','/assets/products/jijan-honey-info.jpg
/assets/products/jijan-honey-cert.jpg','medium,runny,plain,breakfast',0,1,18);
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'250 غ','250 g',150,0,'JIJAN-HONEY-250G',1 FROM products WHERE slug='jijan-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='250 g');
INSERT INTO variants (product_id,label_ar,label_en,price,stock,sku,sort) SELECT id,'500 غ','500 g',280,0,'JIJAN-HONEY-500G',2 FROM products WHERE slug='jijan-honey' AND NOT EXISTS (SELECT 1 FROM variants v WHERE v.product_id=products.id AND v.label_en='500 g');
