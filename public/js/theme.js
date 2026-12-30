// Runs before the page is drawn, so there is no flash of the wrong colours
(function () {
  try {
    if (localStorage.getItem('theme') === 'evening') {
      document.documentElement.setAttribute('data-theme', 'evening');
    }
  } catch (e) {}
})();