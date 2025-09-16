import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './App.css';
import ErrorBoundary from './components/ErrorBoundary';

const container = document.getElementById('root');
const root = createRoot(container);
root.render(
	<ErrorBoundary>
		<App />
	</ErrorBoundary>
);

// Register service worker for offline support (sw.js in public)
if ('serviceWorker' in navigator) {
	window.addEventListener('load', () => {
		navigator.serviceWorker.register('/sw.js').then(reg => {
			console.log('Service worker registered:', reg.scope);
		}).catch(err => {
			console.warn('Service worker registration failed:', err);
		});
	});
}
