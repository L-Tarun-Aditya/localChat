// Tests: GenerationController
import { GenerationController } from '../../src/services/inference/GenerationController';

describe('GenerationController', () => {
  test('starts as not generating', () => {
    const ctrl = new GenerationController();
    expect(ctrl.isGenerating).toBe(false);
    expect(ctrl.signal).toBeUndefined();
  });

  test('start() returns an AbortSignal and sets isGenerating', () => {
    const ctrl = new GenerationController();
    const signal = ctrl.start();
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(ctrl.isGenerating).toBe(true);
    expect(signal.aborted).toBe(false);
  });

  test('cancel() aborts the signal', () => {
    const ctrl = new GenerationController();
    const signal = ctrl.start();
    ctrl.cancel();
    expect(signal.aborted).toBe(true);
    expect(ctrl.isGenerating).toBe(false);
  });

  test('complete() clears isGenerating', () => {
    const ctrl = new GenerationController();
    ctrl.start();
    ctrl.complete();
    expect(ctrl.isGenerating).toBe(false);
  });

  test('cancel() is safe to call when not generating', () => {
    const ctrl = new GenerationController();
    expect(() => ctrl.cancel()).not.toThrow();
  });

  test('start() replaces previous controller', () => {
    const ctrl = new GenerationController();
    const sig1 = ctrl.start();
    const sig2 = ctrl.start();
    expect(sig1).not.toBe(sig2);
    expect(sig1.aborted).toBe(true);
  });
});
