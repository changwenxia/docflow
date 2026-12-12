import {useState} from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {http} from '../api/http';

export function LoginPage() {
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('123456');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const navigate = useNavigate();
    const location = useLocation();
     // 守卫跳转过来时带了 from，登录成功后回到原页面
    const from = (location.state as { from?: string})?.from || '/';
    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!username.trim() || !password) return;
        setLoading(true);
        setError('');
        try {
            // 注意用裸 axios 或 http 都行，登录接口不需要 token
            const { data: res } = await http.post('/login', {username, password});
            const { token, username: name } = res.data;
            localStorage.setItem('token', token);
            localStorage.setItem('username', name);
            navigate(from, {replace: true});
        } catch(err: any) {
            setError(err.response?.data?.message || '登录失败，请检查网络');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{ padding: 20, maxWidth: 360, margin: '80px auto' }}>
            <h2>登录</h2>
            <form onSubmit={onSubmit}  style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="用户名"
                    autoComplete="username"
                    style={{padding: 8}}
                />
                <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="密码"
                    autoComplete="cur-password"
                    style={{padding: 8}}
                />
                {error && <p style={{ color: 'red', margin: 0, fontSize: 13 }}>{error}</p>}
                <button type="submit" disabled={loading}>{loading ? '登录中': '登录'}</button>
            </form>
            <p style={{ fontSize: 12, color: '#888', marginTop: 12 }}>
                测试账号：admin / 123456
            </p>
        </div>
    )
}