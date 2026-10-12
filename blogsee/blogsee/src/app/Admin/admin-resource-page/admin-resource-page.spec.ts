import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdminResourcePageComponent } from './admin-resource-page';

describe('AdminResourcePageComponent', () => {
  let component: AdminResourcePageComponent;
  let fixture: ComponentFixture<AdminResourcePageComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminResourcePageComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminResourcePageComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
