import { BONES, JOINTS } from './body';

describe('the body', () => {
  it('has a joint for every bone', () => {
    for (const joints of [JOINTS.man, JOINTS.woman]) {
      expect(Object.keys(joints).sort()).toEqual([...BONES].sort());
    }
  });
});
