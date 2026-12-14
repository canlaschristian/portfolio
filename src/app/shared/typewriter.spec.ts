import { Segment, segmentsLength, sliceSegments } from './typewriter';

describe('sliceSegments', () => {
  const segments: Segment[] = [
    { text: 'var', tone: 'kw' },
    { text: ' me = ' },
    { text: 'new', tone: 'kw' },
  ];

  it('returns nothing before typing starts', () => {
    expect(sliceSegments(segments, 0)).toEqual([]);
  });

  it('cuts the segment the cursor is inside and drops the ones after it', () => {
    expect(sliceSegments(segments, 5)).toEqual([{ text: 'var', tone: 'kw' }, { text: ' m' }]);
  });

  it('does not emit an empty segment when the cursor sits on a boundary', () => {
    expect(sliceSegments(segments, 3)).toEqual([{ text: 'var', tone: 'kw' }]);
  });

  it('returns every segment once the count passes the end', () => {
    expect(sliceSegments(segments, 99)).toEqual([
      { text: 'var', tone: 'kw' },
      { text: ' me = ' },
      { text: 'new', tone: 'kw' },
    ]);
  });
});

describe('segmentsLength', () => {
  it('counts the characters across all segments', () => {
    expect(segmentsLength([{ text: 'var', tone: 'kw' }, { text: ' me = ' }])).toBe(9);
  });
});
