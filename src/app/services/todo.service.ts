import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { CreateTodoInput, Todo, TodoStatus, UpdateTodoInput } from '../models/todo.model';

export const TODO_API_URL = new InjectionToken<string>('TODO_API_URL', {
  providedIn: 'root',
  factory: () => environment.backend_uri,
});

@Injectable({
  providedIn: 'root',
})
export class TodoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(TODO_API_URL);

  private readonly todosSignal = signal<Todo[]>([]);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly todos = this.todosSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  readonly totalCount = computed(() => this.todosSignal().length);
  readonly pendingCount = computed(
    () => this.todosSignal().filter((todo) => todo.status === 'pending').length,
  );
  readonly inProgressCount = computed(
    () => this.todosSignal().filter((todo) => todo.status === 'inprogress').length,
  );
  readonly completedCount = computed(
    () => this.todosSignal().filter((todo) => todo.status === 'completed').length,
  );
  readonly activeCount = computed(
    () => this.todosSignal().filter((todo) => todo.status !== 'completed').length,
  );

  constructor() {
    void this.loadTodos();
  }

  async loadTodos(): Promise<void> {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const todos = await firstValueFrom(
        this.http.get<Todo[]>(`${this.apiUrl}/todos`),
      );
      this.todosSignal.set(todos);
    } catch (err) {
      this.errorSignal.set(this.formatError(err, 'Failed to load todos from the backend.'));
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async addTodo(input: CreateTodoInput): Promise<Todo> {
    this.errorSignal.set(null);
    try {
      const created = await firstValueFrom(
        this.http.post<Todo>(`${this.apiUrl}/todos`, {
          title: input.title.trim(),
          description: input.description.trim(),
          priority: input.priority,
          status: input.status,
        }),
      );
      this.todosSignal.update((current) => [created, ...current]);
      return created;
    } catch (err) {
      const message = this.formatError(err, 'Failed to create todo.');
      this.errorSignal.set(message);
      throw new Error(message);
    }
  }

  async updateTodo(id: string, changes: UpdateTodoInput): Promise<Todo> {
    this.errorSignal.set(null);
    try {
      const updated = await firstValueFrom(
        this.http.patch<Todo>(`${this.apiUrl}/todos/${id}`, {
          title: changes.title.trim(),
          description: changes.description.trim(),
          priority: changes.priority,
          status: changes.status,
        }),
      );
      this.todosSignal.update((current) =>
        current.map((todo) => (todo.id === id ? updated : todo)),
      );
      return updated;
    } catch (err) {
      const message = this.formatError(err, 'Failed to update todo.');
      this.errorSignal.set(message);
      throw new Error(message);
    }
  }

  async updateStatus(id: string, status: TodoStatus): Promise<void> {
    this.errorSignal.set(null);
    try {
      const updated = await firstValueFrom(
        this.http.patch<Todo>(`${this.apiUrl}/todos/${id}`, { status }),
      );
      this.todosSignal.update((current) =>
        current.map((todo) => (todo.id === id ? updated : todo)),
      );
    } catch (err) {
      this.errorSignal.set(this.formatError(err, 'Failed to update todo status.'));
    }
  }

  async toggleTodo(id: string): Promise<void> {
    const existing = this.todosSignal().find((todo) => todo.id === id);
    if (!existing) {
      return;
    }

    const nextStatus: TodoStatus =
      existing.status === 'completed' ? 'pending' : 'completed';
    await this.updateStatus(id, nextStatus);
  }

  async deleteTodo(id: string): Promise<void> {
    this.errorSignal.set(null);
    try {
      await firstValueFrom(this.http.delete<void>(`${this.apiUrl}/todos/${id}`));
      this.todosSignal.update((current) => current.filter((todo) => todo.id !== id));
    } catch (err) {
      this.errorSignal.set(this.formatError(err, 'Failed to delete todo.'));
    }
  }

  async clearCompleted(): Promise<void> {
    const completedIds = this.todosSignal()
      .filter((todo) => todo.status === 'completed')
      .map((todo) => todo.id);

    if (completedIds.length === 0) {
      return;
    }

    this.errorSignal.set(null);
    try {
      await Promise.all(
        completedIds.map((id) =>
          firstValueFrom(this.http.delete<void>(`${this.apiUrl}/todos/${id}`)),
        ),
      );
      const deletedSet = new Set(completedIds);
      this.todosSignal.update((current) =>
        current.filter((todo) => !deletedSet.has(todo.id)),
      );
    } catch (err) {
      this.errorSignal.set(this.formatError(err, 'Failed to clear completed todos.'));
    }
  }

  private formatError(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return `Cannot connect to backend at ${this.apiUrl}. Make sure uvicorn is running.`;
      }
      if (typeof err.error?.detail === 'string') {
        return err.error.detail;
      }
    }
    return fallback;
  }
}
