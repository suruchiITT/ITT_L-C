import { baseApi, changes } from './baseApi';
import type { BudgetCategory, BudgetSummary, Expense, Task, TaskStatus } from './types';

type InEvent<TInput = object> = { eventId: string } & TInput;

export interface Allocation {
  category: BudgetCategory;
  amount: number;
}

export interface TaskInput {
  title: string;
  description?: string;
  assigneeId?: string | null;
  priority: string;
  startDate?: string | null;
  dueDate: string;
  isMilestone: boolean;
  dependencies: string[];
  status?: TaskStatus;
}

/** Budget, expenses and tasks. */
export const planningApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getBudget: build.query<BudgetSummary, string>({ query: (eventId) => `/events/${eventId}/budget/summary`, providesTags: ['Budget'] }),
    saveBudget: build.mutation<BudgetSummary, InEvent<{ totalBudget: number; allocations: Allocation[] }>>({
      query: ({ eventId, ...body }) => ({ url: `/events/${eventId}/budget`, method: 'POST', body }), invalidatesTags: changes('Budget', 'Event'),
    }),
    suggestBudget: build.query<(Allocation & { percentage: number })[], InEvent<{ totalBudget: number }>>({
      query: ({ eventId, totalBudget }) => ({ url: `/events/${eventId}/budget/suggestions`, params: { totalBudget } }),
    }),
    downloadBudget: build.mutation<string, InEvent<{ format: 'pdf' | 'csv' }>>({
      query: ({ eventId, format }) => ({
        url: `/events/${eventId}/budget/export`, params: { format },
        responseHandler: async (response) => (response.ok ? URL.createObjectURL(await response.blob()) : response.json()),
      }),
    }),
    listExpenses: build.query<Expense[], string>({ query: (eventId) => `/events/${eventId}/expenses`, providesTags: ['Budget'] }),
    logExpense: build.mutation<Expense, InEvent<{ expense: object }>>({
      query: ({ eventId, expense }) => ({ url: `/events/${eventId}/expenses`, method: 'POST', body: expense }), invalidatesTags: changes('Budget'),
    }),
    deleteExpense: build.mutation<unknown, InEvent<{ expenseId: string }>>({
      query: ({ eventId, expenseId }) => ({ url: `/events/${eventId}/expenses/${expenseId}`, method: 'DELETE' }), invalidatesTags: changes('Budget'),
    }),
    listTasks: build.query<Task[], string>({ query: (eventId) => `/events/${eventId}/tasks`, providesTags: ['Task'] }),
    listTimeline: build.query<(Task & { startDate: string })[], string>({
      query: (eventId) => `/events/${eventId}/tasks?view=timeline`, providesTags: ['Task'],
    }),
    saveTask: build.mutation<Task, InEvent<{ taskId?: string; details: Partial<TaskInput> }>>({
      query: ({ eventId, taskId, details }) => ({
        url: `/events/${eventId}/tasks${taskId ? `/${taskId}` : ''}`, method: taskId ? 'PUT' : 'POST', body: details,
      }),
      invalidatesTags: changes('Task'),
    }),
    deleteTask: build.mutation<unknown, InEvent<{ taskId: string }>>({
      query: ({ eventId, taskId }) => ({ url: `/events/${eventId}/tasks/${taskId}`, method: 'DELETE' }), invalidatesTags: changes('Task'),
    }),
    listMyTasks: build.query<Task[], void>({ query: () => '/tasks/assigned', providesTags: ['Task'] }),
    updateMyTask: build.mutation<Task, { taskId: string; status: TaskStatus }>({
      query: ({ taskId, status }) => ({ url: `/tasks/${taskId}/status`, method: 'PUT', body: { status } }), invalidatesTags: changes('Task'),
    }),
  }),
});

export const {
  useGetBudgetQuery, useSaveBudgetMutation, useLazySuggestBudgetQuery, useDownloadBudgetMutation, useListExpensesQuery,
  useLogExpenseMutation, useDeleteExpenseMutation, useListTasksQuery, useListTimelineQuery, useSaveTaskMutation,
  useDeleteTaskMutation, useListMyTasksQuery, useUpdateMyTaskMutation,
} = planningApi;
