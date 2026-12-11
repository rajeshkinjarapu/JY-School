/* =========================================================================
 * WHITE-LABEL BRANDING — single source of truth for the public website.
 * Edit ONLY the five values below to rebrand this site for another school.
 * (Values can also be pre-set by including a snippet before this file,
 *  e.g. <script>window.SCHOOL_NAME = 'New Name';</script>)
 * ========================================================================= */
window.SCHOOL_NAME        = window.SCHOOL_NAME        || 'SRI VENKATESWARA JY SCHOOL'; // full, ALL-CAPS
window.SCHOOL_SHORT_NAME  = window.SCHOOL_SHORT_NAME  || 'JY SCHOOL';                  // short, ALL-CAPS
window.SCHOOL_NAME_TITLE  = window.SCHOOL_NAME_TITLE  || 'Sri Venkateswara JY School'; // full, Title Case
window.SCHOOL_SUPER_TITLE = window.SCHOOL_SUPER_TITLE || 'SRI VENKATESWARA';           // society / trust line
window.SCHOOL_CITY        = window.SCHOOL_CITY        || 'NARASANNAPETA';

/* Fill static brand placeholders (header / footer / mobile menu) and the
   document title. The live CMS may overwrite the header/footer values later. */
document.addEventListener('DOMContentLoaded', function () {
  function fill(id, val) {
    var el = document.getElementById(id);
    if (el && !el.textContent.trim()) el.textContent = val;
  }
  fill('header-brand-super', window.SCHOOL_SUPER_TITLE);
  fill('header-brand-main', window.SCHOOL_SHORT_NAME);
  fill('header-brand-sub', window.SCHOOL_CITY);
  fill('mobile-brand-super', window.SCHOOL_SUPER_TITLE);
  fill('mobile-brand-main', window.SCHOOL_SHORT_NAME);
  fill('footer-brand-super', window.SCHOOL_SUPER_TITLE);
  fill('footer-brand-main', window.SCHOOL_SHORT_NAME);
  fill('footer-brand-sub', window.SCHOOL_CITY);

  var fc = document.getElementById('footer-copyright');
  if (fc) fc.innerHTML = '&copy; ' + new Date().getFullYear() + ' ' + window.SCHOOL_NAME + '. All Rights Reserved.';

  if (!window.__cmsTitleSet) {
    document.title = window.SCHOOL_NAME_TITLE + ' \u2014 Official Academic, Admissions & ERP Portal';
  }
});
