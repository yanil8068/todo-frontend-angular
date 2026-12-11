export type TodoPriority = 'low' | 'medium' | 'high';
export type TodoStatus = 'pending' | 'inprogress' | 'completed';

export interface Todo {
  id: string;
  title: string;
  description: string;
  priority: TodoPriority;
  status: TodoStatus;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTodoInput {
  title: string;
  description: string;
  priority: TodoPriority;
  status: TodoStatus;
}

export interface UpdateTodoInput {
  title: string;
  description: string;
  priority: TodoPriority;
  status: TodoStatus;
}
