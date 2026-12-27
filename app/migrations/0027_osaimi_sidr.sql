UPDATE products SET
  name_ar = 'عسل السدر اليمني العصيمي الملكي',
  name_en = 'Royal Yemeni Osaimi Sidr Honey',
  desc_ar = 'عسل السدر العصيمي من وادي العصيمات في اليمن، من أشهر أنواع عسل السدر اليمني وأغلاها. يجمعه النحل من أزهار أشجار السدر في موسم الخريف، ونختار منه الدرجة الملكية. كثيف جدا، لونه كهرماني غامق بلمسة حمراء، وطعمه غني يشبه الكراميل والزبدة. يقدم ملعقة صباحا وحده، وهو من أفخم الهدايا والضيافة.',
  desc_en = 'Osaimi sidr honey from Al-Osaimat in Yemen, one of the most famous and prized Yemeni sidr honeys. Bees gather it from sidr blossoms in the autumn season, and we select the royal grade. Very thick, dark amber with a reddish tone, and a rich caramel, buttery taste. Enjoy a spoonful in the morning; a truly fine gift and a centrepiece of hospitality.',
  image = '/assets/products/osaimi-sidr-honey.jpg?v=1',
  gallery = '/assets/products/osaimi-sidr-honey-info.jpg
/assets/products/osaimi-sidr-honey-cert.jpg',
  tags = CASE WHEN tags = '' OR tags IS NULL THEN 'thick,dark,gift,premium' ELSE tags END
WHERE slug = 'p-my071hw8';
