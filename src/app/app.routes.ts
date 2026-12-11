import { Routes } from '@angular/router';
import { CreateTodoComponent } from './pages/create-todo/create-todo';
import { ManageTodosComponent } from './pages/manage-todos/manage-todos';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'create',
  },
  {
    path: 'create',
    component: CreateTodoComponent,
    title: 'Create Todo · Practice Todo App',
  },
  {
    path: 'todos',
    component: ManageTodosComponent,
    title: 'Manage Todos · Practice Todo App',
  },
  {
    path: '**',
    redirectTo: 'create',
  },
];
