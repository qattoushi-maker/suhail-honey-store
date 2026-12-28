UPDATE settings SET value = json_set(value,
  '$.giftVip.text.vip_custom.name_ar', 'صندوق VIP على ذوقك',
  '$.giftVip.text.vip_custom.name_en', 'VIP box, your way',
  '$.giftVip.text.vvip_custom.name_ar', 'صندوق VVIP على ذوقك',
  '$.giftVip.text.vvip_custom.name_en', 'VVIP box, your way')
WHERE key = 'store';
