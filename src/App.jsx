import { lazy, Suspense, useEffect, useState } from 'react';
import SceneErrorBoundary from './components/SceneErrorBoundary.jsx';
import SceneSwitcher from './components/SceneSwitcher.jsx';

// Cada escena se carga por separado (code-splitting): sus generadores de geometría solo se descargan al visitarla.
const SCENES = [
  { id: 'studio', title: 'Studio botánico', Component: lazy(() => import('./scenes/botanical/BotanicalStudio.jsx')) },
  { id: 'tulipan', title: 'Tulipanes', Component: lazy(() => import('./scenes/tulip/TulipScene.jsx')) },
  { id: 'mariposas', title: 'Lirios y mariposas', Component: lazy(() => import('./scenes/butterflies/ButterflyGarden.jsx')) },
];

const readRoute = () => {
  const id = window.location.hash.replace(/^#\/?/, '');
  return SCENES.some((s) => s.id === id) ? id : SCENES[0].id;
};

export default function App() {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const scene = SCENES.find((s) => s.id === route);
  const { Component } = scene;

  useEffect(() => {
    document.title = `${scene.title} · Point-Lines`;
  }, [scene]);

  return (
    <>
      <SceneSwitcher scenes={SCENES} active={route} />
      {/* key fuerza a montar WebGL desde cero (y reinicia el error) al cambiar de escena */}
      <SceneErrorBoundary key={route}>
        <Suspense fallback={<div className="scene-loading">Cultivando flores…</div>}>
          <Component />
        </Suspense>
      </SceneErrorBoundary>
    </>
  );
}
