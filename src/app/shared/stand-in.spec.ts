import { TestBed } from '@angular/core/testing';
import { StandIn } from './stand-in';

describe('StandIn', () => {
  let standIn: StandIn;

  beforeEach(() => (standIn = TestBed.inject(StandIn)));

  it('is not fetched before somebody needs it', () => {
    expect(standIn.isWanted()).toBe(false);
  });

  it('keeps whoever asked for it waiting until it is on the screen', async () => {
    const seen = vi.fn();
    const shown = standIn.show().then(seen);
    expect(standIn.isWanted()).toBe(true);
    await Promise.resolve();
    expect(seen).not.toHaveBeenCalled();

    standIn.arrived();
    await shown;

    expect(standIn.isShown()).toBe(true);
  });

  it('is not needed while the live jeepney is on the screen', async () => {
    document.documentElement.className = 'ready';

    await standIn.show();

    expect(standIn.isWanted()).toBe(false);
  });

  it('stays out of sight if the live jeepney was faster', () => {
    void standIn.show();
    document.documentElement.className = 'ready';

    standIn.arrived();

    expect(standIn.isShown()).toBe(false);
  });

  it('is there when it is needed later, in a window that has become too low for the ride', async () => {
    void standIn.show();
    document.documentElement.className = 'ready';
    standIn.arrived();

    document.documentElement.className = 'ready flat';
    await standIn.show();

    expect(standIn.isShown()).toBe(true);
  });
});
