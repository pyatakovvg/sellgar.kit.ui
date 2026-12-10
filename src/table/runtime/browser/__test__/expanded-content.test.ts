// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ExpandedContent } from '../expanded-content/expanded-content';

const releases: (() => void)[] = [];
let observers: { notify(): void; elements: Set<Element> }[];

const intrinsic = (element: HTMLElement): number => {
  if (element.style.contain.includes('inline-size'))
    return Number.parseFloat(element.style.getPropertyValue('contain-intrinsic-inline-size')) || 0;
  if (element.style.width.endsWith('px')) return Number.parseFloat(element.style.width);
  return Math.max(0, ...Array.from(element.children, (child) => (child instanceof HTMLElement ? intrinsic(child) : 0)));
};

beforeEach(() => {
  observers = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      readonly elements = new Set<Element>();
      constructor(readonly notify: () => void) {
        observers.push(this);
      }
      observe(element: Element) {
        this.elements.add(element);
      }
      disconnect() {
        this.elements.clear();
      }
    },
  );
  // jsdom does not implement intrinsic layout. Browser checks exercise actual CSS sizing.
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return DOMRect.fromRect({ width: intrinsic(this) });
  });
});

afterEach(() => {
  releases
    .splice(0)
    .reverse()
    .forEach((release) => release());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const setup = () => {
  const root = document.createElement('div');
  root.style.width = '1000px';
  document.body.append(root);
  const content = new ExpandedContent();
  const schedule = vi.fn();
  releases.push(content.attach(root, schedule));
  return { root, content, schedule };
};

const block = (root: HTMLElement, width: number) => {
  const node = document.createElement('div');
  node.style.width = `${width}px`;
  root.append(node);
  return node;
};

describe('Expanded intrinsic DOM measurement', () => {
  it('measures ordinary content independently of the assigned slot width and releases removed content', async () => {
    const { root, content } = setup();
    const node = block(root, 700);
    expect(content.measure(1, 1)).toBe(700);
    node.style.width = '300px';
    await Promise.resolve();
    expect(content.measure(1, 1)).toBe(300);
    node.remove();
    await Promise.resolve();
    expect(content.measure(1, 1)).toBe(0);
  });

  it('measures through ordinary wrappers without a component registration or runtime', async () => {
    const { root, content } = setup();
    const wrapper = document.createElement('section');
    wrapper.style.width = '100%';
    root.append(wrapper);
    const node = block(wrapper, 700);
    expect(content.measure(1, 1)).toBe(700);
    node.style.width = '300px';
    await Promise.resolve();
    expect(content.measure(1, 1)).toBe(300);
  });

  it('honors native CSS size containment without cloning or observing the contained subtree', async () => {
    const { root, content } = setup();
    const node = block(root, 1000);
    node.style.contain = 'inline-size';
    node.style.setProperty('contain-intrinsic-inline-size', '600px');
    node.innerHTML = '<div><span>Opaque widget internals</span></div>';
    const clone = vi.spyOn(node.firstChild!, 'cloneNode');
    expect(content.measure(1, 1)).toBe(600);
    expect(clone).not.toHaveBeenCalled();
    expect(observers[0].elements.has(node.firstElementChild!)).toBe(false);
    node.style.setProperty('contain-intrinsic-inline-size', '300px');
    await Promise.resolve();
    expect(content.measure(1, 1)).toBe(300);
  });

  it('caches clean measurements and ignores mutations inside a CSS containment boundary', async () => {
    const { root, content, schedule } = setup();
    const node = block(root, 1000);
    node.style.contain = 'inline-size';
    node.style.setProperty('contain-intrinsic-inline-size', '600px');
    node.innerHTML = '<span>Content</span>';
    await Promise.resolve();
    content.measure(1, 1);
    await Promise.resolve();
    schedule.mockClear();
    const clone = vi.spyOn(node, 'cloneNode');
    node.firstChild!.textContent = 'Virtual window changed';
    await Promise.resolve();
    for (let i = 0; i < 20; i++) expect(content.measure(1, 1)).toBe(600);
    expect(clone).not.toHaveBeenCalled();
    expect(schedule).not.toHaveBeenCalled();
  });

  it('excludes duplicate IDs, names, autofocus and clears the probe after measurement', () => {
    const { root, content } = setup();
    const node = block(root, 300);
    node.innerHTML = '<input id="identity" name="field" autofocus />';
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.style.width === 'min-content') expect(this.querySelector('[id], [name], [autofocus]')).toBeNull();
      return DOMRect.fromRect({ width: intrinsic(this) });
    });
    expect(content.measure(1, 1)).toBe(300);
    expect(document.querySelectorAll('#identity')).toHaveLength(1);
    expect(root.querySelector('[data-table-expanded-probe]')?.childNodes[0]?.childNodes).toHaveLength(0);
  });

  it('measures custom content without repeating its connected lifecycle and preserves form state', () => {
    let connected = 0;
    const name = 'table-expanded-widget';
    customElements.define(
      name,
      class extends HTMLElement {
        connectedCallback() {
          connected++;
        }
      },
    );
    const { root, content } = setup();
    const widget = document.createElement(name);
    widget.style.width = '300px';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = true;
    input.indeterminate = true;
    root.append(widget, input);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.style.width === 'min-content') {
        expect(this.querySelector(name)).toBeNull();
        const copy = this.querySelector('input')!;
        expect(copy.checked).toBe(true);
        expect(copy.indeterminate).toBe(true);
      }
      return DOMRect.fromRect({ width: intrinsic(this) });
    });
    expect(content.measure(1, 1)).toBe(300);
    expect(connected).toBe(1);
  });

  it('cleans observers and supports detach/reattach', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const node = block(root, 700);
    const content = new ExpandedContent();
    const first = vi.fn();
    const release = content.attach(root, first);
    expect(content.measure(1, 1)).toBe(700);
    release();
    expect(root.querySelector('[data-table-expanded-probe]')).toBeNull();
    expect(observers[0].elements.size).toBe(0);
    node.style.width = '300px';
    releases.push(content.attach(root, vi.fn()));
    expect(content.measure(1, 1)).toBe(300);
  });
});
