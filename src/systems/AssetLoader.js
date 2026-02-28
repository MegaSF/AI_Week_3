export class AssetLoader {
  /** @type {Map<string, HTMLImageElement|HTMLCanvasElement>} */
  #cache = new Map();
  #loaded = 0;
  #total = 0;

  /**
   * Load all assets described in the manifest.
   * @param {Record<string, string>} manifest — { key: path }
   * @returns {Promise<void>}
   */
  async load(manifest) {
    const entries = Object.entries(manifest);
    this.#total = entries.length;
    this.#loaded = 0;

    await Promise.all(
      entries.map(
        ([key, path]) =>
          new Promise((resolve) => {
            const img = new Image();
            img.src = path;

            img.onload = () => {
              this.#cache.set(key, img);
              this.#loaded++;
              resolve();
            };

            img.onerror = () => {
              // Skip failed assets — entities have procedural fallback rendering
              console.warn(`[AssetLoader] Failed to load "${key}" (${path}), using procedural fallback`);
              this.#loaded++;
              resolve();
            };
          }),
      ),
    );
  }

  /**
   * Retrieve a loaded asset by key.
   * @param {string} name
   * @returns {HTMLImageElement|HTMLCanvasElement|undefined}
   */
  get(name) {
    return this.#cache.get(name);
  }

  /**
   * Current loading progress.
   * @returns {{ loaded: number, total: number }}
   */
  getLoadProgress() {
    return { loaded: this.#loaded, total: this.#total };
  }

  /**
   * Create a solid-magenta offscreen canvas to use as a missing-asset placeholder.
   * @param {number} w
   * @param {number} h
   * @returns {HTMLCanvasElement}
   */
  #fallback(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c._isFallback = true;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ff00ff';
    ctx.fillRect(0, 0, w, h);
    return c;
  }
}
