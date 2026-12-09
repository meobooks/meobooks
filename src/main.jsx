import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app/App.jsx';
import './styles/global.css';
import './styles/legacy.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// Đăng ký Service Worker chỉ trong production, sau khi trang tải xong.
// Lỗi đăng ký chỉ ghi cảnh báo, không làm ứng dụng bị crash.
const registerServiceWorker = () => {
  try {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch((error) => console.warn('Đăng ký Service Worker thất bại:', error));
  } catch (error) {
    console.warn('Đăng ký Service Worker thất bại:', error);
  }
};

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  if (document.readyState === 'complete') {
    registerServiceWorker();
  } else {
    window.addEventListener('load', registerServiceWorker, { once: true });
  }
}
