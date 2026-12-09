import {useTodoStore, type Filter} from '../store/todoStore';

const FILTERS: {key: Filter, label: string}[] = [
    {key: 'all', label: '全部'},
    {key: 'active', label: '未完成'},
    {key: 'done', label: '已完成'},
]

export function FilterBar() {
    const filter = useTodoStore(s => s.filter);
    const setFilter = useTodoStore(s => s.setFilter);

    return (
        <div style={{display: 'flex', gap: 9, marginBottom: 12}}>
            {FILTERS.map(f => (
                <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    disabled={filter === f.key}
                >
                    { f.label }
                </button>
            ))}
        </div>
    )
}