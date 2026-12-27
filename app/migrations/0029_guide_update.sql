UPDATE posts SET
  body_ar = REPLACE(REPLACE(body_ar, 'ستة عشر نوعا من العسل', 'أنواعا كثيرة من العسل'), '- **المشط العربي:** العسل في أقراصه الشمعية كما هو في الخلية.', '- **المشط العربي:** عسل نحل عربي سائل بلون برتقالي صافٍ.
- **السدر العصيمي الملكي:** أفخم درجات السدر اليمني، كثيف جدا بطعم الكراميل.
- **العسل الحولي:** يترك عاما كاملا فيصبح أكثف وأعمق لونا.'),
  body_en = REPLACE(REPLACE(body_en, 'sixteen honey types', 'many honey types'), '- **Arabic comb:** honey in its wax comb, just as in the hive.', '- **Arabic comb:** liquid Arabian bee honey, clear bright orange.
- **Royal Osaimi sidr:** the finest Yemeni sidr, very thick with a caramel taste.
- **Hawli:** left for a full year, so it grows thicker and deeper in colour.'),
  excerpt_ar = REPLACE(excerpt_ar, 'ستة عشر نوعا من العسل، فأيها يناسبك؟', 'أنواع كثيرة من العسل، فأيها يناسبك؟'),
  excerpt_en = REPLACE(excerpt_en, 'Sixteen honey types: which one suits you?', 'So many honey types: which one suits you?')
WHERE slug = 'honey-types-guide';
