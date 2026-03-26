// Paste this BEFORE clicking the CopilotMode dropdown.
// It patches scrollIntoView to capture the full offsetParent chain at the moment of the bug.

(function captureOffsetChain() {
  const origScrollIntoView = Element.prototype.scrollIntoView;
  const origScrollTo = Element.prototype.scrollTo;

  // Patch scrollTo on all elements to intercept the buggy call
  const origHTMLScrollTo = HTMLElement.prototype.scrollTo;
  HTMLElement.prototype.scrollTo = function(...args) {
    const y = Array.isArray(args[0]) ? args[0][1] : (args[0]?.top ?? args[1]);
    if (typeof y === 'number' && y < 0) {
      console.log('%c=== FLUENT UI scrollIntoView BUG CAPTURED ===', 'color: red; font-size: 16px; font-weight: bold');
      console.log('scrollTo called with negative Y:', y);
      console.log('scrollParent:', this.tagName, this.className.split(' ').slice(0, 3).join(' '));
      console.log('scrollParent.scrollTop:', origHTMLScrollTo === this.scrollTo ? this.scrollTop : 'patched');
      console.log('');

      // Walk up from the target to find the option that triggered this
      // The target is stored by our patched focusActiveDescendant
      const activeOption = this.querySelector('[data-activedescendant]')
        || document.querySelector('[data-activedescendant]');

      // Find the listbox
      const listboxes = document.querySelectorAll('[role="listbox"]');
      listboxes.forEach(listbox => {
        if (listbox.querySelector('[role="option"]')) {
          const firstOption = listbox.querySelector('[role="option"]');

          console.log('%c--- Offset Parent Chain (from option to scrollParent) ---', 'color: blue; font-weight: bold');

          let el = firstOption;
          let depth = 0;
          const chain = [];

          while (el && depth < 15) {
            const style = getComputedStyle(el);
            const info = {
              depth,
              tag: el.tagName,
              id: el.id || '(none)',
              class: el.className?.split?.(' ')?.slice(0, 3)?.join(' ') || '',
              position: style.position,
              offsetTop: el.offsetTop,
              offsetHeight: el.offsetHeight,
              scrollHeight: el.scrollHeight,
              offsetParent: el.offsetParent ? `${el.offsetParent.tagName}.${(el.offsetParent.className || '').split(' ')[0]}` : 'null',
              containsScrollParent: el.contains?.(this) || false,
            };
            chain.push(info);

            console.log(
              `[${depth}] %c${info.tag}${info.id ? '#' + info.id : ''} %c(position: ${info.position})`,
              'color: green; font-weight: bold',
              'color: gray',
            );
            console.log(
              `    offsetTop: ${info.offsetTop}, offsetHeight: ${info.offsetHeight}, scrollHeight: ${info.scrollHeight}`
            );
            console.log(
              `    offsetParent: ${info.offsetParent}, containsScrollParent: ${info.containsScrollParent}`
            );

            if (el === this) {
              console.log('    ^^^ THIS IS THE SCROLL PARENT');
              break;
            }

            // Follow offsetParent chain (same as getTotalOffsetTop)
            el = el.offsetParent;
            depth++;
          }

          console.log('');
          console.log('%c--- getTotalOffsetTop reconstruction ---', 'color: blue; font-weight: bold');

          let total = 0;
          let reconstructEl = firstOption;
          let step = 0;
          while (reconstructEl && step < 15) {
            if (reconstructEl === this) {
              console.log(`  Step ${step}: element === scrollParent → return 0 (stop)`);
              break;
            }
            if (reconstructEl.contains(this)) {
              const subtracted = this.offsetTop * -1;
              total += subtracted;
              console.log(`  Step ${step}: element.contains(scrollParent) → return scrollParent.offsetTop * -1 = ${subtracted}`);
              console.log(`  %cRunning total: ${total}`, 'font-weight: bold');
              break;
            }
            const contribution = reconstructEl.offsetTop;
            total += contribution;
            console.log(`  Step ${step}: ${reconstructEl.tagName}${reconstructEl.id ? '#' + reconstructEl.id : ''}.offsetTop = ${contribution} (position: ${getComputedStyle(reconstructEl).position})`);
            console.log(`  Running total: ${total}`);

            reconstructEl = reconstructEl.offsetParent;
            step++;
          }

          console.log('');
          console.log(`%cFinal offsetTop: ${total}`, 'color: red; font-weight: bold; font-size: 14px');
          console.log(`scrollTo(0, ${total} - scrollMarginTop - buffer) = scrollTo(0, ${total - 2})`);
          console.log('');
          console.log('%cBug: The listbox has position:absolute (placed above trigger by Fluent UI positioning).', 'color: red');
          console.log('%cgetTotalOffsetTop walks the offsetParent chain but does not account for', 'color: red');
          console.log('%cabsolutely-positioned elements whose offsetTop reflects screen position,', 'color: red');
          console.log('%cnot document flow position relative to the scroll container.', 'color: red');
        }
      });
    }
    return origHTMLScrollTo.apply(this, args);
  };

  console.log('%c[Offset Chain Capture] Ready. Click the CopilotMode dropdown now.', 'color: green; font-weight: bold');
})();
