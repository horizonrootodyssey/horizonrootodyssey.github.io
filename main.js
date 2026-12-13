// The waitlist posts to FormSubmit, which relays the address to the HRO inbox.
// Every form with class "waitlist-form" uses this one handler, so a page can
// carry more than one form. Without JS the plain POST still works; FormSubmit
// owns the thank-you page.
(function () {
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
