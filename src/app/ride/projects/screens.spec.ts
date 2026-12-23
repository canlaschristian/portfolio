import { PROJECTS } from '../../content/projects';
import { SCREENS } from './screens';

describe('SCREENS', () => {
  it('has a picture for every project', () => {
    expect(SCREENS).toHaveLength(PROJECTS.length);
  });
});
