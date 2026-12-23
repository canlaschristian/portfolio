import { CanvasTexture, Group, Texture } from 'three';
import { addChassis } from './chassis';
import { jeepneyMaterials } from './materials';

describe('addChassis', () => {
  it('hands over the wheels in the order that the steering relies on', () => {
    const canvas = document.createElement('canvas');
    const materials = jeepneyMaterials(new Texture(), {
      normal: new CanvasTexture(canvas),
      tone: new CanvasTexture(canvas),
      shade: canvas,
    });

    const wheels = addChassis(new Group(), materials);

    const places = wheels.map(({ position: { x, z } }) => [
      x > 0 ? 'front' : 'rear',
      z > 0 ? 'right' : 'left',
    ]);
    expect(places).toEqual([
      ['front', 'right'],
      ['front', 'left'],
      ['rear', 'right'],
      ['rear', 'left'],
    ]);
  });
});
