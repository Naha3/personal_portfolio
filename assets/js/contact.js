/**
 * Contact form: sends the message as an email through FormSubmit (https://formsubmit.co).
 * The receiving address is the one in the form's action attribute.
 */
(function () {
  'use strict';

  var form = document.getElementById('contact-form');
  if (!form) return;

  var loading = form.querySelector('.loading');
  var error = form.querySelector('.error-message');
  var sent = form.querySelector('.sent-message');
  var button = form.querySelector('button[type="submit"]');
  var address = form.getAttribute('action').split('/').pop();

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    loading.classList.add('d-block');
    error.classList.remove('d-block');
    sent.classList.remove('d-block');
    button.disabled = true;

    fetch('https://formsubmit.co/ajax/' + address, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: new FormData(form)
    })
      .then(function (response) { return response.json(); })
      .then(function (result) {
        // FormSubmit reports success as the string "true"
        if (String(result.success) !== 'true') throw new Error(result.message);
        sent.classList.add('d-block');
        form.reset();
      })
      .catch(function () {
        error.textContent = 'Your message could not be sent. Please email ' + address + ' directly.';
        error.classList.add('d-block');
      })
      .then(function () {
        loading.classList.remove('d-block');
        button.disabled = false;
      });
  });
})();
