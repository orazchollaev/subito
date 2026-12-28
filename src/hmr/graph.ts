/** Knows which module imports which, so a change can travel up to a module that accepts it. */
export class Graph {
  #importers = new Map<string, Set<string>>()
  #accepting = new Set<string>()
  #versions = new Map<string, number>()
  #styles = new Map<string, string[] | 'all'>()

  /** Records what a freshly compiled module imports and whether it calls import.meta.hot.accept(). */
  update(url: string, imports: string[], accepts: boolean) {
    for (const importers of this.#importers.values()) importers.delete(url)
    for (const imported of imports) {
      if (!this.#importers.has(imported)) this.#importers.set(imported, new Set())
      this.#importers.get(imported)!.add(url)
    }
    if (accepts) this.#accepting.add(url)
    else this.#accepting.delete(url)
  }

  /** Records which files a stylesheet was made from. */
  updateStyles(url: string, sources: string[] | 'all') {
    this.#styles.set(url, sources)
  }

  /** The stylesheets to load again after a file changed. */
  stylesFrom(file: string): string[] {
    return [...this.#styles].filter(([, sources]) => sources === 'all' || sources.includes(file)).map(([url]) => url)
  }

  /** Browsers run each URL once, so a changed module needs a new one. */
  versioned(url: string): string {
    const version = this.#versions.get(url)
    return version ? `${url}?t=${version}` : url
  }

  /** Returns the modules to run again, or undefined if the page has to reload. */
  change(url: string, version: number): string[] | undefined {
    const seen = new Set<string>()
    const rerun: string[] = []
    const visit = (module: string): boolean => {
      if (seen.has(module)) return true
      seen.add(module)
      this.#versions.set(module, version)
      if (this.#accepting.has(module)) {
        rerun.push(this.versioned(module))
        return true
      }
      const importers = [...(this.#importers.get(module) ?? [])]
      return importers.length > 0 && importers.every(visit)
    }
    return visit(url) && rerun.length > 0 ? rerun : undefined
  }
}
