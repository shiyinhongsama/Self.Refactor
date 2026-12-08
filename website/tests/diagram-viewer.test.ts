import { expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { enhanceMermaidDiagrams } from '../src/scripts/diagram-viewer';

function createDocument(): Document {
  return new JSDOM(`<body><div class="mermaid"><svg id="diagram" viewBox="0 0 1200 300"><defs><marker id="arrow"><path d="M0 0L10 5L0 10Z"></path></marker></defs><path marker-end="url(#arrow)"></path><text>原始图</text></svg></div></body>`).window.document;
}

function openFirstDiagram(document: Document): HTMLDialogElement {
  document.querySelector<HTMLButtonElement>('[data-mermaid-expand]')!.click();
  return document.querySelector<HTMLDialogElement>('[data-mermaid-viewer]')!;
}

it('opens a full-screen viewer at the diagram natural width without duplicate SVG ids', () => {
  const document = createDocument();

  expect(enhanceMermaidDiagrams(document)).toBe(1);
  const dialog = openFirstDiagram(document);

  expect(dialog.hasAttribute('open')).toBe(true);
  expect(dialog.querySelector('svg')?.style.width).toBe('1200px');
  expect(document.querySelector('.mermaid > svg')?.id).toBe('diagram');
  const clonedMarker = dialog.querySelector('marker')!;
  expect(clonedMarker.id).not.toBe('arrow');
  expect(dialog.querySelector('path[marker-end]')?.getAttribute('marker-end')).toBe(`url(#${clonedMarker.id})`);
  expect(document.querySelectorAll('#arrow')).toHaveLength(1);

  dialog.querySelector<HTMLButtonElement>('[data-mermaid-close]')!.click();
  expect(dialog.hasAttribute('open')).toBe(false);
  expect(dialog.querySelector('svg')).toBeNull();
});

it('zooms in, out and resets the enlarged diagram', () => {
  const document = createDocument();
  enhanceMermaidDiagrams(document);
  const dialog = openFirstDiagram(document);
  const zoomIn = dialog.querySelector<HTMLButtonElement>('[data-mermaid-zoom-in]')!;
  const zoomOut = dialog.querySelector<HTMLButtonElement>('[data-mermaid-zoom-out]')!;
  const reset = dialog.querySelector<HTMLButtonElement>('[data-mermaid-zoom-reset]')!;

  zoomIn.click();
  expect(reset.textContent).toBe('125%');
  expect(dialog.querySelector('svg')?.style.width).toBe('1500px');
  zoomOut.click();
  expect(dialog.querySelector('svg')?.style.width).toBe('1200px');
  zoomIn.click();
  reset.click();
  expect(reset.textContent).toBe('100%');
  expect(dialog.querySelector('svg')?.style.width).toBe('1200px');
});

it('refreshes an open viewer after a theme render without duplicating controls', () => {
  const document = createDocument();
  enhanceMermaidDiagrams(document);
  const dialog = openFirstDiagram(document);
  const source = document.querySelector('.mermaid')!;
  source.innerHTML = '<svg viewBox="0 0 800 200"><text>深色主题图</text></svg>';

  expect(enhanceMermaidDiagrams(document)).toBe(1);

  expect(document.querySelectorAll('[data-mermaid-expand]')).toHaveLength(1);
  expect(document.querySelectorAll('[data-mermaid-viewer]')).toHaveLength(1);
  expect(dialog.querySelector('svg')?.textContent).toBe('深色主题图');
  expect(dialog.querySelector('svg')?.style.width).toBe('800px');
});

it('does not create a viewer when a page has no rendered diagrams', () => {
  const document = new JSDOM('<body><p>普通笔记</p></body>').window.document;
  expect(enhanceMermaidDiagrams(document)).toBe(0);
  expect(document.querySelector('[data-mermaid-viewer]')).toBeNull();
});
