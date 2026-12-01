// Mobile drawer for the admin sidebar: on narrow screens the sidebar slides in
// from the left via a ☰ button instead of permanently eating screen width.
(function () {
  var sidebar = document.querySelector('.sidebar');
  if (!sidebar) return;

  var btn = document.createElement('button');
  btn.className = 'mnav-toggle';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Open menu');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>';

  var backdrop = document.createElement('div');
  backdrop.className = 'mnav-backdrop';

  document.body.appendChild(btn);
  document.body.appendChild(backdrop);

  function setOpen(open) {
    document.body.classList.toggle('mnav-open', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  btn.addEventListener('click', function () {
    setOpen(!document.body.classList.contains('mnav-open'));
  });
  backdrop.addEventListener('click', function () { setOpen(false); });

  // Picking a page closes the drawer.
  sidebar.addEventListener('click', function (e) {
    if (e.target.closest('.nav-item')) setOpen(false);
  });
  // Bell shortcuts also switch pages.
  document.addEventListener('click', function (e) {
    if (e.target.closest('.notif-row')) setOpen(false);
  });
})();
