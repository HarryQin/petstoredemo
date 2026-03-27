// Polyfill Web Animations API for jsdom, which is required by Angular Material
// when BrowserAnimationsModule is used in tests.
// jsdom has HTMLElement.prototype.animate but it throws; we stub it unconditionally.
if (typeof HTMLElement !== 'undefined') {
  HTMLElement.prototype.animate = function () {
    return {
      onfinish: null,
      oncancel: null,
      finished: Promise.resolve(),
      cancel: function () {},
      finish: function () {},
      play: function () {},
      pause: function () {},
      reverse: function () {},
      addEventListener: function () {},
      removeEventListener: function () {},
    };
  };
}
