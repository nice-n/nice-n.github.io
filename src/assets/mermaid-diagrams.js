// Mermaid 11.4.1 is served locally; keep the source visible if rendering fails.
(async () => {
  const blocks = document.querySelectorAll('.prose pre > code.language-mermaid');
  if (!blocks.length || !window.mermaid) return;
  mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'default' });
  for (const [index, code] of [...blocks].entries()) {
    const diagram = document.createElement('div');
    diagram.className = 'mermaid-diagram';
    diagram.setAttribute('role', 'img');
    diagram.setAttribute('aria-label', `流程图 ${index + 1}`);
    diagram.tabIndex = 0;
    // Mermaid measures labels in the document while laying out the diagram.
    code.parentElement.before(diagram);
    try {
      const { svg, bindFunctions } = await mermaid.render(`mermaid-diagram-${index}`, code.textContent, diagram);
      diagram.innerHTML = svg;
      const image = diagram.querySelector('svg');
      if (image?.viewBox.baseVal.width) image.style.width = `${image.viewBox.baseVal.width}px`;
      code.parentElement.remove();
      bindFunctions?.(diagram);
    } catch (error) {
      diagram.remove();
      console.warn('流程图渲染失败，保留原代码。', error);
    }
  }
})();
