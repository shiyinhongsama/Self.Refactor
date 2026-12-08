import { enhanceMermaidDiagrams } from './diagram-viewer';

export async function renderMermaids(theme: 'light' | 'dark'): Promise<void> {
  const nodes = [...document.querySelectorAll<HTMLElement>('.mermaid')];
  if (nodes.length === 0) return;

  const mermaid = (await import('mermaid')).default;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    theme: theme === 'dark' ? 'dark' : 'default',
    fontFamily: 'Noto Sans SC, PingFang SC, Microsoft YaHei, sans-serif'
  });

  for (const node of nodes) {
    if (!node.dataset.mermaidSource) {
      node.dataset.mermaidSource = node.textContent ?? '';
    }
    node.removeAttribute('data-processed');
    node.textContent = node.dataset.mermaidSource;
  }
  await mermaid.run({ nodes });
  enhanceMermaidDiagrams(document);
}
