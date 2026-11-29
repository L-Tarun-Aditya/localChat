// GenerationController — manages cancellation for any active generation.
// The Stop button calls controller.cancel(). Both local and online providers
// respect the AbortSignal produced by this controller.

export class GenerationController {
  private abortController: AbortController | null = null;
  private _isGenerating = false;

  get signal(): AbortSignal | undefined {
    return this.abortController?.signal;
  }

  get isGenerating(): boolean {
    return this._isGenerating;
  }

  /**
   * Start a new generation session.
   * Returns the AbortSignal to pass to the inference provider.
   */
  start(): AbortSignal {
    // Clean up any previous controller
    if (this.abortController && !this.abortController.signal.aborted) {
      this.abortController.abort();
    }
    this.abortController = new AbortController();
    this._isGenerating = true;
    return this.abortController.signal;
  }

  /**
   * Cancel the active generation.
   * Safe to call even if no generation is in progress.
   */
  cancel(): void {
    if (this.abortController && !this.abortController.signal.aborted) {
      this.abortController.abort();
    }
    this._isGenerating = false;
  }

  /**
   * Mark generation as complete (called by the provider when done).
   */
  complete(): void {
    this._isGenerating = false;
  }
}
