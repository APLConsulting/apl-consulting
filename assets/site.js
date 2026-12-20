// Contacto: abre o programa de email e, se nada abrir, propõe copiar o endereço.
(() => {
  const dialogo = document.querySelector('dialog[data-email]');

  async function copiar(botao) {
    const bloco = botao.closest('[data-contacto]');
    const endereco = bloco.querySelector('.endereco');
    const estado = bloco.querySelector('.estado');
    estado.textContent = '';
    try {
      await navigator.clipboard.writeText(endereco.textContent.trim());
      estado.textContent = botao.dataset.ok;
    } catch {
      getSelection().selectAllChildren(endereco);
      estado.textContent = botao.dataset.falha;
    }
  }

  for (const botao of document.querySelectorAll('[data-copiar]')) {
    botao.hidden = false;
    botao.addEventListener('click', () => copiar(botao));
  }

  if (!dialogo || !dialogo.showModal) return;

  for (const ligacao of document.querySelectorAll('a[data-mail]')) {
    ligacao.addEventListener('click', () => {
      // Quando um programa de email abre, a página perde o foco ou fica oculta.
      let abriu = false;
      const marcar = () => { abriu = true; };
      addEventListener('blur', marcar, { once: true });
      addEventListener('pagehide', marcar, { once: true });
      document.addEventListener('visibilitychange', marcar, { once: true });
      setTimeout(() => {
        removeEventListener('blur', marcar);
        removeEventListener('pagehide', marcar);
        document.removeEventListener('visibilitychange', marcar);
        if (!abriu && !dialogo.open) {
          dialogo.querySelector('.estado').textContent = '';
          dialogo.showModal();
        }
      }, 1200);
    });
  }
})();
