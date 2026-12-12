import { create } from "zustand";

import {http} from '../api/http';

export type Filter = "all" | "active" | "done";

export interface Todo {
    id: number;
    text: string;
    done: boolean;
}
interface TodoState {
    todos: Todo[];
    filter: Filter;
    loading: boolean;
    error: string | null;
    stale: boolean;
    source: string;
    addTodo: (text: string) => void;
    toggleTodo: (id: number) => void;
    removeTodo: (id: number) => void;
    setFilter: (f: Filter) => void;
    fetchTodos: () => Promise<void>;
}

export const useTodoStore = create<TodoState>((set) => ({
    todos: [],
    filter: 'all',
    loading: false,
    error: null,
    stale: false,
    source: '',

    addTodo: (text) =>
        set((s) => ({
            todos: [...s.todos, { id: Date.now(), text, done: false }],
        })),

    toggleTodo: id => 
        set(s => ({
            todos: s.todos.map(t => (t.id === id ? {...t, done: !t.done} : t)),
        })),

    removeTodo: id => 
        set(s => ({ todos: s.todos.filter(t => t.id !== id) })),
    
    setFilter: filter => set({ filter }),
    // 异步 action 直接写在 store 里，和 Pinia 的 action 体感一致
    fetchTodos: async () => {
        set({ loading: true, error: null });
        try {
            const {data: res} = await http.get('/todos');
            const data = res.data;
            set({ 
                todos: data.items, 
                stale: !!data.stale,
                source: data.source || '',
                loading: false,
            });
        } catch {
            set({ error: '加载失败，请检查网络', loading: false });
        }
    }
}));