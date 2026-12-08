interface ViewerState {
  dialog: HTMLDialogElement;
  stage: HTMLElement;
  source: HTMLElement | null;
  scale: number;
  baseWidth: number;
  controller: AbortController;
}

const viewers = new WeakMap<Document, ViewerState>();
let cloneSequence = 0;
const MIN_SCALE = 0.5;
const MAX_SCALE = 4;

function makeButton(document: Document, action: string, text: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset[action] = '';
  button.textContent = text;
  button.setAttribute('aria-label', label);
  button.title = label;
  return button;
}

function naturalWidth(svg: SVGSVGElement): number {
  const values = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (values?.length === 4 && values[2] > 0) return values[2];
  return svg.getBoundingClientRect().width || 800;
}

function cloneWithUniqueIds(svg: SVGSVGElement): SVGSVGElement {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const sources = [svg, ...svg.querySelectorAll('[id]')].filter(element => element.hasAttribute('id'));
  const clones = [clone, ...clone.querySelectorAll('[id]')];
  const ids = new Map<string, string>();
  const prefix = `mermaid-viewer-${++cloneSequence}`;

  sources.forEach((element, index) => {
    const original = element.getAttribute('id')!;
    const replacement = `${prefix}-${index}-${original}`;
    ids.set(original, replacement);
    clones[index].setAttribute('id', replacement);
  });

  for (const element of [clone, ...clone.querySelectorAll('*')]) {
    for (const attribute of [...element.attributes]) {
      if (attribute.name === 'id') continue;
      let value = attribute.value;
      ids.forEach((replacement, original) => {
        value = value.split(`#${original}`).join(`#${replacement}`);
      });
      if (value !== attribute.value) element.setAttribute(attribute.name, value);
    }
    if (element.tagName.toLowerCase() === 'style') {
      let css = element.textContent ?? '';
      ids.forEach((replacement, original) => {
        css = css.split(`#${original}`).join(`#${replacement}`);
      });
      element.textContent = css;
    }
  }
  return clone;
}

function setScale(state: ViewerState, scale: number): void {
  state.scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));
  const svg = state.stage.querySelector<SVGSVGElement>('svg');
  if (svg) svg.style.width = `${state.baseWidth * state.scale}px`;
  const reset = state.dialog.querySelector<HTMLButtonElement>('[data-mermaid-zoom-reset]');
  if (reset) reset.textContent = `${Math.round(state.scale * 100)}%`;
  const zoomOut = state.dialog.querySelector<HTMLButtonElement>('[data-mermaid-zoom-out]');
  const zoomIn = state.dialog.querySelector<HTMLButtonElement>('[data-mermaid-zoom-in]');
  if (zoomOut) zoomOut.disabled = state.scale === MIN_SCALE;
  if (zoomIn) zoomIn.disabled = state.scale === MAX_SCALE;
}

function showDiagram(state: ViewerState, source: HTMLElement, resetScale: boolean): void {
  const svg = source.querySelector<SVGSVGElement>('svg');
  if (!svg) return;
  const clone = cloneWithUniqueIds(svg);
  state.source = source;
  state.baseWidth = naturalWidth(svg);
  clone.removeAttribute('width');
  clone.removeAttribute('height');
  clone.style.maxWidth = 'none';
  clone.style.height = 'auto';
  clone.style.display = 'block';
  clone.dataset.mermaidClone = '';
  state.stage.replaceChildren(clone);

  if (resetScale) {
    const available = state.stage.clientWidth - 56;
    const fit = available > 0 ? Math.max(1, Math.min(2, available / state.baseWidth)) : 1;
    setScale(state, fit);
  } else {
    setScale(state, state.scale);
  }
}

function resetViewer(state: ViewerState): void {
  state.source = null;
  state.scale = 1;
  state.stage.replaceChildren();
}

function closeViewer(state: ViewerState): void {
  if (!state.dialog.hasAttribute('open')) return;
  if (typeof state.dialog.close === 'function') state.dialog.close();
  else {
    state.dialog.removeAttribute('open');
    resetViewer(state);
  }
}

function createViewer(document: Document): ViewerState {
  const dialog = document.createElement('dialog');
  dialog.className = 'mermaid-viewer';
  dialog.dataset.mermaidViewer = '';
  dialog.setAttribute('aria-label', '放大查看 Mermaid 图表');
  dialog.innerHTML = `
    <div class="mermaid-viewer-shell">
      <div class="mermaid-viewer-toolbar">
        <div class="mermaid-viewer-title"><strong>Mermaid 图表</strong><small>按原始尺寸显示，可缩放并滚动查看细节</small></div>
        <div class="mermaid-viewer-controls">
          <button type="button" data-mermaid-zoom-out aria-label="缩小图表" title="缩小图表">−</button>
          <button type="button" data-mermaid-zoom-reset aria-label="重置为原始尺寸" title="重置为原始尺寸">100%</button>
          <button type="button" data-mermaid-zoom-in aria-label="放大图表" title="放大图表">+</button>
          <button type="button" data-mermaid-close aria-label="关闭放大视图" title="关闭（Esc）">× 关闭</button>
        </div>
      </div>
      <div class="mermaid-viewer-stage" data-mermaid-stage tabindex="0"></div>
    </div>`;
  document.body.append(dialog);

  const state: ViewerState = {
    dialog,
    stage: dialog.querySelector<HTMLElement>('[data-mermaid-stage]')!,
    source: null,
    scale: 1,
    baseWidth: 800,
    controller: new (document.defaultView?.AbortController ?? AbortController)()
  };
  const { signal } = state.controller;
  dialog.querySelector('[data-mermaid-zoom-out]')!.addEventListener('click', () => setScale(state, state.scale - 0.25), { signal });
  dialog.querySelector('[data-mermaid-zoom-in]')!.addEventListener('click', () => setScale(state, state.scale + 0.25), { signal });
  dialog.querySelector('[data-mermaid-zoom-reset]')!.addEventListener('click', () => setScale(state, 1), { signal });
  dialog.querySelector('[data-mermaid-close]')!.addEventListener('click', () => closeViewer(state), { signal });
  dialog.addEventListener('close', () => resetViewer(state), { signal });
  document.defaultView?.addEventListener('pagehide', () => {
    state.controller.abort();
    dialog.remove();
    viewers.delete(document);
  }, { once: true });
  return state;
}

function openViewer(state: ViewerState, source: HTMLElement): void {
  showDiagram(state, source, true);
  if (typeof state.dialog.showModal === 'function') state.dialog.showModal();
  else state.dialog.setAttribute('open', '');
}

export function enhanceMermaidDiagrams(document: Document): number {
  const diagrams = [...document.querySelectorAll<HTMLElement>('.mermaid')]
    .filter(diagram => diagram.querySelector('svg'));
  if (diagrams.length === 0) return 0;
  const state = viewers.get(document) ?? createViewer(document);
  if (!viewers.has(document)) viewers.set(document, state);

  diagrams.forEach((diagram, index) => {
    diagram.querySelector('[data-mermaid-expand]')?.remove();
    const button = makeButton(document, 'mermaidExpand', '⤢ 放大', `放大查看第 ${index + 1} 张 Mermaid 图`);
    button.className = 'mermaid-expand';
    button.addEventListener('click', () => openViewer(state, diagram), { signal: state.controller.signal });
    diagram.append(button);
  });

  if (state.source) {
    if (state.source.isConnected && state.source.querySelector('svg')) showDiagram(state, state.source, false);
    else closeViewer(state);
  }
  return diagrams.length;
}
