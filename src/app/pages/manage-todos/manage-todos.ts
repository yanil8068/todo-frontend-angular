import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Todo, TodoPriority, TodoStatus } from '../../models/todo.model';
import { TodoService } from '../../services/todo.service';
import { nonBlankValidator } from '../../validators/non-blank.validator';

type TodoFilter = 'all' | TodoStatus;

@Component({
  selector: 'app-manage-todos',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, NgTemplateOutlet],
  templateUrl: './manage-todos.html',
})
export class ManageTodosComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly todoService = inject(TodoService);

  protected readonly statuses: { value: TodoStatus; label: string }[] = [
    { value: 'pending', label: 'Pending' },
    { value: 'inprogress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
  ];

  protected readonly filter = signal<TodoFilter>('all');
  protected readonly editingId = signal<string | null>(null);
  protected readonly busyId = signal<string | null>(null);
  protected readonly editError = signal<string | null>(null);

  protected readonly editForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(120), nonBlankValidator]],
    description: ['', [Validators.maxLength(500)]],
    priority: ['medium' as TodoPriority, [Validators.required]],
    status: ['pending' as TodoStatus, [Validators.required]],
  });

  protected readonly activeTodos = computed(() =>
    this.todoService.todos().filter((todo) => todo.status !== 'completed'),
  );

  protected readonly completedTodos = computed(() =>
    this.todoService.todos().filter((todo) => todo.status === 'completed'),
  );

  protected readonly filteredTodos = computed(() => {
    const currentFilter = this.filter();
    const todos = this.todoService.todos();

    if (currentFilter === 'all') {
      return todos;
    }
    return todos.filter((todo) => todo.status === currentFilter);
  });

  protected setFilter(next: TodoFilter): void {
    this.filter.set(next);
  }

  protected startEdit(todo: Todo): void {
    this.editingId.set(todo.id);
    this.editError.set(null);
    this.editForm.reset({
      title: todo.title,
      description: todo.description,
      priority: todo.priority,
      status: todo.status,
    });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.editError.set(null);
  }

  protected async saveEdit(id: string): Promise<void> {
    if (this.editForm.invalid || this.busyId() === id) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.busyId.set(id);
    this.editError.set(null);
    try {
      const { title, description, priority, status } = this.editForm.getRawValue();
      await this.todoService.updateTodo(id, {
        title,
        description,
        priority,
        status,
      });
      this.editingId.set(null);
    } catch (err) {
      this.editError.set(
        err instanceof Error ? err.message : 'Failed to save changes.',
      );
    } finally {
      this.busyId.set(null);
    }
  }

  protected async changeStatus(id: string, nextStatus: string): Promise<void> {
    if (
      this.busyId() === id ||
      (nextStatus !== 'pending' && nextStatus !== 'inprogress' && nextStatus !== 'completed')
    ) {
      return;
    }

    this.busyId.set(id);
    try {
      await this.todoService.updateStatus(id, nextStatus);
    } finally {
      this.busyId.set(null);
    }
  }

  protected async toggleTodo(id: string): Promise<void> {
    if (this.busyId() === id) {
      return;
    }
    this.busyId.set(id);
    try {
      await this.todoService.toggleTodo(id);
    } finally {
      this.busyId.set(null);
    }
  }

  protected async deleteTodo(id: string): Promise<void> {
    if (this.busyId() === id) {
      return;
    }
    this.busyId.set(id);
    try {
      await this.todoService.deleteTodo(id);
      if (this.editingId() === id) {
        this.cancelEdit();
      }
    } finally {
      this.busyId.set(null);
    }
  }

  protected async clearCompleted(): Promise<void> {
    await this.todoService.clearCompleted();
  }

  protected async reload(): Promise<void> {
    await this.todoService.loadTodos();
  }

  protected statusLabel(status: TodoStatus): string {
    switch (status) {
      case 'pending':
        return 'Pending';
      case 'inprogress':
        return 'In Progress';
      case 'completed':
        return 'Completed';
    }
  }

  protected statusBadgeClass(status: TodoStatus): string {
    switch (status) {
      case 'pending':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'inprogress':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'completed':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  }

  protected priorityBadgeClass(priority: TodoPriority): string {
    switch (priority) {
      case 'high':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'low':
        return 'bg-sky-50 text-sky-700 border-sky-200';
    }
  }
}
