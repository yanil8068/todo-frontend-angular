import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { TodoService } from '../../services/todo.service';
import { ManageTodosComponent } from './manage-todos';

describe('ManageTodosComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ManageTodosComponent],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('updates status, edits, and deletes a todo from the list', async () => {
    const fixture = TestBed.createComponent(ManageTodosComponent);
    const service = TestBed.inject(TodoService);

    httpMock.expectOne('http://127.0.0.1:8000/todos').flush([
      {
        id: 'todo-1',
        title: 'Original Todo',
        description: 'Initial notes',
        priority: 'low',
        status: 'pending',
        completed: false,
        createdAt: '2026-12-11T12:00:00Z',
        updatedAt: '2026-12-11T12:00:00Z',
      },
      {
        id: 'todo-2',
        title: 'Finished Todo',
        description: '',
        priority: 'medium',
        status: 'completed',
        completed: true,
        createdAt: '2026-12-11T11:00:00Z',
        updatedAt: '2026-12-11T11:30:00Z',
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Original Todo');
    expect(compiled.textContent).toContain('Completed (1)');

    // Update status via inline status dropdown
    const statusSelect = compiled.querySelector('#status-select-todo-1') as HTMLSelectElement;
    statusSelect.value = 'inprogress';
    statusSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const statusReq = httpMock.expectOne('http://127.0.0.1:8000/todos/todo-1');
    expect(statusReq.request.method).toBe('PATCH');
    expect(statusReq.request.body).toEqual({ status: 'inprogress' });
    statusReq.flush({
      id: 'todo-1',
      title: 'Original Todo',
      description: 'Initial notes',
      priority: 'low',
      status: 'inprogress',
      completed: false,
      createdAt: '2026-12-11T12:00:00Z',
      updatedAt: '2026-12-11T12:02:00Z',
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(service.inProgressCount()).toBe(1);

    // Edit title
    const editButton = Array.from(compiled.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Edit',
    );
    editButton?.click();
    fixture.detectChanges();

    const editTitleInput = compiled.querySelector('#edit-title-todo-1') as HTMLInputElement;
    editTitleInput.value = 'Updated Todo';
    editTitleInput.dispatchEvent(new Event('input'));
    const editForm = compiled.querySelector('form') as HTMLFormElement;
    editForm.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const patchReq = httpMock.expectOne('http://127.0.0.1:8000/todos/todo-1');
    expect(patchReq.request.method).toBe('PATCH');
    patchReq.flush({
      id: 'todo-1',
      title: 'Updated Todo',
      description: 'Initial notes',
      priority: 'low',
      status: 'inprogress',
      completed: false,
      createdAt: '2026-12-11T12:00:00Z',
      updatedAt: '2026-12-11T12:05:00Z',
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(service.todos()[0].title).toBe('Updated Todo');
    expect(compiled.textContent).toContain('Updated Todo');

    // Delete todo-1
    const deleteButton = Array.from(compiled.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === 'Delete',
    );
    deleteButton?.click();
    fixture.detectChanges();

    const deleteReq = httpMock.expectOne('http://127.0.0.1:8000/todos/todo-1');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);

    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(service.totalCount()).toBe(1);
    expect(compiled.textContent).toContain('Finished Todo');
  });
});
