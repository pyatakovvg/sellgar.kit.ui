import { elementScale } from './coordinate-space';

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
const OMITTED_CONTENT = new Set(['script', 'style', 'link', 'base', 'meta', 'template', 'source', 'track']);
const OPAQUE_CONTENT = new Set(['iframe', 'object', 'embed', 'video', 'audio', 'canvas', 'img', 'picture']);

const isOpaqueContent = (source: Element, copy: Element): boolean =>
  source.localName === 'svg' ||
  Boolean(source.shadowRoot) ||
  (source.namespaceURI === HTML_NAMESPACE &&
    (source.localName.includes('-') ||
      source.hasAttribute('is') ||
      source.constructor !== copy.constructor ||
      OPAQUE_CONTENT.has(source.localName) ||
      (source.localName === 'input' && ['image', 'file'].includes((source as HTMLInputElement).type))));

/** Snapshot the used box and known overflow, not the intrinsic size of an inaccessible subtree. */
const snapshotContent = (source: Element, document: Document): HTMLElement => {
  const snapshot = document.createElement('span');
  const style = getComputedStyle(source);
  const rect = source.getBoundingClientRect();
  const element = source as HTMLElement;
  const border = (Number.parseFloat(style.borderLeftWidth) || 0) + (Number.parseFloat(style.borderRightWidth) || 0);
  const width = Math.max(rect.width / elementScale(element, 'X'), (element.scrollWidth || 0) + border);
  const height = rect.height / elementScale(element, 'Y');

  Object.assign(snapshot.style, {
    all: 'initial',
    display: style.display === 'inline' ? 'inline-block' : style.display,
    boxSizing: 'border-box',
    width: `${width}px`,
    minWidth: '0',
    maxWidth: 'none',
    height: `${height}px`,
    marginTop: style.marginTop,
    marginRight: style.marginRight,
    marginBottom: style.marginBottom,
    marginLeft: style.marginLeft,
    flex: style.flex,
    order: style.order,
    cssFloat: style.cssFloat,
    gridColumn: style.gridColumn,
    gridRow: style.gridRow,
    alignSelf: style.alignSelf,
    verticalAlign: style.verticalAlign,
    position: style.position,
    transform: style.transform,
  });
  return snapshot;
};

const copyAttributes = (source: Element, copy: Element): void => {
  for (const attribute of Array.from(source.attributes)) {
    if (['id', 'name', 'autofocus', 'is'].includes(attribute.name) || attribute.name.toLowerCase().startsWith('on'))
      continue;
    if (attribute.namespaceURI === null && attribute.localName === 'style') {
      const sourceStyle = (source as HTMLElement).style;
      const copyStyle = (copy as HTMLElement).style;
      for (let index = 0; index < sourceStyle.length; index++) {
        const property = sourceStyle.item(index);
        copyStyle.setProperty(
          property,
          sourceStyle.getPropertyValue(property),
          sourceStyle.getPropertyPriority(property),
        );
      }
      continue;
    }
    copy.setAttributeNS(attribute.namespaceURI, attribute.name, attribute.value);
  }
};

const restoreControl = (source: Element, copy: Element): void => {
  if (source.localName === 'input') {
    (copy as HTMLInputElement).value = (source as HTMLInputElement).value;
    (copy as HTMLInputElement).checked = (source as HTMLInputElement).checked;
    (copy as HTMLInputElement).indeterminate = (source as HTMLInputElement).indeterminate;
  } else if (source.localName === 'textarea')
    (copy as HTMLTextAreaElement).value = (source as HTMLTextAreaElement).value;
  else {
    const original = source as HTMLSelectElement;
    const select = copy as HTMLSelectElement;
    for (let index = 0; index < original.options.length; index++)
      select.options[index].selected = original.options[index].selected;
    if (original.selectedIndex === -1) select.selectedIndex = -1;
  }
};

/** Build only inspectable light DOM; even shallow Element import can carry a clonable shadow root. */
export const createMeasurementContent = (source: Element, document: Document): HTMLElement => {
  const container = document.createElement('div');
  const pending: { source: Element; copy: Element }[] = [];
  const controls: { source: Element; copy: Element }[] = [];
  const appendCopy = (original: Element, parent: Element): void => {
    if (OMITTED_CONTENT.has(original.localName)) return;
    const copy = document.createElementNS(original.namespaceURI, original.localName);
    if (isOpaqueContent(original, copy)) {
      parent.append(snapshotContent(original, document));
      return;
    }
    copyAttributes(original, copy);
    parent.append(copy);
    if (original.namespaceURI === HTML_NAMESPACE && ['input', 'textarea', 'select'].includes(original.localName))
      controls.push({ source: original, copy });
    if (!/(?:^|\s)(?:inline-size|size|strict)(?:\s|$)/.test(getComputedStyle(original).contain))
      pending.push({ source: original, copy });
  };

  appendCopy(source, container);
  while (pending.length) {
    const entry = pending.pop()!;
    for (const child of Array.from(entry.source.childNodes)) {
      if (child.nodeType === Node.ELEMENT_NODE) appendCopy(child as Element, entry.copy);
      else entry.copy.append(document.importNode(child, false));
    }
  }
  for (const control of controls) restoreControl(control.source, control.copy);
  return (container.firstElementChild as HTMLElement | null) ?? document.createElement('span');
};
