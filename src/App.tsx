import { useEffect} from 'react';
import {
    BrowserRouter,
    Routes, 
    Route, 
    Link,
    Navigate,
    useLocation,
    useNavigate,
} from 'react-router-dom';

import { useTodoStore } from './store/todoStore';
import { TodoInput } from './components/TodoInput';
import { FilterBar } from './components/FilterBar';
import { TodoList } from './components/TodoList';
import { AiStream } from './components/AiStream';
import { LoginPage } from './pages/LoginPage';
import { Home } from './pages/Home';
// import {HomePanel} from './components/HomePanel'

import InterviewPage from './pages/InterviewPage';
import LeetCodePage from './pages/LeetCodePage';
import LearnPage from './pages/LearnPage';

/** 路由守卫：没 token 就踢回 /login，并记住来源 */
function RequireAuth({children}: {children: React.ReactNode}) {
    const location = useLocation();
    const token = localStorage.getItem('token');
    if (!token) {
        return <Navigate to='/login' replace state={{ from: location.pathname }} />;
    }
    return <>{children}</>;
}

function TodosPage() {
    const fetchTodos = useTodoStore(s => s.fetchTodos);
    const loading = useTodoStore(s => s.loading);
    const error = useTodoStore(s => s.error);
    const stale = useTodoStore(s => s.stale);
    const source = useTodoStore(s => s.source);

    useEffect(() => { fetchTodos()}, [fetchTodos])

    return (
        <div style={{ padding: 20, maxWidth: 560, margin: '0 auto' }}>
            <h2>Todo · React 版</h2>
            {loading && <p>加载中...</p>}
            {error && <p style={{color: 'red'}}>{error}</p>}
            {stale && 
                (<p style={{ color: '#d97706', fontSize: 13 }}>
                    ⚠️ 上游暂不可用，当前展示缓存数据（source: {source}）
                </p>
            )}
            <TodoInput/>
            <FilterBar/>
            <TodoList/>
            <div style={{marginTop: 24}}>
                <AiStream />
            </div>
        </div>
    )
}

function AboutPage() {
  return (
    <div style={{ padding: 20 }}>
      <h2>About</h2>
      <p>这个页面只为演示 React Router v6 的 Routes / Route / Link。</p>
    </div>
  );
}



/** 导航栏：显示登录态 + 退出 */
function Nav() {
    const navigate = useNavigate();
    const location = useLocation();
    const username = localStorage.getItem('username');
    const isLoginPage = location.pathname === '/login';
    const isInterviewPage = location.pathname === '/interview';
    const isLearnPage = location.pathname === '/learn';
    const isLeetCodePage = location.pathname.startsWith('/interview/leetcode');

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        navigate('/login', {replace: true});
    }

    if (isLoginPage || isInterviewPage || isLearnPage || isLeetCodePage) return null;
    return (
        <nav
            style={{
                padding: 20,
                display: 'flex',
                gap: 12,
                alignItems: 'center',
                borderBottom: '1px solid #eee',
            }}
        >
            <Link to='/'>待办</Link>
            <Link to='/interview'>面试题</Link>
            <Link to='/learn'>学习</Link>
            <Link to='/about'>关于</Link>
            <Link to='/Home'>HomePanel</Link>
            <span style={{ marginLeft: 'auto', fontSize: 13, color: '#666' }}>
                {username ? `👤 ${username}` : ''}
            </span>
            {username && (
                <button onClick={logout} style={{ fontSize: 12 }}>退出</button>
            )}
        </nav>
    )
}

export default function App() {
    return (
        <BrowserRouter>
            <Nav />
            <Routes>
                <Route path='/login' element={<LoginPage/>}/>
                <Route path='/interview' element={<InterviewPage/>}/>
                <Route path='/interview/leetcode' element={<LeetCodePage/>}/>
                <Route path='/learn' element={<LearnPage/>}/>
                <Route
                    path='/'
                    element={
                        <RequireAuth>
                            <TodosPage/>
                        </RequireAuth>
                    }
                />
                <Route
                    path='/about'
                    element={
                        <RequireAuth>
                            <AboutPage/>
                        </RequireAuth>
                    }
                />
                <Route
                    path='/home'
                    element={
                        <RequireAuth>
                            <Home/>
                        </RequireAuth>
                    }
                />
                {/* 兜底：未知路径回首页 */}
                <Route path="*" element={<Navigate to='/' replace />} />
            </Routes>
        </BrowserRouter>
    )
}