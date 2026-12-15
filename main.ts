import './styles/main.css';
import { GameApp } from './app/GameApp';
new GameApp(document.getElementById('stage')!, document.getElementById('ui')!).start()
  .catch((e) => { document.getElementById('ui')!.textContent = 'Could not start 3D view: ' + e.message; });
