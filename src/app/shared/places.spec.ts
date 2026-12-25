import { HALTS, SECTIONS, firstHalt, nearestHalt, outOfChange, placeIn, placeOf } from './places';

const JOBS = SECTIONS.indexOf('experience');
const PROJECTS = SECTIONS.indexOf('projects');

describe('places', () => {
  describe('where a link leads', () => {
    it('is always a finished picture', () => {
      const jobs = ['job-1', 'job-2', 'job-3', 'job-4', 'job-5'];
      const ids = [...SECTIONS, ...jobs, 'project-1', 'project-2', 'project-3'];

      for (const id of ids) {
        const [section, through, change] = placeOf(id, true);
        expect(HALTS[section]).toContain(through);
        expect(change).toBe(0);
      }
    });

    it('is the section with that name', () => {
      expect(SECTIONS.map((id) => placeOf(id, false)[0])).toEqual([0, 1, 2, 3, 4, 5]);
    });

    it('is the job with that number', () => {
      expect(placeOf('job-1', true)).toEqual([JOBS, HALTS[JOBS][1], 0]);
      expect(placeOf('job-5', true)).toEqual([JOBS, HALTS[JOBS][5], 0]);
    });

    it('is the project with that number', () => {
      expect(placeOf('project-1', true)).toEqual([PROJECTS, HALTS[PROJECTS][1], 0]);
      expect(placeOf('project-3', false)).toEqual([PROJECTS, HALTS[PROJECTS][3], 0]);
    });

    it('is the first screen if there is no such place', () => {
      expect(placeOf('about', true)).toEqual([0, 0, 0]);
      expect(placeOf('job-6', true)).toEqual([0, 0, 0]);
      expect(placeOf('project-4', true)).toEqual([0, 0, 0]);
    });

    it('is the first job at once where the opening line stands beside it', () => {
      expect(placeOf('experience', true)[1]).toBe(HALTS[JOBS][firstHalt(JOBS, true)]);
      expect(firstHalt(JOBS, true)).toBe(1);
      expect(firstHalt(JOBS, false)).toBe(0);
    });
  });

  it('knows the finished picture that is nearest', () => {
    expect(nearestHalt(1, 0)).toBe(0);
    expect(nearestHalt(1, 0.4)).toBe(1);
    expect(nearestHalt(1, 0.9)).toBe(2);
  });

  describe('between two sections', () => {
    it('goes back to the end of the first one before half way', () => {
      expect(outOfChange([1, 1, 0.3])).toEqual([1, 1, 0]);
    });

    it('goes on to the beginning of the next one after half way', () => {
      expect(outOfChange([1, 1, 0.7])).toEqual([2, HALTS[2][0], 0]);
    });

    it('leaves any other place as it is', () => {
      expect(outOfChange([3, 0.4, 0])).toEqual([3, 0.4, 0]);
    });
  });

  it('finds the place in the state of the history, and nothing in any other state', () => {
    expect(placeIn({ place: [3, 0.5, 0] })).toEqual([3, 0.5, 0]);

    for (const state of [null, 7, {}, { place: 'top' }, { place: [1, 0] }, { place: [9, 0, 0] }]) {
      expect(placeIn(state)).toBeNull();
    }
    expect(placeIn({ place: [1, 'a', 0] })).toBeNull();
  });
});
