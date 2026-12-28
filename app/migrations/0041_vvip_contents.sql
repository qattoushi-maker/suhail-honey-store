-- VVIP set-price box: Omani sidr, royal Osaimi sidr, gum arabic and frankincense honey.
UPDATE settings SET value = json_set(value, '$.giftVip.contents.vvip', json('["sidr-honey","p-my071hw8","gum-arabic-honey","luban-honey"]')) WHERE key = 'store';
