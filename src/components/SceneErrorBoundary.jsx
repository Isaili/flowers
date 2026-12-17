import { Component } from 'react';

// Atrapa los fallos de una escena (p. ej. sin WebGL) para que el resto de la app siga funcionando.
export default class SceneErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <p className="scene-error" role="alert">
          No se pudo iniciar la escena: {this.state.error.message}
        </p>
      );
    }
    return this.props.children;
  }
}
