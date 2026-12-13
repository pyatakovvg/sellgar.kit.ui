// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { createMeasurementContent } from '../measurement-content';

let sequence = 0;
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return DOMRect.fromRect({
      width: parseFloat(getComputedStyle(this).width) || 180,
      height: 20,
    });
  });
});
afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});
const inert = () => document.implementation.createHTMLDocument();
it('does not construct or connect a custom element or its open shadow tree again', () => {
  let constructors = 0,
    connected = 0;
  const tag = `audit-content-${++sequence}`;
  customElements.define(
    tag,
    class extends HTMLElement {
      constructor() {
        super();
        constructors++;
        const shadow = this.attachShadow({ mode: 'open' });
        shadow.innerHTML = '<iframe src="about:blank"></iframe><span>Shadow content</span>';
      }
      connectedCallback() {
        connected++;
      }
    },
  );
  const source = document.createElement('div');
  source.innerHTML = `<${tag} style="display:inline-block;width:180px"></${tag}>`;
  document.body.append(source);
  const copy = createMeasurementContent(source, inert());
  document.body.append(copy);
  expect(constructors).toBe(1);
  expect(connected).toBe(1);
  expect(copy.querySelector(tag)).toBeNull();
  expect(copy.querySelector('iframe')).toBeNull();
  expect(copy.firstElementChild?.getAttribute('style')).toContain('width: 180px');
});
it('does not upgrade customized built-ins whose is value is not an attribute', () => {
  let constructors = 0,
    connected = 0;
  const tag = `audit-button-${++sequence}`;
  customElements.define(
    tag,
    class extends HTMLButtonElement {
      constructor() {
        super();
        constructors++;
      }
      connectedCallback() {
        connected++;
      }
    },
    { extends: 'button' },
  );
  const source = document.createElement('div');
  const button = document.createElement('button', { is: tag });
  source.append(button);
  document.body.append(source);
  expect(button.getAttribute('is')).toBeNull();
  const copy = createMeasurementContent(source, inert());
  document.body.append(copy);
  expect(constructors).toBe(1);
  expect(connected).toBe(1);
  expect(copy.querySelector('button')).toBeNull();
});
it('preserves current input and textarea values and selected options', () => {
  const source = document.createElement('div');
  source.innerHTML = '<input value="old"><textarea>old</textarea><select><option>A</option><option>B</option></select>';
  document.body.append(source);
  source.querySelector('input')!.value = 'fresh';
  source.querySelector('textarea')!.value = 'fresh';
  source.querySelector('select')!.selectedIndex = 1;
  const copy = createMeasurementContent(source, inert());
  document.body.append(copy);
  expect(copy.querySelector('input')!.value).toBe('fresh');
  expect(copy.querySelector('textarea')!.value).toBe('fresh');
  expect(copy.querySelector('select')!.selectedIndex).toBe(1);
});
it('removes executable markup and keeps opaque replaced content as boxes', () => {
  const source = document.createElement('div');
  source.innerHTML =
    '<script>window.bad=1</script><link href="/bad.css" rel="stylesheet"><img width="80" style="width:80px" src="/bad.png" onload="window.bad=2"><iframe style="width:200px" src="/bad.html"></iframe><canvas style="width:120px"></canvas><svg width="24" height="24"><path d="M0 0L24 24"/></svg><span onclick="window.bad=3">safe</span>';
  document.body.append(source);
  const copy = createMeasurementContent(source, inert());
  document.body.append(copy);
  expect(copy.querySelectorAll('script,link,img,iframe,canvas,svg,[onclick],[onload]')).toHaveLength(0);
  expect(copy.textContent).toBe('safe');
});

it('normalizes an opaque box to CSS pixels before the table scale is applied', () => {
  const source = document.createElement('div');
  source.innerHTML = '<canvas style="width:120px;height:20px"></canvas>';
  document.body.append(source);
  const canvas = source.querySelector('canvas')!;
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ width: 60, height: 10 }));
  const copy = createMeasurementContent(source, inert());
  expect((copy.firstElementChild as HTMLElement).style.width).toBe('120px');
  expect((copy.firstElementChild as HTMLElement).style.height).toBe('20px');
});

it('keeps the original content and live native controls unchanged', () => {
  const source = document.createElement('div');
  source.innerHTML =
    '<input id="live-input" name="group" value="old" autofocus><span onclick="window.sideEffect=1">Text</span>';
  document.body.append(source);
  const input = source.querySelector('input')!;
  input.value = 'current';
  input.indeterminate = true;
  const copy = createMeasurementContent(source, inert());
  document.body.append(copy);
  expect(input.id).toBe('live-input');
  expect(input.name).toBe('group');
  expect(input.value).toBe('current');
  expect(copy.querySelector('input')!.indeterminate).toBe(true);
  expect(source.querySelector('[onclick]')).not.toBeNull();
  expect(copy.querySelector('[id],[name],[autofocus],[onclick]')).toBeNull();
});

it('copies measurement content without invoking APIs forbidden by CSP', () => {
  const source = document.createElement('div');
  const child = document.createElement('span');
  source.className = 'measurement-cell';
  source.style.setProperty('--content-width', '180px');
  source.style.width = 'var(--content-width)';
  child.style.whiteSpace = 'nowrap';
  child.style.paddingLeft = '12px';
  child.textContent = 'Content';
  source.append(child);
  document.body.append(source);
  const markup = source.outerHTML;
  const setAttribute = Element.prototype.setAttribute;
  const setAttributeNS = Element.prototype.setAttributeNS;
  vi.spyOn(Element.prototype, 'setAttribute').mockImplementation(function (this: Element, name, value) {
    if (name.toLowerCase() === 'style') throw new Error('CSP blocks style attributes');
    setAttribute.call(this, name, value);
  });
  vi.spyOn(Element.prototype, 'setAttributeNS').mockImplementation(function (this: Element, namespace, name, value) {
    if (name.toLowerCase() === 'style') throw new Error('CSP blocks style attributes');
    setAttributeNS.call(this, namespace, name, value);
  });
  vi.spyOn(CSSStyleDeclaration.prototype, 'cssText', 'set').mockImplementation(() => {
    throw new Error('Textual inline style writes are forbidden');
  });

  const copy = createMeasurementContent(source, inert());
  document.body.append(copy);

  expect(copy.textContent).toBe('Content');
  expect(source.outerHTML).toBe(markup);
});
