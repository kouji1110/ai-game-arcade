/**
 * Hands over a calendar file and says so on the button for a few seconds: on a computer the file only
 * drops into a folder, and without a word nobody can tell that the button did anything.
 */
export function saveCalendar(ics: string, name: string, button: HTMLElement): void {
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  const usual = button.dataset.usual ?? button.textContent ?? '';
  button.dataset.usual = usual;
  button.setAttribute('aria-live', 'polite');
  button.textContent = 'ファイルを保存。開くと入ります';
  window.setTimeout(() => {
    button.textContent = usual;
    delete button.dataset.usual;
  }, 5000);
}
