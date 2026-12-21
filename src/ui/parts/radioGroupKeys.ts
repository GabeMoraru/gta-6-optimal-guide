/* The keyboard pattern of a radio group made of buttons (role="radio" with aria-checked): only the checked radio is in
   the tab order (a roving tabindex), and the Arrow keys, Home and End move to another radio and choose it. Choosing is
   a click, so each group's own onclick stays the one place that picks. Attach it to the role="radiogroup" element:
   {@attach radioGroupKeys}. */

/** the index each key moves to from `current`, among `count` radios (Arrows wrap around) */
function radioIndexForKey(key: string, current: number, count: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (current + 1) % count;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (current - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

export function radioGroupKeys(group: HTMLElement) {
  const radiosInGroup = () => [...group.querySelectorAll<HTMLElement>('[role="radio"]')];

  function keepOnlyCheckedRadioInTabOrder() {
    const radios = radiosInGroup();
    const tabStop = radios.find((radio) => radio.getAttribute('aria-checked') === 'true') ?? radios[0];
    for (const radio of radios) radio.tabIndex = radio === tabStop ? 0 : -1;
  }
  keepOnlyCheckedRadioInTabOrder();
  const checkedRadioWatcher = new MutationObserver(keepOnlyCheckedRadioInTabOrder);
  checkedRadioWatcher.observe(group, {subtree: true, childList: true, attributeFilter: ['aria-checked']});

  function moveAndChoose(event: KeyboardEvent) {
    const radios = radiosInGroup();
    const current = radios.indexOf(event.target as HTMLElement);
    if (current < 0) return;
    const next = radioIndexForKey(event.key, current, radios.length);
    if (next === null) return;
    event.preventDefault();
    radios[next].focus();
    radios[next].click();
  }
  group.addEventListener('keydown', moveAndChoose);

  return () => {
    checkedRadioWatcher.disconnect();
    group.removeEventListener('keydown', moveAndChoose);
  };
}
