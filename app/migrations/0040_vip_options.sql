-- VIP options: fixed contents for the set-price boxes, and the two choose-your-honey boxes.
UPDATE settings SET value = json_set(value,
  '$.giftVip.vip_custom', 300,
  '$.giftVip.vvip_custom', 600,
  '$.giftVip.contents', json('{"vip":["arugula-honey","luban-honey","sidr-honey","samar-honey"],"vvip":["p-my071hw8","anzar-turkish-honey","majra-honey","wildflower-honey"]}')
) WHERE key = 'store' AND json_extract(value, '$.giftVip.contents') IS NULL;
