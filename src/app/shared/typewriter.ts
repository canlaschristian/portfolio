/** A run of text that shares one colour, e.g. a keyword in the code snippet. */
export interface Segment {
  readonly text: string;
  /** CSS class that colours the run; plain text when omitted. */
  readonly tone?: string;
}

export function segmentsLength(segments: readonly Segment[]): number {
  return segments.reduce((total, segment) => total + segment.text.length, 0);
}

/** The first `count` characters of `segments`, as if typed up to that point. */
export function sliceSegments(segments: readonly Segment[], count: number): Segment[] {
  const typed: Segment[] = [];
  let remaining = count;
  for (const segment of segments) {
    if (remaining <= 0) {
      break;
    }
    typed.push({ ...segment, text: segment.text.slice(0, remaining) });
    remaining -= segment.text.length;
  }
  return typed;
}
