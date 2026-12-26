import { TestBed } from '@angular/core/testing';
import { StandIn } from './stand-in';

describe('StandIn', () => {
  let standIn: StandIn;

  beforeEach(() => (standIn = TestBed.inject(StandIn)));

  it('is not fetched before somebody needs it', () => {
    expect(standIn.isWanted()).toBe(false);
  });

  it('is on the screen as soon as it has been fetched', () => {
    standIn.show();
    expect(standIn.isWanted()).toBe(true);
    expect(standIn.isShown()).toBe(false);

    standIn.arrived();

    expect(standIn.isShown()).toBe(true);
  });

  it('is not needed while the live jeepney is on the screen', () => {
    document.documentElement.className = 'ready';

    standIn.show();

    expect(standIn.isWanted()).toBe(false);
  });

  it('stays out of sight if the live jeepney was faster', () => {
    standIn.show();
    document.documentElement.className = 'ready';

    standIn.arrived();

    expect(standIn.isShown()).toBe(false);
  });

  it('is there when it is needed later, in a window that has become too low for the ride', () => {
    standIn.show();
    document.documentElement.className = 'ready';
    standIn.arrived();

    document.documentElement.className = 'ready flat';
    standIn.show();

    expect(standIn.isShown()).toBe(true);
  });
});
