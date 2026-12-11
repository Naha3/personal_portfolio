/**
 * Settings for the site. It is a static site with no build step, so there are
 * no environment variables: change the values here. Everything in this file is
 * public, so never put a password or secret key in it.
 */
window.PORTFOLIO = {
  // Path to your CV, for example 'assets/cv/Noman-Hussain-CV.pdf'.
  // While this is empty the CV buttons read "Request CV" and open the contact steps.
  cvFile: '',

  // Where contact requests are sent. FormSubmit (https://formsubmit.co) emails them to you.
  // The first request triggers an activation email; click its link once.
  // After that you can replace the address with the random alias FormSubmit gives you.
  contactEndpoint: 'https://formsubmit.co/ajax/naha1691anlm@gmail.com',

  // Shown if a request cannot be delivered.
  contactEmail: 'naha1691anlm@gmail.com'
};
