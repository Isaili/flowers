<div align="center">

# 🌸 Flores · Point-Lines

**Flores 3D procedurales hechas con nubes de puntos y líneas, animadas con el viento y renderizadas con WebGL.**

<p>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white">
  <img alt="WebGL" src="https://img.shields.io/badge/WebGL-1.0-990000?style=for-the-badge&logo=webgl&logoColor=white">
  <img alt="Node.js 20.19+" src="https://img.shields.io/badge/Node.js-20.19%2B-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white">
</p>
<p>
  <img alt="Móvil" src="https://img.shields.io/badge/📱_Móvil-listo-FF4F8B?style=flat-square">
  <img alt="Sin dependencias 3D" src="https://img.shields.io/badge/🌿_Sin_Three.js-solo_WebGL-2EA44F?style=flat-square">
  <img alt="Idioma" src="https://img.shields.io/badge/🇲🇽_Idioma-español-F5A623?style=flat-square">
</p>

<img src="docs/capturas/studio.jpg" alt="Studio botánico mostrando tres lirios rosa hechos de puntos" width="820">

</div>

---

## ✨ ¿Qué es esto?

Un jardín digital: cada flor se **genera con código** (no hay modelos 3D ni imágenes). Se calculan cientos de
miles de puntos sobre las superficies de pétalos, tallos y hojas, y la tarjeta gráfica los mueve en tiempo real
para simular el viento.

