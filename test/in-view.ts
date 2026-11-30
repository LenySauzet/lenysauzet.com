const observers = new Set<ViewObserver>();

class ViewObserver {
  private readonly elements = new Set<Element>();

  constructor(private readonly callback: IntersectionObserverCallback) {
    observers.add(this);
  }

  observe(element: Element) {
    this.elements.add(element);
  }

  unobserve(element: Element) {
    this.elements.delete(element);
  }

  disconnect() {
    this.elements.clear();
    observers.delete(this);
  }

  takeRecords() {
    return [];
  }

  reach(element: Element) {
    if (!this.elements.has(element)) return;
    const entry = { target: element, isIntersecting: true, intersectionRatio: 1 } as IntersectionObserverEntry;
    this.callback([entry], this as unknown as IntersectionObserver);
  }
}

export const IntersectionObserverStub = ViewObserver as unknown as typeof IntersectionObserver;

export const enterView = (element: Element) => {
  for (const observer of [...observers]) observer.reach(element);
};
