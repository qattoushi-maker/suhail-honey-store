-- Old "of your choice" wording no longer fits the set-price boxes (the shop chooses the honey).
UPDATE settings SET value = json_set(value,
  '$.giftVip.text.vip.sub_ar', 'أربعة أنواع مختارة من أندر أنواع العسل بسعر ثابت',
  '$.giftVip.text.vip.sub_en', 'Four hand-picked rare honeys at a set price')
WHERE key = 'store' AND json_extract(value, '$.giftVip.text.vip.sub_ar') = '4 أنواع مختلفة من اختيارك بسعر ثابت';
UPDATE settings SET value = json_set(value,
  '$.giftVip.text.vvip.sub_ar', 'صندوق فاخر بشاشة، فيه أربعة أنواع مختارة بسعر ثابت',
  '$.giftVip.text.vvip.sub_en', 'A luxury box with a screen, four hand-picked honeys at a set price')
WHERE key = 'store' AND json_extract(value, '$.giftVip.text.vvip.sub_ar') = '4 أنواع مختلفة من اختيارك في صندوق فاخر بسعر ثابت';
