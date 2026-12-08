import { expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { enhanceInterview } from '../src/scripts/interview';

it('turns question paragraphs into native collapsible answers', () => {
  const dom = new JSDOM('<article><p><strong>Q1. 问题？</strong></p><p>标准答案：答案。</p><p>追问：原因？</p><h2>下一章</h2><p><strong>Q2. 下一题？</strong></p><p>标准答案：另一个答案。</p></article>');

  expect(enhanceInterview(dom.window.document)).toBe(2);
  expect(dom.window.document.querySelectorAll('details')).toHaveLength(2);
  expect(dom.window.document.querySelector('summary')?.textContent).toContain('Q1.');
  expect(dom.window.document.querySelector('details')?.textContent).toContain('标准答案：答案。');
  expect(dom.window.document.querySelector('details')?.textContent).not.toContain('下一章');
  expect(dom.window.document.querySelector('article > h2')?.textContent).toBe('下一章');
});

it('leaves ordinary notes unchanged', () => {
  const dom = new JSDOM('<article><p><strong>重点：</strong>不是题目</p><p>正文。</p></article>');
  expect(enhanceInterview(dom.window.document)).toBe(0);
  expect(dom.window.document.querySelector('details')).toBeNull();
});
