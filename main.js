// The waitlist posts to FormSubmit, which relays the address to the HRO inbox.
// Every form with class "waitlist-form" uses this one handler, so a page can
// carry more than one form. Without JS the plain POST still works; FormSubmit
// owns the thank-you page.
(function () {
  // Copy buttons on the install page. The button starts hidden and is shown
  // here, so it never appears where copying cannot work.
  var copyButtons = document.querySelectorAll('[data-copy]');
  Array.prototype.forEach.call(copyButtons, function (button) {
    var target = document.getElementById(button.getAttribute('data-copy'));
    if (!target) return;
    var foot = button.parentNode;
    var copyStatus = foot ? foot.querySelector('.copy-status') : null;
    var label = button.textContent;
    button.hidden = false;

    button.addEventListener('click', function () {
      var text = target.textContent;
      function report(ok) {
        if (copyStatus) copyStatus.textContent = ok ? 'Copied.' : 'Copy failed. Select the text and copy it by hand.';
        button.textContent = ok ? 'Copied' : label;
        if (ok) window.setTimeout(function () { button.textContent = label; }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { report(true); }, function () { report(false); });
      } else {
        report(false);
      }
    });
  });

  var forms = document.querySelectorAll('.waitlist-form');
  if (!forms.length) return;

  Array.prototype.forEach.call(forms, function (form) {
    var status = form.querySelector('.form-status');
    if (!status) return;

    form.addEventListener('submit', function (event) {
      var action = form.getAttribute('action') || '';
      if (action.indexOf('formsubmit.co') === -1) return;

      var email = form.querySelector('input[name="email"]');
      if (!email || !email.value) return;

      var button = form.querySelector('button[type="submit"]');
      event.preventDefault();
      status.textContent = 'Sending…';
      if (button) button.disabled = true;

      var endpoint = action.replace('formsubmit.co/', 'formsubmit.co/ajax/');

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: email.value,
          _subject: 'Oasis waitlist signup',
          _captcha: 'false',
          _template: 'table'
        })
      })
        .then(function (response) {
          return response.json().catch(function () {
            return {};
          });
        })
        .then(function (data) {
          var ok = data && (data.success === 'true' || data.success === true);
          if (ok) {
            status.textContent = 'You are on the list. One email when there is something to try.';
            form.reset();
          } else {
            status.textContent = 'That did not go through. Please try again in a moment.';
          }
        })
        .catch(function () {
          status.textContent = 'That did not go through. Check your connection and try again.';
        })
        .then(function () {
          if (button) button.disabled = false;
        });
    });
  });
})();