Es una versión en **React + Vite** de [cloneyou/ulip-point-lines](https://github.com/cloneyou/ulip-point-lines).

## 🌷 Escenas

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/capturas/tulipanes.jpg" alt="Ramo de tulipanes rayados" width="100%"><br>
      <b>🌷 Tulipanes</b> · <code>#/tulipan</code><br>
      <sub>Ramo de tulipanes Rembrandt con estambres dorados</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/capturas/mariposas.jpg" alt="Lirios rosa neón con mariposas posadas" width="100%"><br>
      <b>🦋 Lirios y mariposas</b> · <code>#/mariposas</code><br>
      <sub>Mariposas autónomas que vuelan y se posan en los pétalos</sub>
    </td>
  </tr>
</table>

| | Escena | Ruta | Qué incluye |
|:-:|---|---|---|
| 🌺 | **Studio botánico** | `#/studio` | 7 flores: lirio, rosa, lirio araña, girasol, lavanda, hortensia y ramo mixto, con animación de florecer al cambiar |
| 🌷 | **Tulipanes** | `#/tulipan` | Ramo de tulipanes Rembrandt |
| 🦋 | **Lirios y mariposas** | `#/mariposas` | Lirios rosa y cobalto, polen flotante y mariposas que vuelan solas |

---

## 🚀 Cómo clonarlo y ejecutarlo

### 1️⃣ Requisitos

| Herramienta | Versión | Cómo comprobarla |
|---|---|---|
| 🟢 [Node.js](https://nodejs.org/) | **20.19 o superior** (o 22.12+) | `node -v` |
| 📦 npm | viene con Node.js | `npm -v` |
| 🔧 [Git](https://git-scm.com/) | cualquiera reciente | `git --version` |

> [!TIP]
> Si no tienes Node.js, descarga la versión **LTS** desde [nodejs.org](https://nodejs.org/). Ya trae npm.

### 2️⃣ Clonar el repositorio

```bash
git clone https://github.com/Isaili/flowers.git
cd flowers
```

### 3️⃣ Instalar dependencias

```bash
npm install
```

### 4️⃣ Arrancar el servidor de desarrollo

```bash
npm run dev
```

Abre **http://localhost:5173** en el navegador y listo. 🎉

### 📋 Todos los comandos

| Comando | Para qué sirve |
|---|---|
| `npm run dev` | 🛠️ Servidor de desarrollo con recarga automática |
| `npm run dev -- --host` | 📱 Igual, pero visible en tu red local (para probar en el celular) |
| `npm run build` | 📦 Genera la versión de producción en la carpeta `dist/` |
| `npm run preview` | 👀 Sirve localmente la versión de `dist/` para revisarla |
| `npm run lint` | 🔍 Revisa el código con oxlint |

---

## 🎮 Controles

| Acción | 🖱️ Computadora | 📱 Celular |
|---|---|---|
| Mover la cámara | Mover el ratón · arrastrar | Arrastrar con un dedo |
| Zoom | Rueda del ratón | Pellizcar con dos dedos |
| Cambiar de flor (Studio) | Botones · flechas `←` `→` · teclas `1`–`7` | Botones de abajo |
| Congelar el viento | `Espacio` | — |
| Llamar a las mariposas | Clic en la pantalla | Tocar la pantalla |
| Órbita, posarse, dispersar, pulso | Botones del panel inferior | Botones del panel inferior |

---

## 📱 En el celular

<img align="right" src="docs/capturas/movil-ramo.jpg" alt="Ramo mixto visto en un iPhone" width="220">

La app detecta las pantallas táctiles y usa un **perfil de calidad más ligero** para que vaya fluida:

- 🔹 Resolución máxima de **1.5×** (1.25× en equipos de gama baja)
- 🔹 Sin antialiasing (MSAA)
- 🔹 Tope de **240 000** puntos por escena (150 000 en gama baja)
- 🔹 Los puntos se dibujan algo más grandes para que no se vean huecos
- 🔹 Las flores se generan en un **Web Worker**, así la animación no se congela
- 🔹 Si el teléfono se bloquea o cambias de app, la escena **se recupera sola**

**Probarlo en tu teléfono:**

1. Conecta la computadora y el celular a la **misma red Wi-Fi**.
2. Ejecuta `npm run dev -- --host`.
3. Abre en el celular la dirección **Network** que muestra Vite (por ejemplo `http://192.168.1.20:5173`).

> [!TIP]
> Puedes forzar un perfil de calidad agregando `?calidad=` a la URL:
> `?calidad=alta`, `?calidad=media` o `?calidad=baja`.
> Por ejemplo: `http://localhost:5173/?calidad=baja#/studio`

<br clear="right">

---

## 🗂️ Estructura del proyecto

```text
src/
├── 📄 App.jsx                    navegación por hash + carga diferida de cada escena
├── 📁 components/
│   ├── SceneSwitcher.jsx         selector de escenas (arriba)
│   └── SceneErrorBoundary.jsx    muestra un mensaje si una escena falla (p. ej. sin WebGL)
├── 📁 lib/                       utilidades compartidas
│   ├── math.js                   generador aleatorio con semilla, vectores, matrices
│   ├── webgl.js                  createRenderer(): programa, buffers, resize, dispose
│   ├── zoom.js                   zoom con rueda y pellizco
│   ├── pointer.js                cámara con ratón / un dedo (ignora el pellizco)
│   ├── quality.js                perfil por dispositivo (resolución, antialias, tope de puntos)
│   └── useContextRestore.js      reconstruye la escena si el móvil pierde el contexto WebGL
└── 📁 scenes/
    ├── 🌺 botanical/             Studio con 7 especies y transición de "florecer"
    │   ├── geometry.js           generadores de cada flor
    │   ├── geometry.worker.js    genera las flores fuera del hilo principal
    │   ├── flowerLoader.js       pide las flores al worker y las guarda en caché
    │   ├── flowers.js            nombres y encuadre de cámara de cada flor
    │   ├── shaders.js            shaders GLSL (viento + animación de florecer)
    │   └── BotanicalStudio.jsx
    ├── 🌷 tulip/                 ramo de tulipanes Rembrandt
    └── 🦋 butterflies/           lirios rosa/cobalto + mariposas autónomas
        └── flock.js              simulación de vuelo y aterrizaje de las mariposas
```

> [!NOTE]
> Todos los comentarios del código están en español para que sea fácil de entender y modificar.

## 🧠 ¿Cómo funciona?

1. **Geometría procedural.** Cada flor se describe con fórmulas (forma del pétalo, curvatura, colores). Se toman
   muestras aleatorias de esas superficies para obtener **cientos de miles de puntos**. La semilla es fija, así que
   las flores salen siempre iguales.
2. **Un solo buffer por tipo.** Cada vértice guarda 11 números: posición, color, dirección del "pelito", semilla y
   una bandera. Se suben una sola vez a la tarjeta gráfica.
3. **Animación en la GPU.** El *vertex shader* mueve cada punto con una suma de senos (el "viento") y calcula la
   perspectiva. Por eso cientos de miles de puntos se animan a 60 fps.
4. **Varias pasadas.** Primero se dibujan los puntos opacos y después las líneas semitransparentes (hilos, cilios
   y filamentos) encima.

---

## 🛟 Problemas comunes

<details>
<summary><b>❌ "No se pudo iniciar la escena: WebGL no está disponible"</b></summary>

El navegador no tiene WebGL activado. Prueba con Chrome, Edge, Firefox o Safari actualizados y revisa que la
aceleración por hardware esté encendida en la configuración del navegador.
</details>

<details>
<summary><b>❌ <code>npm install</code> o <code>npm run dev</code> fallan con un error de versión</b></summary>

Vite 8 necesita **Node.js 20.19+** o **22.12+**. Revisa tu versión con `node -v` y actualízala desde
[nodejs.org](https://nodejs.org/) si hace falta.
</details>

<details>
<summary><b>📱 No puedo abrirlo desde el celular</b></summary>

- Usa `npm run dev -- --host`; sin `--host` solo funciona en tu computadora.
- Ambos equipos deben estar en la misma red Wi-Fi.
- Si tu firewall pregunta, permite las conexiones entrantes de Node.js.
</details>

<details>
<summary><b>🐢 Va lento en mi teléfono</b></summary>

Prueba el perfil más ligero agregando `?calidad=baja` a la dirección.
</details>

---

<div align="center">

## 🙏 Créditos

Basado en [cloneyou/ulip-point-lines](https://github.com/cloneyou/ulip-point-lines).

Hecho con 💖, matemáticas y muchos puntos.

🌸 🌷 🌻 🪻 🌺 🦋

</div>
