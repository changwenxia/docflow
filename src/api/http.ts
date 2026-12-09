import axios from 'axios';

export const http = axios.create({
    baseURL: 'http://localhost:3000/api',
})

// 请求拦截：自动带 JWT
http.interceptors.request.use(config => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
})

// 响应拦截：401 统一清 token
http.interceptors.response.use(
    r => r,
    err => {
        if (err.response?.status === 401) {
            localStorage.removeItem('token');
            // 真实项目这里跳登录，demo 先 alert
            alert('登录已过期，请重新登录');
        }
        return Promise.reject(err);
    }
)