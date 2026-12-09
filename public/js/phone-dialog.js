(() => {
  const trigger = document.querySelector('.fix_bn .fix_cont--desktop');
  const phone = document.querySelector('.fix_bn a[href^="tel:"]');
  if (!trigger || !phone) return;

  const mobile = window.matchMedia('(max-width: 980px)');
  const dialog = document.createElement('dialog');
  dialog.className = 'phone-dialog';
  dialog.setAttribute('aria-labelledby', 'phone-title');
  dialog.setAttribute('aria-describedby', 'phone-number');
  dialog.innerHTML = `
    <form method="dialog">
      <h2 id="phone-title">お電話でのお問い合わせ</h2>
      <p id="phone-number"></p>
      <button type="submit">閉じる</button>
    </form>`;
  dialog.querySelector('#phone-number').textContent = phone.getAttribute('href').slice(4);
  document.body.append(dialog);

  trigger.addEventListener('click', () => {
    if (!mobile.matches) dialog.showModal();
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  mobile.addEventListener('change', () => {
    if (mobile.matches && dialog.open) dialog.close();
  });
})();
