import {useEffect, useRef, useState} from 'react';

type Status = 'idle' | 'streaming' | 'done' | 'error';
type Request = { prompt: string; id: number };

export function AiStream() {
    const [input, setInput] = useState('');
    // request 为 null 时不发起连接；id 保证同一 prompt 重发也能触发 effect
    const [request, setRequest] = useState<Request | null>(null);
    const [text, setText] = useState(''); // 已渲染的文字
    const [queue, setQueue] = useState<string[]>([]);// 待渲染字符队列
    const [streamDone, setStreamDone] = useState(false);// SSE 流是否结束
    const [status, setStatus] = useState<Status>('idle');

    // 自动重连次数。必须放组件级：effect 重跑不清零，否则会无限重连
    const reconnectRef = useRef(0);

    // 1) 发起 SSE：收到 chunk 后拆成字符入队
    useEffect(() => {
        if (!request) return;
        const token = localStorage.getItem('token');
        if (!token || token === 'null' || token === 'undefined') {
            setStatus('error');
            setText('未找到 token，请先登录');
            return;
        }
        // 重置
        setText('');
        setQueue([]);
        setStreamDone(false);
        setStatus('streaming');

        const url = `http://localhost:3000/api/stream?token=${encodeURIComponent(token)}&prompt=${encodeURIComponent(request.prompt)}`;

        const es = new EventSource(url);
        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

        // 连上就清零，下一次断线从 0 重新计数
        es.onopen = () => {
            reconnectRef.current = 0;
        };

        es.onmessage = e => {
            try {
                // 函数式更新，避免闭包捕获旧 text
                const {delta} = JSON.parse(e.data);
                // 粗粒度 chunk → 拆成字符入队，打字机交给下面的 effect
                setQueue(q => [...q, ...delta]);
            } catch {
                // 忽略心跳或异常帧
            }
        }
        // 对应服务端 res.write('event: done\ndata: [DONE]\n\n')
        es.addEventListener('done', () => {
            setStreamDone(true); // 只是标记流结束，不代表渲染完
            es.close();
        })
        es.addEventListener('err', e => {
            try {
                const d = JSON.parse(e.data);
                setStatus('error');
                setText(prev => prev + `\n出错 ${d.message}`);
            } catch (error) {}
            es.close();
        })
        es.onerror = () => {
            es.close();
            // 超过 2 次不再重连，避免服务端故障时客户端反复打
            if (reconnectRef.current >= 2) {
                setStatus('error');
                setText(prev => prev + '\n连接失败，请稍后重试');
                return;
            }
            reconnectRef.current++;
            const delay = Math.min(1000 * 2 ** reconnectRef.current, 8000);
            reconnectTimer = setTimeout(() => {
                setRequest(prev => (prev ? {prompt: prev.prompt, id: Date.now()} : prev));
            }, delay);
        }
        // 组件卸载 / 重新请求 / 点"停止"时都会走到这里
        return () => {
            es.close();
            if (reconnectTimer) clearTimeout(reconnectTimer);
        };
    }, [request]);

    // 2) 消费队列：单定时器，每 20ms 渲染一个字符
    useEffect(() => {
        if (queue.length === 0) return;
        const t = setTimeout(() => {
            setText(prev => prev + queue[0]);
            setQueue(q =>q.slice(1));
        }, 100);
        return () => clearTimeout(t);
    }, [queue])

    // 3) 完成条件：流结束 + 队列空
    useEffect(() => {
        if (status === 'streaming' && streamDone && queue.length === 0) {
            setStatus('done');
        }
    }, [status, streamDone, queue])
    const send = () => {
        const  p = input.trim();
        if (!p || status === 'streaming') return;
        reconnectRef.current = 0;
        setRequest({prompt: p, id: Date.now() });
    }
    const stop = () => {
        setRequest(null); // 触发 effect 清理，关闭 EventSource
        setQueue([]);
        setStreamDone(false);
        setStatus('idle');
    }
    const retry = () => {
        if (request) {
            reconnectRef.current = 0;
            setRequest({prompt: request.prompt, id: Date.now() });
        }
    }
    const streaming = status === 'streaming';

    return (
        <div style={{ border: '1px solid #ddd', padding: 12, borderRadius: 6 }}>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => {if (e.key === 'Enter') send()}}
                    disabled={streaming}
                    style={{ flex: 1, padding: 6 }}
                />
                {streaming ? (
                        <button onClick={stop}>停止</button>
                    ) : (
                        <button onClick={send} disabled={!input.trim()}>发送</button> 
                    )
                }
                {(status === 'done' || status === 'error') && (
                        <button onClick={retry}>重新生成</button>
                )}
            </div>


            <div style={{ fontSize: 12, color: '#888', marginBottom: 6 }}>
                AI流式输出 ·{' '}
                {status === 'idle' && '待发送'}
                {status === 'streaming' && '生成中'}
                {status === 'done' && '已完成'}
                {status === 'error' && '出错'}
            </div>
            <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
                {text || (status === 'idle' ? '输入问题后点击发送' : '等待响应...')}
            </p>
        </div>
    )
}
