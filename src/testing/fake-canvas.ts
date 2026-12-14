/**
 * Stand-in for the 2D drawing context, which jsdom does not implement.
 * It records how many frames were drawn and how many dots were lit in the latest one,
 * going by how DotGrid draws: it wipes the canvas once per frame, batches resting
 * dots into paths and draws each lit dot as a circle of its own.
 */
export function fakeCanvasContext() {
  return {
    frames: 0,
    lit: 0,
    fillStyle: '',
    setTransform(): void {},
    clearRect(): void {
      this.frames++;
      this.lit = 0;
    },
    fill(): void {},
    beginPath(): void {},
    arc(): void {
      this.lit++;
    },
  };
}

export type FakeCanvasContext = ReturnType<typeof fakeCanvasContext>;

/**
 * Makes every canvas hand out one fake context, and returns it.
 * Undo with `vi.restoreAllMocks()` and `vi.unstubAllGlobals()` after the test.
 */
export function useFakeCanvas(): FakeCanvasContext {
  const context = fakeCanvasContext();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as never);
  vi.stubGlobal(
    'Path2D',
    class {
      rect(): void {}
    },
  );
  return context;
}
