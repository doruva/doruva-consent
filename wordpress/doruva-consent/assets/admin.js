(function () {
  var body = document.getElementById('dc-cookie-rows');
  var add = document.getElementById('dc-add-cookie');
  if (!body || !add) return;
  add.addEventListener('click', function () {
    var rows = body.querySelectorAll('tr');
    var last = rows[rows.length - 1];
    var copy = last.cloneNode(true);
    // Next free index: rows can be removed, so the count may already be in use.
    var i = 0;
    body.querySelectorAll('[name*="[custom_cookies]["]').forEach(function (f) {
      var m = /\[custom_cookies\]\[(\d+)\]/.exec(f.name);
      if (m) i = Math.max(i, parseInt(m[1], 10) + 1);
    });
    copy.querySelectorAll('input, select').forEach(function (f) {
      f.name = f.name.replace(/\[custom_cookies\]\[\d+\]/, '[custom_cookies][' + i + ']');
      if (f.tagName === 'INPUT') f.value = '';
    });
    body.appendChild(copy);
    copy.querySelector('input').focus();
  });
  body.addEventListener('click', function (e) {
    if (!e.target.classList.contains('dc-remove')) return;
    var tr = e.target.closest('tr');
    if (body.querySelectorAll('tr').length > 1) tr.remove();
    else tr.querySelectorAll('input').forEach(function (f) { f.value = ''; });
  });
})();
