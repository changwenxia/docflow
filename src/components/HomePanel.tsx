import { useEffect, useState } from 'react';
import { http } from '../api/http';

interface HomeData {
  degraded?: string[];
  shop?: { name?: string; stock?: number | string };
  order?: { no?: string; status?: string };
}

export function HomePanel() {
  const [data, setData] = useState<HomeData | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    http.get('/home')
      .then(r => setData(r.data.data))
      .catch(e => setErr(e.response?.data?.message || '请求失败'));
  }, []);

  if (err) return <p>加载失败：{err}</p>;
  if (!data) return <p>加载中...</p>;

  const degraded = data.degraded ?? [];
  return (
    <div>
      {degraded.length > 0 && (
        <p style={{ color: '#c60' }}>部分数据暂不可用：{degraded.join('、')}</p>
      )}
      <p>商铺：{data.shop?.name ?? '暂无'}　库存 {data.shop?.stock ?? '-'}</p>
      <p>订单：{data.order?.no ?? '暂无'}　{data.order?.status ?? '-'}</p>
    </div>
  );
}
