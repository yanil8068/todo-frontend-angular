import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TodoPriority, TodoStatus } from '../../models/todo.model';
import { TodoService } from '../../services/todo.service';
import { nonBlankValidator } from '../../validators/non-blank.validator';

@Component({
  selector: 'app-create-todo',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './create-todo.html',
})
export class CreateTodoComponent {
  private readonly fb = inject(FormBuilder);
  protected readonly todoService = inject(TodoService);

  protected readonly priorities: { value: TodoPriority; label: string }[] = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
  ];

  protected readonly statuses: { value: TodoStatus; label: string }[] = [
    { value: 'pending', label: 'Pending' },
    { value: 'inprogress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
  ];

  protected readonly lastCreatedTitle = signal<string | null>(null);
  protected readonly submitting = signal(false);
  protected readonly submitError = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(120), nonBlankValidator]],
    description: ['', [Validators.maxLength(500)]],
    priority: ['medium' as TodoPriority, [Validators.required]],
    status: ['pending' as TodoStatus, [Validators.required]],
  });

  protected get titleControl() {
    return this.form.controls.title;
  }

  protected async onSubmit(): Promise<void> {
    if (this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);
    try {
      const { title, description, priority, status } = this.form.getRawValue();
      const created = await this.todoService.addTodo({
        title,
        description,
        priority,
        status,
      });
      this.lastCreatedTitle.set(created.title);

      this.form.reset({
        title: '',
        description: '',
        priority: 'medium',
        status: 'pending',
      });
    } catch (err) {
      this.submitError.set(
        err instanceof Error ? err.message : 'Failed to create todo.',
      );
    } finally {
      this.submitting.set(false);
    }
  }

  protected dismissBanner(): void {
    this.lastCreatedTitle.set(null);
  }
}
