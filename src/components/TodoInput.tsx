import {useState} from 'react';
import { useTodoStore } from '../store/todoStore';

export function TodoInput() {
    const [text, setText] = useState('');
    const addTodo = useTodoStore(s => s.addTodo);

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!text.trim()) return;
        addTodo(text.trim());
        setText('');
    }

    return (
        <form onSubmit={onSubmit} style={{ display: 'flex', gap: '10px' }}>
            <input
                value={text}
                onChange={e => setText(e.target.value)}
                placeholder="输入待办后回车"
                style={{ flex: 1, padding: '10px' }}
            />
            <button type="submit" style={{ padding: '10px 20px' }}>
                添加
            </button>
        </form>
    )
}