-- VIP set-price box: tuf, samar, arugula and aloe honey.
UPDATE settings SET value = json_set(value, '$.giftVip.contents.vip', json('["tuf-honey","samar-honey","arugula-honey","aloe-honey"]')) WHERE key = 'store';
