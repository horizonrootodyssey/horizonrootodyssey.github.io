// The form has no backend yet. While the action is still FORM_ENDPOINT,
// stop the submit and say so. With a real endpoint the browser submits.
(function () {
  var form = document.querySelector('.waitlist-form');
  var status = document.querySelector('.form-status');
  if (!form || !status) return;

  form.addEventListener('submit', function (event) {
    if (form.getAttribute('action') === 'FORM_ENDPOINT') {
      event.preventDefault();
      status.textContent = 'The waitlist is not open yet. No email was sent.';
    }
  });
})();
