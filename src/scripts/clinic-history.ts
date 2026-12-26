export function loadClinicHistory(root: HTMLElement, onLoad?: () => void) {
  root.querySelectorAll<HTMLDetailsElement>('details').forEach(details => {
    const history = details.querySelector<HTMLElement>('[data-clinic-history]');
    const message = details.querySelector<HTMLElement>('[data-history-message]');
    if (!history || !message) return;
    let loading = false;
    details.addEventListener('toggle', async () => {
      if (!details.open || loading || !history.isConnected) return;
      loading = true;
      message.textContent = '履歴を読み込んでいます…';
      try {
        if (history instanceof HTMLTemplateElement) {
          history.replaceWith(history.content.cloneNode(true));
        } else {
          const response = await fetch(history.dataset.clinicHistory!);
          if (!response.ok) throw new Error('History request failed');
          const html = await response.json();
          if (typeof html !== 'string' || !html) throw new Error('Invalid history');
          history.insertAdjacentHTML('beforebegin', html);
          history.remove();
        }
        message.textContent = '';
        onLoad?.();
      } catch {
        message.textContent = '履歴を読み込めませんでした。閉じてからもう一度開いてください。';
      } finally {
        loading = false;
      }
    });
  });
}
