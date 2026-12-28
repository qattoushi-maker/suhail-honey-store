-- Restore the set-price box wording ("بسعر مميز"), overwritten by an older admin save.
UPDATE settings SET value = json_set(value,
  '$.giftVip.text.vip.name_ar', 'باقة النخبة',
  '$.giftVip.text.vip.name_en', 'The Elite Collection',
  '$.giftVip.text.vip.sub_ar', 'أربعة من أندر أنواع العسل اخترناها لك بعناية، بسعر مميز',
  '$.giftVip.text.vip.sub_en', 'Four of our rarest honeys, chosen for you with care, at a special price',
  '$.giftVip.text.vvip.name_ar', 'الباقة الملكية',
  '$.giftVip.text.vvip.name_en', 'The Royal Collection',
  '$.giftVip.text.vvip.sub_ar', 'صندوق فاخر بشاشة، فيه أربعة من أندر أنواع العسل اخترناها لك، بسعر مميز',
  '$.giftVip.text.vvip.sub_en', 'A luxury box with a screen and four of our rarest honeys, chosen for you, at a special price')
WHERE key = 'store';
