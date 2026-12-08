export function initReading(): void {
  const controller = new AbortController();
  const { signal } = controller;
  const article = document.querySelector<HTMLElement>('.note-article');
  const progress = document.querySelector<HTMLElement>('.reading-progress i');
  let frame = 0;

  const updateProgress = () => {
    frame = 0;
    if (!article || !progress) return;
    const start = article.offsetTop;
    const distance = Math.max(1, article.offsetHeight - window.innerHeight + start);
    const ratio = Math.min(1, Math.max(0, (window.scrollY - start) / distance));
    progress.style.transform = `scaleX(${ratio})`;
  };
  const scheduleProgress = () => {
    if (!frame) frame = window.requestAnimationFrame(updateProgress);
  };
  window.addEventListener('scroll', scheduleProgress, { passive: true, signal });
  window.addEventListener('resize', scheduleProgress, { signal });
  updateProgress();

  document.querySelectorAll<HTMLElement>('.markdown-body pre').forEach(pre => {
    const code = pre.querySelector('code');
    if (!code) return;
    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';
    const top = document.createElement('div');
    top.className = 'code-top';
    const language = document.createElement('span');
    language.textContent = [...code.classList].find(name => name.startsWith('language-'))?.replace('language-', '') ?? 'code';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = '复制代码';
    button.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard) throw new Error('clipboard unavailable');
        await navigator.clipboard.writeText(code.textContent ?? '');
        button.textContent = '已复制 ✓';
      } catch {
        button.textContent = '复制失败';
      }
      window.setTimeout(() => { button.textContent = '复制代码'; }, 1800);
    }, { signal });
    top.append(language, button);
    pre.replaceWith(wrapper);
    wrapper.append(top, pre);
  });

  const tocLinks = [...document.querySelectorAll<HTMLAnchorElement>('.note-toc a[href^="#"]')];
  let observer: IntersectionObserver | undefined;
  if (tocLinks.length > 0 && 'IntersectionObserver' in window) {
    const byId = new Map(tocLinks.map(link => [decodeURIComponent(link.hash.slice(1)), link]));
    observer = new IntersectionObserver(entries => {
      const visible = entries.find(entry => entry.isIntersecting);
      if (!visible) return;
      tocLinks.forEach(link => link.classList.remove('active'));
      byId.get(visible.target.id)?.classList.add('active');
    }, { rootMargin: '-15% 0px -70% 0px', threshold: 0 });
    byId.forEach((_, id) => {
      const heading = document.getElementById(id);
      if (heading) observer!.observe(heading);
    });
  }

  const immersive = document.querySelector<HTMLButtonElement>('[data-immersive-toggle]');
  immersive?.addEventListener('click', () => {
    const active = document.body.classList.toggle('is-immersive');
    immersive.setAttribute('aria-pressed', String(active));
    immersive.textContent = active ? '退出专注' : '专注阅读';
  }, { signal });

  window.addEventListener('pagehide', () => {
    controller.abort();
    observer?.disconnect();
    if (frame) window.cancelAnimationFrame(frame);
  }, { once: true });
}
