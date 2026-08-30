# Kokoro

Capa de calce y gamificación sobre el ecommerce de moda. Prototipo navegable.

Kokoro contesta una sola pregunta en el momento de la decisión: **a mí, esto, cómo
me queda**. La usuaria carga sus medidas una vez y cada prenda de cada marca le
dice qué talle pedir, antes de comprar y antes de devolver.

Del otro lado, la marca recibe lo que su propio ecommerce no puede ver: qué items
generan intención de prueba, en qué talles, y sobre todo **por qué los descartan**.
En su tienda solo queda registro de lo que sí se compró.

## Correr el prototipo

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # motor de calce y calibración
npm run typecheck
```

No hay backend ni base de datos. El perfil vive en `localStorage` del navegador:
en este prototipo no se sube el cuerpo de nadie a ningún lado.

## Qué recorrer

| Ruta | Qué muestra |
|---|---|
| `/` | La propuesta, con un avatar que se transforma en vivo al mover dos deslizadores |
| `/onboarding` | Los cinco pasos que capturan el perfil, incluida la calibración por talles conocidos |
| `/tienda` | Un ecommerce cualquiera con el panel de Kokoro superpuesto, como se vería la extensión |
| `/jugar` | El probador: una prenda por vez, probaría o paso, y el motivo del descarte |
| `/perfil` | La recompensa de la usuaria: su talle en cada marca, y el control de sus datos |
| `/marca` | Lo que compra la marca, con los bloques que no contrató borroneados |

## Las tres piezas que importan

**El motor de calce** (`src/lib/fit-engine.ts`) cruza un cuerpo, una prenda y la
tabla de talles de la marca, y devuelve qué talle pedir, cuánto va a gustar y en
qué zona aprieta o sobra. No compara contra el rango publicado sino contra una
tolerancia derivada del corte y de la elasticidad de la tela, porque dos prendas
con la misma tabla calzan distinto. Detalle en [`docs/motor-de-calce.md`](docs/motor-de-calce.md).

**La calibración por talles conocidos** (`src/lib/calibration.ts`) corrige lo que
la usuaria declaró usando los talles que ya usa en marcas que conoce. Es la pieza
que convierte un formulario de medidas mal contestado en un perfil utilizable, y
la razón por la que el onboarding no necesita ni cinta métrica ni escaneo por foto.

**El avatar paramétrico** (`src/lib/avatar-geometry.ts`) deriva cada semiancho del
contorno declarado modelando la sección del cuerpo como una elipse. Dos personas
de la misma altura y distinta cadera se dibujan distinto, que es la única razón por
la que alguien confiaría en lo que ve. Es un maniquí estilizado y sin rostro a
propósito: mostrarle a alguien una versión realista de su propio cuerpo con ropa
que no le entra es una experiencia hostil, y el producto no la necesita.

## Decisiones tomadas

| Decisión | Elección | Por qué |
|---|---|---|
| Avatar | 2D paramétrico + mapa de calce | Instantáneo, barato y sin carga emocional. El 3D con drapeado exige modelar cada prenda de cada temporada |
| Canal | Extensión de navegador, simulada acá con una tienda falsa | Vive donde la compra ya está pasando, en vez de pedir un destino nuevo |
| Mecánica | Swipe con motivo de descarte | Es lo que más señal captura por minuto, y el motivo es el dato que la marca no tiene |
| Recompensa | "Tu talle exacto en cada marca" | Valor funcional puro: se sostiene sin que la marca banque premios |
| Medidas | Input guiado + calibración por marcas conocidas | Cero fricción técnica, cero riesgo legal, y corrige el error de auto-medición |
| Monetización | Fee fijo por campaña + upsell por profundidad de dato | El nivel de dato está atado al consentimiento, no a lo que la marca pagó |

## Lo que este prototipo no es

- **No hay backend.** Sin API, sin base, sin autenticación. El contrato del cliente
  ya está dibujado (`src/lib/store.tsx`) para apoyarse sobre una API después.
- **Las marcas, prendas y tablas de talles son ficticias**, aunque los rangos son
  antropométricamente realistas y las tres marcas tallan distinto a propósito.
- **La audiencia del panel de marca es sintética** (`src/lib/cohort.ts`): 1.200
  perfiles generados de forma determinista. Los insights igual son *calculados*,
  no escritos a mano: se corre el motor de calce real contra cada cuerpo.
- **No es una extensión todavía.** El panel está construido como componente
  autónomo para poder empaquetarlo como MV3 sin reescribirlo.

## Documentación

- [`docs/producto.md`](docs/producto.md) — ICP, loop, pantallas y por qué cada una
- [`docs/motor-de-calce.md`](docs/motor-de-calce.md) — cómo decide el talle
- [`docs/datos-y-privacidad.md`](docs/datos-y-privacidad.md) — qué se captura, qué se vende y bajo qué consentimiento
- [`docs/preguntas-abiertas.md`](docs/preguntas-abiertas.md) — lo que falta decidir antes de construir en serio
