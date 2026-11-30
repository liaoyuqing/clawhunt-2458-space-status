import React from 'react';
import ReactDOM from 'react-dom/client';
import 'tdesign-react/es/style/index.css';
import './styles.css';
import { SpaceStatusPage } from './pages/SpaceStatusPage';

// 后端就绪后把 SpaceStatusPage 的 api 换成 createHttpApi(import.meta.env.VITE_API_BASE)
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SpaceStatusPage />
  </React.StrictMode>
);
