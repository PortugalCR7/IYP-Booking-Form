import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './styles/layers.css';
import './styles/codex/index.css';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
