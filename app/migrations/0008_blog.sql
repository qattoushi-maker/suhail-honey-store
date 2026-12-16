CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL DEFAULT '',
  excerpt_ar TEXT NOT NULL DEFAULT '',
  excerpt_en TEXT NOT NULL DEFAULT '',
  body_ar TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '',
  tags TEXT NOT NULL DEFAULT '',
  health INTEGER NOT NULL DEFAULT 0,
  published INTEGER NOT NULL DEFAULT 1,
  published_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_posts_pub ON posts(published, published_at);
INSERT OR IGNORE INTO posts (slug,title_ar,title_en,excerpt_ar,excerpt_en,body_ar,body_en,image,tags,health,published,published_at) VALUES
('honey-benefits','فوائد العسل الطبيعي: ما الذي يقوله العلم؟','The benefits of natural honey: what does science say?','العسل غذاء قديم يحبه الناس، لكن أي فوائده مثبتة فعلا؟ نلخص لك ما تقوله الدراسات بلا مبالغة.','Honey is an ancient food people love, but which of its benefits are actually proven? A clear summary without exaggeration.','العسل الطبيعي سكر طبيعي في الأساس، لكنه ليس سكرا فقط. يحتوي على كميات صغيرة من مضادات الأكسدة والإنزيمات والأحماض العضوية، وتختلف هذه المكونات حسب نوع الزهور التي جمع منها النحل.

## ما الذي تدعمه الدراسات؟
- **تهدئة السعال:** أظهرت دراسات أن ملعقة عسل قبل النوم قد تخفف السعال الناتج عن نزلات البرد عند الأطفال فوق سنة وعند الكبار.
- **مضادات الأكسدة:** العسل الداكن مثل السدر والسمر يحتوي عادة على مضادات أكسدة أكثر من العسل الفاتح.
- **بديل أفضل من السكر الأبيض في الطعم:** حلاوة العسل أعلى، فيكفي قدر أقل منه لتحلية المشروب.

## ما الذي لا يصح قوله؟
العسل ليس دواء يعالج الأمراض المزمنة، ولا يغني عن العلاج الذي يصفه الطبيب. وهو يرفع سكر الدم مثل أي سكر، فالاعتدال مهم.

## كيف تستفيد منه بشكل صحيح؟
- ملعقة أو ملعقتان في اليوم ضمن غذاء متوازن.
- أضفه إلى المشروبات الدافئة بعد أن تبرد قليلا، لا إلى الماء المغلي.
- اختر عسلا معروف المصدر.

العسل نعمة وغذاء طيب، واستمتاعك به باعتدال هو أفضل طريقة للاستفادة منه.','Natural honey is mostly natural sugar, but it is not just sugar. It contains small amounts of antioxidants, enzymes and organic acids, and these vary with the flowers the bees visited.

## What the research supports
- **Soothing coughs:** studies show a spoon of honey before bed may ease cough from colds in children over one year and in adults.
- **Antioxidants:** darker honeys such as sidr and samar usually contain more antioxidants than light honeys.
- **A better-tasting sweetener:** honey is sweeter than white sugar, so less is needed to sweeten a drink.

## What should not be claimed
Honey is not a medicine that cures chronic disease, and it does not replace treatment prescribed by a doctor. It raises blood sugar like any sugar, so moderation matters.

## How to enjoy it well
- One or two spoons a day as part of a balanced diet.
- Add it to warm drinks after they cool a little, not to boiling water.
- Choose honey with a known source.

Honey is a good food, and enjoying it in moderation is the best way to benefit from it.','/assets/blog/honey-benefits.jpg','health',1,1,datetime('now','-9 hours')),
('honey-for-cough','العسل والسعال: متى يفيد وكيف تستخدمه؟','Honey and cough: when it helps and how to use it','ملعقة عسل قبل النوم من أشهر الوصفات المنزلية للسعال. متى تفيد فعلا، ومتى يجب زيارة الطبيب؟','A spoon of honey before bed is one of the best-known home remedies for cough. When does it really help, and when should you see a doctor?','عندما يصاب أحد أفراد العائلة بنزلة برد، يكون العسل من أول ما نلجأ إليه. والخبر الجيد أن لهذه العادة أساسا علميا.

## ماذا تقول الدراسات؟
راجعت دراسات علمية استخدام العسل للسعال الناتج عن التهابات الجهاز التنفسي العلوي، ووجدت أنه قد يخفف شدة السعال وعدد مراته ويحسن النوم، خاصة عند الأطفال فوق سنة.

## طريقة الاستخدام
- **للأطفال من سنة إلى 5 سنوات:** نصف ملعقة صغيرة قبل النوم.
- **للأطفال من 6 إلى 11 سنة:** ملعقة صغيرة.
- **للكبار:** ملعقة إلى ملعقتين صغيرتين، وحدها أو في كوب ماء دافئ أو شاي مع ليمون.

## تحذير مهم
**لا تعط العسل أبدا لطفل عمره أقل من سنة**، لأنه قد يسبب تسمم الرضع (البوتيولزم).

## متى تزور الطبيب؟
- إذا استمر السعال أكثر من 3 أسابيع.
- إذا صاحبه ضيق تنفس أو حرارة عالية أو ألم في الصدر.
- إذا كان المصاب رضيعا أو كبيرا في السن أو لديه مرض مزمن.

عسل السدر وعسل السمر من الأنواع الداكنة الغنية التي يفضلها كثيرون في هذا الموسم.','When someone in the family catches a cold, honey is often the first thing we reach for. The good news is that this habit has a scientific basis.

## What the studies say
Research on honey for cough from upper respiratory infections found it may reduce how often and how hard people cough and improve sleep, especially in children over one year.

## How to use it
- **Children 1 to 5 years:** half a teaspoon before bed.
- **Children 6 to 11 years:** one teaspoon.
- **Adults:** one to two teaspoons, on its own or in warm water or tea with lemon.

## Important warning
**Never give honey to a child under one year old**, as it can cause infant botulism.

## When to see a doctor
- If the cough lasts more than 3 weeks.
- If there is shortness of breath, high fever or chest pain.
- If the person is a baby, elderly or has a chronic illness.

Sidr and samar are rich, dark honeys that many people prefer in this season.','/assets/blog/honey-for-cough.jpg','health',1,1,datetime('now','-8 hours')),
('honey-and-babies','لماذا لا يعطى العسل للرضع تحت عمر السنة؟','Why honey must not be given to babies under one','تحذير يجهله كثير من الأهل: ملعقة عسل صغيرة قد تكون خطرة على الرضيع. إليك السبب وما يجب فعله.','A warning many parents miss: even a small spoon of honey can be dangerous for a baby. Here is why, and what to do.','العسل آمن ومفيد للكبار والأطفال الأكبر سنا، لكنه **ممنوع على الرضع تحت 12 شهرا**، حتى لو كان طبيعيا وعالي الجودة.

## ما السبب؟
قد يحتوي العسل على جراثيم (أبواغ) بكتيريا تسمى كلوستريديوم البوتيولينوم. هذه الأبواغ لا تضر الكبار لأن جهازهم الهضمي يتخلص منها، لكن أمعاء الرضيع لم تكتمل بعد، فقد تنمو فيها البكتيريا وتفرز سما يسبب مرضا خطيرا يسمى تسمم الرضع.

## ما علامات الخطر؟
- إمساك غير معتاد.
- ضعف في الرضاعة وبكاء ضعيف.
- ارتخاء في الجسم وضعف في حركة الرأس.

إذا لاحظت هذه العلامات على رضيع تناول عسلا، **اتصل بالطوارئ فورا**.

## نصائح للأهل
- لا تضع العسل على اللهاية أو في الحليب أو الطعام قبل عمر السنة.
- انتبه للأطعمة الجاهزة التي قد تحتوي على عسل.
- بعد عمر السنة يمكن تقديم العسل بكميات صغيرة.

مشاركة هذه المعلومة مع الأهل قد تحمي طفلا.','Honey is safe and good for adults and older children, but it is **not allowed for babies under 12 months**, even when it is natural and high quality.

## Why?
Honey can contain spores of a bacterium called Clostridium botulinum. These spores do not harm adults, whose digestive system deals with them, but a baby''s gut is still developing, so the bacteria can grow there and release a toxin that causes a serious illness called infant botulism.

## Warning signs
- Unusual constipation.
- Weak feeding and a weak cry.
- Floppiness and poor head control.

If you notice these signs in a baby who had honey, **call emergency services right away**.

## Tips for parents
- Do not put honey on a pacifier or in milk or food before age one.
- Watch for ready-made foods that may contain honey.
- After the first birthday, honey can be given in small amounts.

Sharing this with other parents can protect a child.','/assets/blog/honey-and-babies.jpg','health',1,1,datetime('now','-7 hours')),
('honey-and-diabetes','العسل ومرضى السكري: ما الذي يجب أن تعرفه؟','Honey and diabetes: what you should know','هل العسل أفضل من السكر لمرضى السكري؟ الإجابة أدق مما يظن كثيرون.','Is honey better than sugar for people with diabetes? The answer is more precise than many think.','يسأل كثير من مرضى السكري: هل يمكنني تناول العسل بدل السكر؟ الإجابة المختصرة: العسل سكر طبيعي، ويرفع سكر الدم.

## ماذا يحتوي العسل؟
يتكون العسل في معظمه من الفركتوز والجلوكوز. الملعقة الكبيرة تحتوي تقريبا على 17 غراما من الكربوهيدرات و64 سعرة حرارية.

## هل هو أفضل من السكر الأبيض؟
- مؤشره الجلايسيمي أقل قليلا من السكر الأبيض، لكنه ما زال يرفع سكر الدم.
- لأنه أحلى، قد تحتاج كمية أقل منه.
- يحتوي على مضادات أكسدة لا توجد في السكر المكرر.

لكن هذا لا يعني أنه "مسموح بلا حدود".

## نصائح عملية
- **استشر طبيبك أو أخصائي التغذية** قبل إضافة العسل إلى نظامك.
- احسبه ضمن كمية الكربوهيدرات اليومية.
- تناوله مع وجبة تحتوي على بروتين أو ألياف، لا وحده على معدة فارغة.
- راقب سكر الدم بعد تناوله لتعرف تأثيره عليك.

العسل يمكن أن يكون جزءا من نظام متوازن لبعض الأشخاص، لكن القرار يعود لطبيبك وحالتك الصحية.','Many people with diabetes ask: can I have honey instead of sugar? The short answer: honey is a natural sugar, and it raises blood sugar.

## What is in honey?
Honey is mostly fructose and glucose. One tablespoon has about 17 grams of carbohydrate and 64 calories.

## Is it better than white sugar?
- Its glycemic index is a little lower than white sugar, but it still raises blood sugar.
- Because it is sweeter, you may need less of it.
- It has antioxidants that refined sugar does not.

But that does not make it "unlimited".

## Practical tips
- **Ask your doctor or dietitian** before adding honey to your diet.
- Count it in your daily carbohydrates.
- Have it with a meal that has protein or fibre, not alone on an empty stomach.
- Check your blood sugar afterwards to see how it affects you.

Honey can be part of a balanced diet for some people, but the decision belongs to your doctor and your health condition.','/assets/blog/honey-and-diabetes.jpg','health',1,1,datetime('now','-6 hours')),
('sidr-samar-luban','الفرق بين عسل السدر والسمر واللبان','Sidr, samar and frankincense honey: what is the difference?','ثلاثة من أشهر أنواع العسل في الخليج. نعرفك على طعم كل نوع ولونه ومتى تختاره.','Three of the best-known honeys in the Gulf. Get to know the taste and colour of each, and when to choose it.','يختلف العسل باختلاف الزهور التي يتغذى عليها النحل، فلكل نوع لون وطعم وقوام خاص.

## عسل السدر
يجمعه النحل من زهور شجرة السدر في جبال عمان واليمن، ويحصد غالبا مرة واحدة في السنة.
- **اللون:** كهرماني داكن.
- **الطعم:** غني وعميق مع نهاية دافئة.
- **القوام:** كثيف.
- **يناسب:** من يحب العسل الفاخر، وكهدية مميزة.

## عسل السمر
من زهور شجرة السمر (الأكاسيا) التي تنمو في الأودية الصحراوية.
- **اللون:** داكن يميل للأحمر.
- **الطعم:** قوي مع لمسة مرارة خفيفة.
- **يناسب:** محبي النكهات القوية، ومع الخبز والشاي.

## عسل اللبان
مرتبط بأشجار اللبان في ظفار، وله رائحة عطرية مميزة.
- **اللون:** ذهبي كهرماني.
- **الطعم:** عطري متوازن.
- **يناسب:** من يحب الطعم المختلف والمميز.

## كيف تختار؟
إذا كنت تحب الطعم العميق فاختر السدر، وللنكهة القوية اختر السمر، وللمسة العطرية اختر اللبان. ولا تعرف أي عسل يناسبك؟ جرب اختبار "اكتشف عسلك" في متجرنا.','Honey changes with the flowers the bees feed on, so every type has its own colour, taste and texture.

## Sidr honey
Bees collect it from sidr (jujube) tree flowers in the mountains of Oman and Yemen, usually harvested once a year.
- **Colour:** dark amber.
- **Taste:** rich and deep with a warm finish.
- **Texture:** thick.
- **Best for:** lovers of premium honey, and as a special gift.

## Samar honey
From the flowers of the samar (acacia) tree that grows in desert valleys.
- **Colour:** dark with a reddish tone.
- **Taste:** strong with a light bitter touch.
- **Best for:** fans of bold flavours, with bread and tea.

## Frankincense honey
Linked to the frankincense trees of Dhofar, with a distinctive aromatic scent.
- **Colour:** golden amber.
- **Taste:** aromatic and balanced.
- **Best for:** those who want something different.

## How to choose
For a deep taste choose sidr, for a bold flavour choose samar, and for an aromatic touch choose frankincense. Not sure? Try the "Find your honey" quiz in our store.','/assets/blog/sidr-samar-luban.jpg','guide',0,1,datetime('now','-5 hours')),
('real-honey','كيف تعرف العسل الأصلي من المغشوش؟','How to tell real honey from fake','اختبار الماء واختبار النار وغيرها من الطرق المنزلية المنتشرة. هل هي دقيقة فعلا؟','The water test, the flame test and other popular home tricks. Are they actually reliable?','تنتشر على الإنترنت طرق كثيرة لكشف غش العسل في البيت، لكن أغلبها غير دقيق.

## الطرق المنزلية الشائعة
- **اختبار كوب الماء:** يقال إن العسل الأصلي يستقر في القاع. لكن العسل المغشوش بشراب كثيف قد يستقر أيضا.
- **اختبار عود الكبريت أو النار:** يتأثر بنسبة الرطوبة أكثر من الجودة.
- **اختبار الإبهام:** يعتمد على الكثافة فقط، والكثافة تختلف من نوع لآخر.

هذه الطرق قد تعطيك فكرة عامة، لكنها **لا تثبت** أن العسل أصلي.

## الطريقة الأدق: التحليل المخبري
المختبرات تفحص العسل بتحاليل مثل نسبة الرطوبة ونوع السكريات وحبوب اللقاح، وتكشف إن كان مضافا إليه سكر أو شراب.

## علامات تطمئنك
- مصدر معروف وبائع يذكر منشأ العسل ونوعه.
- **التبلور ليس علامة غش**؛ أغلب أنواع العسل الطبيعي تتبلور مع الوقت والبرودة.
- سعر منطقي؛ العسل الفاخر مثل السدر لا يكون رخيصا جدا.

## ماذا نفعل في سهيل؟
نختار العسل من مناحل نعرفها، ونطلب تحاليل للدفعات قبل بيعها.','The internet is full of ways to test honey at home, but most of them are not reliable.

## Popular home tests
- **The water glass test:** real honey is said to sink. But honey mixed with a thick syrup can sink too.
- **The match or flame test:** it depends on moisture more than quality.
- **The thumb test:** it only reflects thickness, which differs between honey types.

These tests may give a rough idea, but they **do not prove** honey is real.

## The reliable way: lab testing
Labs check honey for moisture, sugar profile and pollen, and can show whether sugar or syrup was added.

## Reassuring signs
- A known source and a seller who states the origin and type.
- **Crystallisation is not a sign of fake honey**; most natural honeys crystallise with time and cold.
- A sensible price; premium honey such as sidr is never very cheap.

## What we do at Suhail
We source honey from apiaries we know and request lab tests for batches before selling.','/assets/blog/real-honey.jpg','guide',0,1,datetime('now','-4 hours')),
('storing-honey','كيف تحفظ العسل؟ ولماذا يتبلور؟','How to store honey, and why it crystallises','العسل من الأطعمة القليلة التي تعيش طويلا. اعرف كيف تحفظه، وكيف تعيد العسل المتبلور سائلا.','Honey is one of the few foods that lasts for a very long time. Learn how to store it and how to make crystallised honey runny again.','العسل الطبيعي يدوم طويلا إذا حفظ بشكل صحيح، لأن نسبة الرطوبة فيه منخفضة وحموضته تمنع نمو الجراثيم.

## طريقة الحفظ الصحيحة
- في علبة زجاجية محكمة الإغلاق.
- في مكان جاف بعيدا عن الشمس، في درجة حرارة الغرفة.
- استخدم ملعقة جافة ونظيفة دائما، لأن الماء يفسد العسل.
- **لا تحفظه في الثلاجة**؛ البرودة تسرع التبلور.

## لماذا يتبلور العسل؟
التبلور عملية طبيعية تحدث عندما يتحول جزء من الجلوكوز إلى بلورات. بعض الأنواع تتبلور بسرعة، وأخرى مثل السدر تبقى سائلة مدة أطول. **التبلور لا يعني أن العسل فاسد أو مغشوش.**

## كيف تعيده سائلا؟
1. ضع علبة العسل الزجاجية مغلقة في وعاء ماء دافئ (حوالي 40 درجة).
2. اتركها 10 إلى 15 دقيقة مع التقليب أحيانا.
3. لا تستخدم الميكروويف أو الماء المغلي، لأن الحرارة العالية تضعف خصائص العسل.

وكثيرون يفضلون العسل المتبلور، فهو كريمي وسهل الدهن على الخبز.','Natural honey lasts a long time when stored well, because its low moisture and natural acidity stop germs from growing.

## How to store it
- In a tightly closed glass jar.
- In a dry place away from sunlight, at room temperature.
- Always use a clean, dry spoon; water spoils honey.
- **Do not keep it in the fridge**; cold speeds up crystallisation.

## Why does honey crystallise?
Crystallisation is natural: part of the glucose forms crystals. Some honeys crystallise quickly, while others, such as sidr, stay runny longer. **Crystallised honey is not spoiled or fake.**

## How to make it runny again
1. Put the closed glass jar in a bowl of warm water (about 40°C).
2. Leave it 10 to 15 minutes, stirring now and then.
3. Do not use a microwave or boiling water; high heat weakens honey.

Many people prefer crystallised honey anyway: it is creamy and easy to spread.','/assets/blog/storing-honey.jpg','guide',0,1,datetime('now','-3 hours')),
('honey-for-skin-and-hair','العسل للبشرة والشعر: استخدامات بسيطة في البيت','Honey for skin and hair: simple uses at home','العسل مرطب طبيعي يحتفظ بالماء. إليك طرقا بسيطة لاستخدامه في روتين العناية.','Honey is a natural humectant that holds on to moisture. Here are simple ways to use it in your care routine.','يستخدم العسل في العناية بالجمال منذ القدم، والسبب العلمي أنه **مرطب طبيعي** يجذب الماء ويحتفظ به.

## للبشرة
- **قناع ترطيب بسيط:** ملعقة صغيرة من العسل على بشرة نظيفة لمدة 10 دقائق ثم اغسله بماء فاتر.
- **مع الزبادي:** ملعقة عسل مع ملعقتين زبادي لقناع ناعم ومهدئ.
- **للشفاه الجافة:** طبقة رقيقة من العسل قبل النوم.

## للشعر
- امزج ملعقة عسل مع ملعقتين زيت زيتون أو زيت جوز الهند، ووزعه على أطراف الشعر 20 دقيقة قبل الغسل.

## تنبيهات
- **اختبر على جزء صغير من الجلد أولا**، خاصة إذا كانت لديك حساسية من حبوب اللقاح أو منتجات النحل.
- لا تضع العسل على الجروح المفتوحة أو الحروق؛ هذه تحتاج عناية طبية.
- العسل لا يعالج حب الشباب أو الأمراض الجلدية، واستشر طبيب الجلدية لأي مشكلة مستمرة.

وإذا كنت تفضل منتجا جاهزا، جرب قناع العسل للبشرة وزيت العسل للشعر من مجموعة سهيل للتجميل.','Honey has been used in beauty care for centuries, and the scientific reason is simple: it is a **natural humectant** that attracts and holds water.

## For skin
- **A simple moisturising mask:** a teaspoon of honey on clean skin for 10 minutes, then rinse with lukewarm water.
- **With yoghurt:** one spoon of honey and two of yoghurt for a soft, soothing mask.
- **For dry lips:** a thin layer of honey before bed.

## For hair
- Mix a spoon of honey with two spoons of olive or coconut oil and apply to the ends 20 minutes before washing.

## Cautions
- **Patch test on a small area first**, especially if you are allergic to pollen or bee products.
- Do not put honey on open wounds or burns; these need medical care.
- Honey does not cure acne or skin disease; see a dermatologist for any ongoing problem.

Prefer something ready-made? Try the honey face mask and honey hair oil from Suhail''s beauty range.','/assets/blog/honey-for-skin-and-hair.jpg','beauty',1,1,datetime('now','-2 hours')),
('honey-and-wounds','العسل والجروح: الفرق بين العسل الطبي وعسل المائدة','Honey and wounds: medical-grade honey vs table honey','تستخدم بعض المستشفيات ضمادات بالعسل، لكن هذا لا يعني أن تضع عسل المطبخ على الجرح.','Some hospitals use honey dressings, but that does not mean you should put kitchen honey on a wound.','قد تسمع أن العسل يستخدم في علاج الجروح، وهذا صحيح جزئيا، لكن بشروط مهمة.

## العسل الطبي
تستخدم بعض المستشفيات والعيادات **عسلا طبيا معقما** مخصصا للجروح، يأتي في أنابيب أو ضمادات جاهزة. هذا العسل:
- معقم بطريقة خاصة لقتل الجراثيم والأبواغ.
- مصنع ومختبر للاستخدام الطبي.
- يستخدم تحت إشراف طبي.

## لماذا لا تستخدم عسل المائدة على الجروح؟
عسل الطعام، مهما كان طبيعيا وفاخرا، **غير معقم**، وقد يحتوي على جراثيم أو أبواغ لا تضر عند الأكل لكنها قد تلوث الجرح المفتوح.

## ماذا تفعل عند الإصابة بجرح؟
- اغسل الجرح البسيط بالماء النظيف والصابون.
- غطه بضمادة نظيفة.
- راجع الطبيب إذا كان الجرح عميقا أو ملوثا أو ظهرت عليه علامات التهاب مثل الاحمرار والانتفاخ والحرارة، أو إذا كنت مريض سكري.

استمتع بعسلك في الطعام، واترك علاج الجروح للمنتجات الطبية المخصصة لها.','You may hear that honey is used to treat wounds. That is partly true, with important conditions.

## Medical-grade honey
Some hospitals and clinics use **sterile medical-grade honey** made for wounds, supplied in tubes or ready dressings. This honey is:
- Sterilised in a special way to kill germs and spores.
- Made and tested for medical use.
- Used under medical supervision.

## Why not use table honey on wounds?
Food honey, however natural and premium, is **not sterile** and may contain germs or spores that are harmless to eat but can contaminate an open wound.

## What to do with a wound
- Wash a minor wound with clean water and soap.
- Cover it with a clean dressing.
- See a doctor if the wound is deep or dirty, shows signs of infection such as redness, swelling or warmth, or if you have diabetes.

Enjoy your honey at the table, and leave wound care to medical products made for it.','/assets/blog/honey-and-wounds.jpg','health',1,1,datetime('now','-1 hours'));
