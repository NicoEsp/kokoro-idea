# Producto

## Qué es realmente

No es un juego con muñequitos. Es un **capturador de datos antropométricos y de
intención de compra**, distribuido a través de la base de datos que la marca ya
tiene, con una experiencia que la usuaria quiere usar igual.

La gamificación no es el producto: es el anzuelo para un dato caro. Nadie completa
un formulario de medidas corporales porque sí. Sí lo completa para ver si el
vestido de la colección nueva le entra.

## ICP

Mujeres que la marca **ya tiene registradas** en su ecommerce. Eso resuelve el
huevo y la gallina desde el arranque: Kokoro no sale a conseguir usuarias, la
marca se las presta a cambio de los datos de su propia audiencia.

Consecuencia de diseño: el producto tiene que funcionar en la primera sesión, sin
red de usuarias previa, sin catálogo cruzado y sin historial. Todo lo que hace
falta para el primer "wow" está en el onboarding y en la primera prenda.

## El bucle

```
Campaña de la marca  →  onboarding (1 min)  →  probador  →  perfil de calce
                                                   ↓
                             señal agregada  →  panel de marca
```

1. **La marca lanza una campaña** y elige qué items de la colección salen a la app
   y con qué nivel de dato contratado.
2. **La usuaria arma su perfil** en cinco pasos. El avatar se transforma en vivo
   mientras mueve los deslizadores: ese es el momento en que decide seguir.
3. **Se prueba la colección**, una prenda por vez, puesta en su avatar y con el
   talle que le corresponde. Probaría o pasa; si pasa, dice por qué.
4. **Recibe su talle en cada marca.** Es la recompensa, y no depende de que
   ninguna marca banque descuentos.
5. **La marca recibe la señal** al nivel de profundidad que la usuaria autorizó.

## Las cinco pantallas y por qué existen

### Onboarding (`/onboarding`)

Cinco pasos, en orden de fricción creciente, con el avatar visible desde el
primero.

1. **Altura y peso.** Casi gratis de contestar y ya alcanza para dibujarla. Quien
   no sabe sus medidas puede pedir que se estimen.
2. **Busto, cintura, cadera.** Con instrucciones cortas de cómo medirse.
3. **Talles que ya usa.** El paso que más mueve la aguja: corrige el error de
   auto-medición sin pedir una cinta métrica. La UI muestra el ajuste aplicado
   ("dijiste 90, usamos 92,3") porque un ajuste invisible se lee como un error.
4. **Cómo le gusta que le quede**, más palabras clave y ocasiones de uso.
5. **Qué ve la marca.** Tres niveles, con un ejemplo concreto de lo que la marca
   llega a ver en cada uno.

El consentimiento va **al final** pero antes de cualquier resultado: pedirlo antes
espanta, pedirlo después de haber capturado el dato es un consentimiento que no
vale nada.

### Tienda demo + extensión (`/tienda`)

Un ecommerce cualquiera, con su propia identidad visual, y el panel de Kokoro
superpuesto. La ficha de producto muestra la tabla de talles cruda que publica la
marca: el contraste entre esa tabla y el panel es todo el argumento del producto.

Empaquetado como extensión MV3, `ExtensionPanel` se inyecta igual sobre el
ecommerce real de cualquier marca.

### Probador (`/jugar`)

La mecánica central. Una prenda por vez, el avatar puesto, y una sola decisión.

El **motivo del descarte** es el dato que justifica el negocio. Una marca sabe
perfectamente qué se vendió; no tiene forma de saber que 34% de las que miraron
un vestido lo descartaron por el escote y no por el precio.

Al terminar el mazo, la usuaria ve **exactamente qué se lleva la marca**, con las
mismas palabras que vio en el onboarding. La transparencia acá no es un gesto: es
lo que hace que el nivel de consentimiento sea una decisión informada y no un
casillero.

### Mi calce (`/perfil`)

La recompensa cumplida: su talle en cada marca y en cada categoría. Cuando dentro
de una misma marca aparecen dos talles en la misma fila, eso mismo es el insight —
el talle le cambia según la prenda, y nadie se lo dice.

También es el panel de control de sus datos: cambiar el nivel de consentimiento y
borrar todo, sin fricción ni pantallas de retención.

### Panel de marca (`/marca`)

Lo que se vende, con los bloques no contratados **visibles pero borroneados**. El
upsell no es una página de precios aparte: es el propio panel mostrando lo que le
falta.

- **Campaña** (fee fijo): intención de prueba por item, motivos de descarte,
  demanda de talles contra el stock publicado.
- **Curva de talles** (upsell): distribución antropométrica real de la audiencia y
  los huecos de curva — cuánta gente queda fuera del rango que la marca fabrica.
  Esa gente no aparece en sus ventas justamente porque no compra.
- **Activación** (upsell): perfiles vinculados a la cuenta en su tienda. Solo entra
  quien dio consentimiento explícito.

## Por qué la extensión, y qué problema trae

La extensión vive donde la compra ya está pasando, en vez de pedir un destino
nuevo. Es lo que hace Phia: una capa sobre el ecommerce que contesta una sola
pregunta filosa en el momento de la decisión.

El problema es real y hay que decirlo: **el tráfico de moda es mayormente mobile y
las extensiones son de escritorio**. Safari en iOS soporta extensiones desde iOS
15, pero la adopción es marginal. Y una extensión no le da a la marca un lugar
donde lanzar una campaña, que es el caso de uso original.

Por eso la arquitectura es híbrida: un núcleo de producto (perfil + motor de calce
+ avatar) con dos superficies encima.

| Superficie | Para qué |
|---|---|
| Extensión de escritorio | Captura el momento de decisión sobre cualquier ecommerce |
| Web app mobile-first | Es donde la marca lanza la campaña y donde ocurre el probador |

En este repo las dos comparten el mismo código de UI. `ExtensionPanel` es un
componente autónomo justamente para poder empaquetarlo sin reescribirlo.

## El riesgo que hay que diseñar en contra

Mostrarle a una mujer un avatar con sus medidas reales y una prenda que no le
entra es una experiencia hostil. El producto está construido para no hacer eso:

- El avatar es un **maniquí estilizado y sin rostro**, no un retrato.
- El mapa de calce señala la **prenda**, no el cuerpo: "el talle L te aprieta en
  la cadera", nunca "tu cadera es grande".
- Cuando ningún talle sirve, el mensaje apunta a la marca — "ningún talle de esta
  prenda llega a tu cadera" — porque el problema es de la curva, no del cuerpo.
- El panel de marca convierte eso mismo en el argumento comercial: los huecos de
  curva son plata que la marca está dejando sobre la mesa.
