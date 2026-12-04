import {
  COFFEE_LOADER_STATES,
  clampProgress,
  coffeeLoaderMarkup,
  isBusy,
  progressForState,
  type CoffeeLoaderOptions,
  type CoffeeLoaderState,
} from './markup';

export class CoffeeLoader {
  readonly element: HTMLElement;
  private currentState: CoffeeLoaderState;
  private currentProgress: number;

  constructor(target: CoffeeLoaderOptions | HTMLElement = {}) {
    this.element = target instanceof HTMLElement ? target : CoffeeLoader.createElement(target);
    if (!this.element.classList.contains('coffee-loader')) {
      throw new Error(
        'CoffeeLoader: element must be a .coffee-loader rendered by coffeeLoaderMarkup()',
      );
    }
    const state = this.element.dataset.state;
    this.currentState =
      state !== undefined && COFFEE_LOADER_STATES.includes(state as CoffeeLoaderState)
        ? (state as CoffeeLoaderState)
        : 'idle';
    this.currentProgress =
      progressForState(
        this.currentState,
        parseFloat(this.element.style.getPropertyValue('--cl-progress')),
      ) ?? 0;
  }

  static attach(element: HTMLElement): CoffeeLoader {
    return new CoffeeLoader(element);
  }

  get state(): CoffeeLoaderState {
    return this.currentState;
  }

  get progress(): number {
    return this.currentProgress;
  }

  mount(parent: HTMLElement): this {
    parent.appendChild(this.element);
    return this;
  }

  start(): this {
    this.element.style.removeProperty('--cl-progress');
    this.element.removeAttribute('aria-valuenow');
    return this.applyState('loading');
  }

  setProgress(value: number): this {
    const clamped = clampProgress(value);
    if (clamped >= 1) {
      return this.complete();
    }
    this.writeProgress(clamped);
    return this.applyState('brewing');
  }

  complete(): this {
    this.writeProgress(1);
    return this.applyState('done');
  }

  reset(): this {
    this.writeProgress(0);
    return this.applyState('idle');
  }

  destroy(): void {
    this.element.remove();
  }

  private writeProgress(value: number): void {
    this.currentProgress = value;
    this.element.style.setProperty('--cl-progress', String(value));
    this.element.setAttribute('aria-valuenow', String(Math.round(value * 100)));
  }

  private applyState(state: CoffeeLoaderState): this {
    this.currentState = state;
    this.element.dataset.state = state;
    this.element.setAttribute('aria-busy', String(isBusy(state)));
    return this;
  }

  private static createElement(options: CoffeeLoaderOptions): HTMLElement {
    const template = document.createElement('template');
    template.innerHTML = coffeeLoaderMarkup(options);
    return template.content.firstElementChild as HTMLElement;
  }
}
