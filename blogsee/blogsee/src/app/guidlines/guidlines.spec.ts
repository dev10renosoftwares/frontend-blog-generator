import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Guidlines } from './guidlines';

describe('Guidlines', () => {
  let component: Guidlines;
  let fixture: ComponentFixture<Guidlines>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Guidlines],
    }).compileComponents();

    fixture = TestBed.createComponent(Guidlines);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
