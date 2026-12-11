/**
 * Public settings for the site. Everything in this file can be read by visitors,
 * so never put a password here. Mail settings live in .env (see README.md).
 */
window.PORTFOLIO = {
  // Path to your CV, for example 'assets/cv/Noman-Hussain-CV.pdf'.
  // While this is empty the CV buttons read "Request CV" and open the contact steps.
  cvFile: '',

  // The server function that emails contact requests (api/contact.js).
  contactEndpoint: '/api/contact',

  // Shown if a request cannot be delivered.
  contactEmail: 'naha1691anlm@gmail.com'
};
