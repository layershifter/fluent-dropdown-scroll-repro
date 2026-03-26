// Paste this into DevTools console while the Meeting Options dialog is open.
// Then scroll down and click the CopilotMode dropdown.
// Check console output for what caused the scroll reset.

(function diagnoseScrollJump() {
  console.clear();
  console.log('%c[Scroll Diagnose] Starting...', 'color: blue; font-weight: bold');

  // Find all scrollable elements in the page
  const allElements = document.querySelectorAll('*');
  const scrollables = [];
  allElements.forEach(el => {
    if (el.scrollHeight > el.offsetHeight + 1) {
      const style = getComputedStyle(el);
      if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
        scrollables.push(el);
      }
    }
  });

  console.log(`%c[Scroll Diagnose] Found ${scrollables.length} scrollable elements:`, 'color: blue');
  scrollables.forEach((el, i) => {
    console.log(`  [${i}]`, el.tagName, el.className.slice(0, 80), `scrollTop=${el.scrollTop}, scrollHeight=${el.scrollHeight}, offsetHeight=${el.offsetHeight}`);
  });

  // Patch scrollTo/scrollTop on all scrollable elements
  scrollables.forEach((el, i) => {
    const label = `scrollable[${i}] ${el.tagName}.${(el.className || '').split(' ')[0]}`;

    // Intercept scrollTo
    const origScrollTo = el.scrollTo.bind(el);
    el.scrollTo = function (...args) {
      console.warn(`%c[Scroll Diagnose] ${label}.scrollTo() called`, 'color: red; font-weight: bold', args);
      console.trace();
      return origScrollTo(...args);
    };

    // Intercept scrollTop setter
    let currentScrollTop = el.scrollTop;
    const descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollTop') ||
                       Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
    if (descriptor) {
      Object.defineProperty(el, 'scrollTop', {
        get() { return descriptor.get.call(this); },
        set(val) {
          if (Math.abs(val - currentScrollTop) > 5) {
            console.warn(`%c[Scroll Diagnose] ${label}.scrollTop set: ${currentScrollTop} -> ${val}`, 'color: red; font-weight: bold');
            console.trace();
          }
          currentScrollTop = val;
          return descriptor.set.call(this, val);
        },
        configurable: true,
      });
    }

    // Listen for scroll events
    el.addEventListener('scroll', function () {
      const newTop = descriptor ? descriptor.get.call(el) : el.scrollTop;
      if (Math.abs(newTop - currentScrollTop) > 50) {
        console.warn(`%c[Scroll Diagnose] ${label} scroll event: ${currentScrollTop} -> ${newTop} (delta: ${newTop - currentScrollTop})`, 'color: orange; font-weight: bold');
        if (newTop < currentScrollTop) {
          console.warn('%c  ^^^ SCROLL JUMPED UPWARD ^^^', 'color: red; font-size: 14px; font-weight: bold');
        }
      }
      currentScrollTop = newTop;
    }, { passive: true });
  });

  // Patch scrollIntoView globally
  const origScrollIntoView = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (...args) {
    console.warn('%c[Scroll Diagnose] scrollIntoView() called on:', 'color: magenta; font-weight: bold',
      this.tagName, this.id || '', this.textContent?.slice(0, 50));
    console.trace();
    return origScrollIntoView.apply(this, args);
  };

  // Watch for DOM mutations that might indicate React remounting the scroll container
  const dialogContent = scrollables[0]; // assume first scrollable is the dialog content
  if (dialogContent) {
    const observer = new MutationObserver((mutations) => {
      const childListChanges = mutations.filter(m => m.type === 'childList' && (m.addedNodes.length > 3 || m.removedNodes.length > 3));
      if (childListChanges.length > 0) {
        const totalAdded = childListChanges.reduce((sum, m) => sum + m.addedNodes.length, 0);
        const totalRemoved = childListChanges.reduce((sum, m) => sum + m.removedNodes.length, 0);
        console.warn(`%c[Scroll Diagnose] Large DOM mutation detected: +${totalAdded} -${totalRemoved} nodes`, 'color: purple; font-weight: bold');
        if (totalRemoved > 5) {
          console.warn('%c  ^^^ Possible React remount — scroll position may reset ^^^', 'color: red; font-weight: bold');
        }
      }
    });
    observer.observe(dialogContent, { childList: true, subtree: true });
    console.log('%c[Scroll Diagnose] MutationObserver attached to:', 'color: blue', dialogContent.tagName, dialogContent.className.slice(0, 60));
  }

  console.log('%c[Scroll Diagnose] Ready. Scroll down and click a dropdown.', 'color: green; font-weight: bold');
  console.log('%c[Scroll Diagnose] Look for RED messages after clicking.', 'color: green');
})();
