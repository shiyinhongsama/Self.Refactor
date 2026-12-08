import { withBase } from '../lib/url';
import type { GraphLink, GraphModel, GraphNode } from '../lib/graph';
import type { SimulationLinkDatum, SimulationNodeDatum } from 'd3-force';
import type { ZoomTransform } from 'd3-zoom';

interface LayoutNode extends GraphNode, SimulationNodeDatum {}
interface LayoutLink extends SimulationLinkDatum<LayoutNode> {
  kind: GraphLink['kind'];
}

export function initGraph(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-graph-canvas]');
  const status = document.querySelector<HTMLElement>('[data-graph-status]');
  const retry = document.querySelector<HTMLButtonElement>('[data-graph-retry]');
  const filter = document.querySelector<HTMLSelectElement>('[data-graph-filter]');
  const list = document.querySelector<HTMLUListElement>('[data-graph-nodes]');
  const count = document.querySelector<HTMLElement>('[data-graph-count]');
  const detail = document.querySelector<HTMLElement>('[data-graph-detail]');
  if (!canvas || !status || !retry || !filter || !list || !count || !detail) return;

  let nodes: LayoutNode[] = [];
  let links: LayoutLink[] = [];
  let visible = new Set<string>();
  let draw = () => {};
  let findNode: ((x: number, y: number) => LayoutNode | undefined) = () => undefined;
  let cleanupLayout = () => {};

  const renderList = () => {
    const selected = filter.value;
    const items = nodes.filter(node => selected === 'all' || node.group === selected);
    visible = new Set(items.map(node => node.id));
    list.replaceChildren();
    for (const node of items) {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = withBase(node.url);
      const title = document.createElement('strong');
      title.textContent = node.title;
      const meta = document.createElement('small');
      meta.textContent = `${node.kind === 'directory' ? '目录' : node.noteType ?? '笔记'} · ${node.group}`;
      link.append(title, meta);
      link.addEventListener('focus', () => { detail.textContent = `${title.textContent}｜${meta.textContent}`; });
      li.append(link);
      list.append(li);
    }
    count.textContent = `${items.length} 个节点`;
    draw();
  };
  filter.addEventListener('change', renderList);
  retry.addEventListener('click', () => void load(canvas, status, retry, filter));

  canvas.addEventListener('pointermove', event => {
    const rect = canvas.getBoundingClientRect();
    const node = findNode(event.clientX - rect.left, event.clientY - rect.top);
    canvas.style.cursor = node ? 'pointer' : 'grab';
    detail.textContent = node ? `${node.title}｜${node.kind === 'directory' ? '目录' : node.noteType ?? '笔记'}｜${node.group}` : '悬停节点查看关系类型；使用右侧列表可以直接打开页面。';
  });
  canvas.addEventListener('click', event => {
    const rect = canvas.getBoundingClientRect();
    const node = findNode(event.clientX - rect.left, event.clientY - rect.top);
    if (node) window.location.href = withBase(node.url);
  });

  async function load(canvas: HTMLCanvasElement, status: HTMLElement, retry: HTMLButtonElement, filter: HTMLSelectElement) {
    status.hidden = false;
    retry.hidden = true;
    status.textContent = '正在读取关系数据…';
    cleanupLayout();
    try {
      const response = await fetch(withBase('/graph.json'));
      if (!response.ok) throw new Error(`graph ${response.status}`);
      const model = await response.json() as GraphModel;
      nodes = model.nodes.map(node => ({ ...node }));
      links = model.links.map(link => ({ ...link }));
      const groups = [...new Set(nodes.map(node => node.group))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
      filter.replaceChildren(new Option('全部分区', 'all'), ...groups.map(group => new Option(group, group)));
      renderList();

      const [{ forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation }, { select }, { zoom, zoomIdentity }] = await Promise.all([
        import('d3-force'), import('d3-selection'), import('d3-zoom')
      ]);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('canvas unavailable');
      const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let width = 0;
      let height = 0;
      let ratio = 1;
      let transform: ZoomTransform = zoomIdentity;

      const simulation = forceSimulation<LayoutNode>(nodes)
        .force('link', forceLink<LayoutNode, LayoutLink>(links).id(node => node.id).distance(link => link.kind === 'directory' ? 52 : 105))
        .force('charge', forceManyBody<LayoutNode>().strength(node => node.kind === 'directory' ? -240 : -150))
        .force('collide', forceCollide<LayoutNode>().radius(node => node.kind === 'directory' ? 32 : 24));
      simulation.stop();

      draw = () => {
        const styles = getComputedStyle(document.documentElement);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);
        context.save();
        context.translate(transform.x, transform.y);
        context.scale(transform.k, transform.k);
        for (const link of links) {
          const source = link.source as LayoutNode;
          const target = link.target as LayoutNode;
          if (!visible.has(source.id) || !visible.has(target.id) || source.x == null || source.y == null || target.x == null || target.y == null) continue;
          context.beginPath();
          context.moveTo(source.x, source.y);
          context.lineTo(target.x, target.y);
          context.strokeStyle = link.kind === 'covers' ? '#b18bc7' : link.kind === 'related' ? '#7ca58a' : link.kind === 'body' ? '#b0a98f' : styles.getPropertyValue('--line');
          context.lineWidth = link.kind === 'directory' ? 1 : 1.6;
          context.setLineDash(link.kind === 'body' ? [4, 5] : []);
          context.stroke();
        }
        context.setLineDash([]);
        for (const node of nodes) {
          if (!visible.has(node.id) || node.x == null || node.y == null) continue;
          context.beginPath();
          context.arc(node.x, node.y, node.kind === 'directory' ? 10 : 7, 0, Math.PI * 2);
          context.fillStyle = node.kind === 'directory' ? styles.getPropertyValue('--accent-ink') : node.noteType === 'interview' ? '#e7b296' : node.noteType === 'project' ? '#b9a4d7' : '#8cc5a8';
          context.fill();
          context.strokeStyle = styles.getPropertyValue('--surface');
          context.lineWidth = 2;
          context.stroke();
          context.fillStyle = styles.getPropertyValue('--ink');
          context.font = `${node.kind === 'directory' ? 600 : 400} 10px "Noto Sans SC", sans-serif`;
          context.textAlign = 'center';
          context.fillText(node.title, node.x, node.y + 24, 150);
        }
        context.restore();
      };

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        width = rect.width;
        height = rect.height;
        ratio = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        simulation.force('center', forceCenter(width / 2, height / 2));
        if (reducedMotion) {
          for (let i = 0; i < 220; i++) simulation.tick();
          draw();
        } else {
          simulation.alpha(0.5).restart();
        }
      };
      const zoomBehavior = zoom<HTMLCanvasElement, unknown>().scaleExtent([0.35, 3]).on('zoom', event => {
        transform = event.transform;
        draw();
      });
      const selection = select(canvas);
      selection.call(zoomBehavior);
      findNode = (x, y) => {
        const point = transform.invert([x, y]);
        const node = simulation.find(point[0], point[1], 22 / transform.k);
        return node && visible.has(node.id) ? node : undefined;
      };
      if (!reducedMotion) simulation.on('tick', draw);
      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      const themeObserver = new MutationObserver(draw);
      themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      cleanupLayout = () => {
        simulation.stop();
        observer.disconnect();
        themeObserver.disconnect();
        selection.on('.zoom', null);
      };
      resize();
      status.hidden = true;
    } catch {
      status.textContent = '关系地图暂时无法加载，请重试；仍可使用节点列表或知识库。';
      retry.hidden = false;
      draw();
    }
  }

  void load(canvas, status, retry, filter);
  window.addEventListener('pagehide', cleanupLayout, { once: true });
}
