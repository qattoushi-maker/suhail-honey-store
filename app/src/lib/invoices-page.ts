/** Shows the invoicing app inside the site, so the address stays /invoices. */
export const INVOICES_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>نظام فواتير سهيل للعسل</title>
<style>
html,body{margin:0;height:100%;background:#0B1B36;font:16px/1.7 system-ui,sans-serif}
iframe{position:fixed;inset:0;width:100%;height:100%;border:0}
#help{position:fixed;inset:auto 0 0 0;background:#fff;color:#22161a;padding:16px 20px;text-align:center;box-shadow:0 -4px 20px #0004}
#help[hidden]{display:none}#help p{margin:0 0 10px}
#help a,#help button{display:inline-block;margin:4px;padding:9px 18px;border-radius:9px;border:1px solid #0B1B36;font:600 15px/1.5 system-ui,sans-serif;text-decoration:none;cursor:pointer}
#help a{background:#0B1B36;color:#fff}#help button{background:#fff;color:#0B1B36}
</style>
</head>
<body>
<iframe id="app" src="https://script.google.com/a/macros/suhailhoneys.com/s/AKfycbxqHjneaUJgsYmHtp34sTHyodxSy1g8Its_5JlM7xEC8kJljk-Ylrb5ODLSCnFMjHHOag/exec" title="نظام فواتير سهيل للعسل" allow="clipboard-write"></iframe>
<div id="help" hidden>
<p>لم يفتح النظام داخل الموقع. سجّل الدخول بحساب <bdi>info@suhailhoneys.com</bdi> ثم أعد المحاولة.<br><span dir="ltr" lang="en">The app didn't open here. Sign in with info@suhailhoneys.com, then try again.</span></p>
<a href="https://script.google.com/a/macros/suhailhoneys.com/s/AKfycbxqHjneaUJgsYmHtp34sTHyodxSy1g8Its_5JlM7xEC8kJljk-Ylrb5ODLSCnFMjHHOag/exec" target="_blank" rel="noopener">فتح مباشرة · Open directly</a>
<button type="button" onclick="location.reload()">إعادة المحاولة · Try again</button>
</div>
<script>
var ready=false,help=document.getElementById('help');
addEventListener('message',function(e){if(e.data==='invoices-ready'&&/\\.googleusercontent\\.com$/.test(new URL(e.origin).hostname)){ready=true;help.hidden=true}});
setTimeout(function(){if(!ready)help.hidden=false},12000);
</script>
</body>
</html>
`
