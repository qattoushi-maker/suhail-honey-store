-- Remove test entries made while building the site.
DELETE FROM messages WHERE name LIKE '%TEST%' OR body LIKE '%اختبار TEST%';
DELETE FROM subscribers WHERE email = 'test-popup-check@suhailhoneys.com';
DELETE FROM cart_drafts WHERE name = 'اختبار سلة' OR phone_digits LIKE '%55000000';
