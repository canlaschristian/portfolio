import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WORDING } from '../../ride/jeepney/wording';
import { Boarding } from './boarding';

describe('Boarding', () => {
  let fixture: ComponentFixture<Boarding>;
  let stop: HTMLElement;

  const seats = () =>
    [...stop.querySelectorAll('.passenger')].map(({ classList }) => classList.contains('in'));

  async function letIn(passengers: number): Promise<void> {
    fixture.componentRef.setInput('onBoard', passengers);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(Boarding);
    stop = fixture.nativeElement;
    await letIn(0);
  });

  it('has five passengers, who all wait at first', () => {
    expect(seats()).toEqual([false, false, false, false, false]);
  });

  it('lets them in one by one, from the front of the line', async () => {
    await letIn(1);
    expect(seats()).toEqual([true, false, false, false, false]);

    await letIn(3);
    expect(seats()).toEqual([true, true, true, false, false]);

    await letIn(5);
    expect(seats()).toEqual([true, true, true, true, true]);
  });

  it('has the same words on its sign as the live jeepney, which takes its place', () => {
    const words = [...stop.querySelectorAll('.sign text')].map(({ textContent }) => textContent);

    expect(words.map((word) => word!.toUpperCase())).toEqual([...WORDING.stops]);
  });
});
