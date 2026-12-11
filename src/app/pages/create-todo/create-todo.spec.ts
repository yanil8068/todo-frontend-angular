import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { TodoService } from '../../services/todo.service';
import { CreateTodoComponent } from './create-todo';

describe('CreateTodoComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CreateTodoComponent],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('creates a todo with default pending status when valid form is submitted', async () => {
    const fixture = TestBed.createComponent(CreateTodoComponent);
    const service = TestBed.inject(TodoService);
    httpMock.expectOne('http://127.0.0.1:8000/todos').flush([]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const titleInput = compiled.querySelector('#todo-title') as HTMLInputElement;
    const descInput = compiled.querySelector('#todo-description') as HTMLTextAreaElement;
    const form = compiled.querySelector('form') as HTMLFormElement;

    titleInput.value = 'Practice Angular routing';
    titleInput.dispatchEvent(new Event('input'));
    descInput.value = 'Two page app with FastAPI';
    descInput.dispatchEvent(new Event('input'));
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const postReq = httpMock.expectOne('http://127.0.0.1:8000/todos');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      title: 'Practice Angular routing',
      description: 'Two page app with FastAPI',
      priority: 'medium',
      status: 'pending',
    });
    postReq.flush({
      id: 'todo-1',
      title: 'Practice Angular routing',
      description: 'Two page app with FastAPI',
      priority: 'medium',
      status: 'pending',
      completed: false,
      createdAt: '2026-12-11T12:00:00Z',
      updatedAt: '2026-12-11T12:00:00Z',
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(service.totalCount()).toBe(1);
    expect(compiled.textContent).toContain('Added "Practice Angular routing"');
  });

  it('does not create a todo when title is blank', () => {
    const fixture = TestBed.createComponent(CreateTodoComponent);
    const service = TestBed.inject(TodoService);
    httpMock.expectOne('http://127.0.0.1:8000/todos').flush([]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const form = compiled.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(service.totalCount()).toBe(0);
    expect(compiled.textContent).toContain('Please enter a todo title.');
  });
});
