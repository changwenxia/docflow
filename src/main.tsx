// import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
//   <StrictMode>
    <App />
//   </StrictMode>,
)
// 如果你 main.tsx 里保留了 <StrictMode>，开发环境下 effect 会执行两次（挂载→卸载→再挂载），你会看到 EventSource 建了两次、第一次被立刻关掉。这是 StrictMode 的预期行为，生产环境不会。

// 两种处理：

// 忽略它，确认功能正常即可；

// 或者临时把 main.tsx 里的 <StrictMode> 去掉，减少调试干扰（面试项目里可以保留，知道原理就行）。