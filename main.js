// The waitlist posts to FormSubmit, which relays the address to the HRO inbox.
// This keeps the visitor on the page and reports what happened in the form itself.
(function () {
  var form = document.querySelector('.waitlist-form');
  var status = document.querySelector('.form-status');
  if (!form || !status) return;

  form.addEventListener('submit', function (event) {
    var action = form.getAttribute('action') || '';
    // Without JS the plain POST still works; FormSubmit owns the thank-you page.
    if (action.indexOf('formsubmit.co') === -1) return;

    event.preventDefault();

    var email = form.querySelector('input[name="email"]');
    if (!email || !email.value) return;

    status.textContent = 'Sending…';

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
      });
  });
})();
