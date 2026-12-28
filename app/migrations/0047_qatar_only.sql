UPDATE settings SET value = json_set(value, '$.gcc.enabled', json('false')) WHERE key = 'store';
