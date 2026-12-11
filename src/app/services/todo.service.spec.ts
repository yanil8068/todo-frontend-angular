import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Todo } from '../models/todo.model';
import { TodoService } from './todo.service';

describe('TodoService', () => {
  let service: TodoService;
  let httpMock: HttpTestingController;

  const sampleTodo: Todo = {
    id: 'abc-123',
    title: 'Learn Angular Signals',
    description: 'Read official guide',
    priority: 'high',
    status: 'pending',
    completed: false,
    createdAt: '2026-12-11T12:00:00Z',
    updatedAt: '2026-12-11T12:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TodoService);
    httpMock = TestBed.inject(HttpTestingController);

    httpMock.expectOne('http://127.0.0.1:8000/todos').flush([]);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('adds, updates, changes status, toggles, and deletes todos via API', async () => {
    const addPromise = service.addTodo({
      title: '  Learn Angular Signals  ',
      description: '  Read official guide  ',
      priority: 'high',
      status: 'pending',
    });

    const postReq = httpMock.expectOne('http://127.0.0.1:8000/todos');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toEqual({
      title: 'Learn Angular Signals',
      description: 'Read official guide',
      priority: 'high',
      status: 'pending',
    });
    postReq.flush(sampleTodo);
    await addPromise;

    expect(service.totalCount()).toBe(1);
    expect(service.pendingCount()).toBe(1);

    const statusPromise = service.updateStatus('abc-123', 'inprogress');
    const statusReq = httpMock.expectOne('http://127.0.0.1:8000/todos/abc-123');
    expect(statusReq.request.method).toBe('PATCH');
    expect(statusReq.request.body).toEqual({ status: 'inprogress' });
    statusReq.flush({ ...sampleTodo, status: 'inprogress' });
    await statusPromise;

    expect(service.inProgressCount()).toBe(1);
    expect(service.pendingCount()).toBe(0);

    const updatePromise = service.updateTodo('abc-123', {
      title: 'Master Angular Signals',
      description: 'Build a todo app',
      priority: 'medium',
      status: 'inprogress',
    });
    const patchEditReq = httpMock.expectOne('http://127.0.0.1:8000/todos/abc-123');
    expect(patchEditReq.request.method).toBe('PATCH');
    patchEditReq.flush({
      ...sampleTodo,
      title: 'Master Angular Signals',
      description: 'Build a todo app',
      priority: 'medium',
      status: 'inprogress',
    });
    await updatePromise;

    expect(service.todos()[0].title).toBe('Master Angular Signals');

    const togglePromise = service.toggleTodo('abc-123');
    const toggleReq = httpMock.expectOne('http://127.0.0.1:8000/todos/abc-123');
    expect(toggleReq.request.method).toBe('PATCH');
    expect(toggleReq.request.body).toEqual({ status: 'completed' });
    toggleReq.flush({
      ...sampleTodo,
      title: 'Master Angular Signals',
      status: 'completed',
      completed: true,
    });
    await togglePromise;

    expect(service.completedCount()).toBe(1);

    const deletePromise = service.deleteTodo('abc-123');
    const deleteReq = httpMock.expectOne('http://127.0.0.1:8000/todos/abc-123');
    expect(deleteReq.request.method).toBe('DELETE');
    deleteReq.flush(null);
    await deletePromise;

    expect(service.totalCount()).toBe(0);
  });
});
