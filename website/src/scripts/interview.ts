function ownerDocument(root: ParentNode): Document {
  return root.nodeType === 9 ? root as Document : (root as HTMLElement).ownerDocument!;
}

function isQuestion(node: Node): boolean {
  return node.nodeType === 1
    && (node as Element).tagName === 'P'
    && /^Q\d+\./.test((node as Element).querySelector('strong')?.textContent?.trim() ?? '');
}

function isSectionBoundary(node: Node): boolean {
  return node.nodeType === 1 && /^H[1-6]$/.test((node as Element).tagName);
}

export function enhanceInterview(root: ParentNode): number {
  const doc = ownerDocument(root);
  const questions = [...root.querySelectorAll('p')].filter(isQuestion);

  for (const question of questions) {
    const details = doc.createElement('details');
    details.className = 'interview-question';
    const summary = doc.createElement('summary');
    summary.textContent = question.textContent?.trim() ?? '';
    details.append(summary);

    let node = question.nextSibling;
    while (node && !isQuestion(node) && !isSectionBoundary(node)) {
      const next = node.nextSibling;
      details.append(node);
      node = next;
    }
    question.replaceWith(details);
  }

  return questions.length;
}
