import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PsychicsComponent } from './psychics.component';

describe('PsychicsComponent', () => {
  let component: PsychicsComponent;
  let fixture: ComponentFixture<PsychicsComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [PsychicsComponent]
    });
    fixture = TestBed.createComponent(PsychicsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
