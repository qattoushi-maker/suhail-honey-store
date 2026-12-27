UPDATE settings SET value = json_set(value, '$.giftVip', json('{"vip":9999,"vvip":9999}')) WHERE key = 'store';
