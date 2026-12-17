import './SceneSwitcher.css';

export default function SceneSwitcher({ scenes, active }) {
  return (
    <nav className="switcher" aria-label="Escenas">
      {scenes.map((s) => (
        <a
          key={s.id}
          href={`#/${s.id}`}
          className={`switcher__link${s.id === active ? ' is-active' : ''}`}
          aria-current={s.id === active ? 'page' : undefined}
        >
          {s.title}
        </a>
      ))}
    </nav>
  );
}
