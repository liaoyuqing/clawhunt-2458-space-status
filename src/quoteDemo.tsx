import ReactDOM from 'react-dom/client';
import 'tdesign-react/es/style/index.css';
import './styles.css';

/**
 * 报价编辑页的最小演示壳：从 URL 读取 unitId 并预选单元。
 * 真实报价编辑页由报价工单实现，本文件只用于证明「跳转 URL 带单元 id → 报价页能预选」闭环。
 */
function QuoteDemo() {
  const params = new URLSearchParams(window.location.search);
  const unitId = params.get('unitId');
  const floorId = params.get('floorId');
  const date = params.get('date');
  return (
    <div className="page">
      <h1 className="page__title">报价编辑（演示壳）</h1>
      <p className="page__sub">此页面由报价工单实现；当前壳只读取查询参数，证明跳转携带单元上下文。</p>
      <ul data-testid="quote-demo">
        <li>预选单元 unitId：<strong>{unitId ?? '（未传入）'}</strong></li>
        <li>楼层 floorId：{floorId ?? '—'}</li>
        <li>房态日期：{date ?? '—'}</li>
      </ul>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<QuoteDemo />);