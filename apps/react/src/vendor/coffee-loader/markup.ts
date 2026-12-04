export type CoffeeLoaderState = 'idle' | 'loading' | 'brewing' | 'done';

export const COFFEE_LOADER_STATES: readonly CoffeeLoaderState[] = [
  'idle',
  'loading',
  'brewing',
  'done',
];

export interface CoffeeLoaderOptions {
  size?: string;
  cycleDuration?: number;
  label?: string;
}

export interface CoffeeLoaderMarkupOptions extends CoffeeLoaderOptions {
  state?: CoffeeLoaderState;
  progress?: number;
}

// DOM order is the painting order: body, then carafe, then the stream, then what covers it.
const PARTS = [
  'column',
  'led',
  'base',
  'plate',
  'handle',
  'glass',
  'stream',
  'lid',
  'top',
  'nozzle',
];

export function clampProgress(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
}

// `undefined` for "loading", where CSS keyframes drive the progress instead of the caller.
export function progressForState(state: CoffeeLoaderState, progress = 0): number | undefined {
  switch (state) {
    case 'idle':
      return 0;
    case 'done':
      return 1;
    case 'brewing':
      return clampProgress(progress);
    case 'loading':
      return undefined;
  }
}

export function isBusy(state: CoffeeLoaderState): boolean {
  return state === 'loading' || state === 'brewing';
}

export function coffeeLoaderMarkup(options: CoffeeLoaderMarkupOptions = {}): string {
  const state = options.state ?? 'idle';
  const progress = progressForState(state, options.progress);
  const style: string[] = [];
  if (options.size !== undefined) style.push(`--cl-size:${options.size}`);
  if (options.cycleDuration !== undefined) style.push(`--cl-duration:${options.cycleDuration}ms`);
  if (progress !== undefined) style.push(`--cl-progress:${progress}`);

  const attributes: Record<string, string> = {
    class: 'coffee-loader',
    'data-state': state,
    role: 'progressbar',
    'aria-label': options.label ?? 'Loading',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    'aria-busy': String(isBusy(state)),
  };
  if (progress !== undefined) attributes['aria-valuenow'] = String(Math.round(progress * 100));
  if (style.length > 0) attributes.style = style.join(';');

  const attributeString = Object.entries(attributes)
    .map(([name, value]) => `${name}="${escapeAttribute(value)}"`)
    .join(' ');
  const parts = PARTS.map((part) =>
    part === 'glass' ? partMarkup('glass', partMarkup('fill')) : partMarkup(part),
  ).join('');
  return `<div ${attributeString}>${parts}</div>`;
}

function partMarkup(name: string, content = ''): string {
  return `<div class="coffee-loader__${name}" aria-hidden="true">${content}</div>`;
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
