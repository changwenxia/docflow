import {useTodoStore} from '../store/todoStore';

export function TodoList() {
    const todos = useTodoStore(s => s.todos);
    const filter = useTodoStore(s => s.filter);
    const toggleTodo = useTodoStore(s => s.toggleTodo);
    const removeTodo = useTodoStore(s => s.removeTodo);

    const visible = todos.filter(t => 
        filter === 'all' ? true : filter === 'active' ? !t.done : t.done
    );

    if (visible.length === 0) {
        return <p style={{ color: '#888'}}>暂无数据</p>;
    } 
    return (
        <ul style={{ listStyle: 'none', padding: 0}}>
            {visible.map(t => (
                <li
                    key={t.id}
                    style={{display:'flex', alignItems: 'center', gap: 8, padding: '6px 0' }}
                >
                    <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() => toggleTodo(t.id)}
                    />
                    <span
                        style={{
                            flex: 1,
                            textDecoration: t.done ? 'line-through' : 'none',
                            color: t.done ? '#999' : '#000',
                        }}
                    >
                        {t.text}
                    </span>
                    <button onClick={() => removeTodo(t.id)}>删除</button>
                </li>
            ))}
            
        </ul>
    )
}