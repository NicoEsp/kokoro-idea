# Motor de calce

`src/lib/fit-engine.ts` · tests en `src/lib/fit-engine.test.ts`

Entra un cuerpo, una prenda y la tabla de talles de la marca. Sale qué talle
pedir, qué tan bien va a quedar y **dónde**.

## Por qué una tabla de talles no alcanza

Tres cosas rompen la comparación directa contra el rango publicado:

1. **El corte.** Un top ajustado y una camisa oversize con la misma tabla toleran
   contornos muy distintos.
2. **La tela.** Un morley con 25% de elastano perdona ocho centímetros de contorno
   que una popelina rígida no perdona.
3. **La marca.** Casi ninguna tabla publicada coincide con la prenda que sale de
   fábrica. Una marca que "talla chico" tiene un M real que cubre cuerpos por
   debajo de lo que anuncia.

Por eso el motor no compara contra el rango: compara contra una **tolerancia**
derivada de la prenda, sobre un rango corregido por el sesgo de la marca.

## El cálculo

Para cada zona crítica de la prenda y cada talle de la tabla:

```
min, max   = rango publicado − sesgo de la marca
centro     = (min + max) / 2
semiRango  = (max − min) / 2

tolerancia = semiRango × factorDeCorte + elastano × margenPorZona × 0,5
holgura    = medidaDelCuerpo − centro
ratio      = holgura / tolerancia
```

`ratio > 0` significa que el cuerpo excede el centro del talle: la prenda va a
quedar más ajustada. `ratio < 0`, más suelta.

| Factor de corte | |
|---|---|
| ajustado | 0,72 |
| regular | 1,00 |
| oversize | 1,55 |

El veredicto por zona sale directo del ratio:

| ratio | veredicto |
|---|---|
| > 1,15 | aprieta |
| 0,45 a 1,15 | ajustado |
| −0,45 a 0,45 | justo |
| −1,15 a −0,45 | holgado |
| < −1,15 | muy holgado |

## Preferencia: el puntaje y el mapa dicen cosas distintas a propósito

Dos personas con el mismo cuerpo compran talles distintos porque a una le gusta
la ropa al cuerpo y a la otra suelta. La preferencia **corre el objetivo del
puntaje** (a `+0,50` para "ajustado", `−0,55` para "holgado") pero **no toca el
veredicto**.

Esa separación es deliberada: el mapa de calce siempre dice la verdad física —
dónde aprieta y dónde sobra — y el puntaje dice cuánto le va a gustar a ella. Si
la preferencia moviera también el veredicto, el mapa dejaría de ser información y
pasaría a ser una opinión.

La preferencia inclina, no arrastra: un cuerpo en el centro exacto del M que
prefiere la ropa holgada se queda en M, porque subir un talle entero pondría la
prenda cinco centímetros suelta en cada zona. Recién decide cuando el cuerpo está
en el borde.

## El puntaje

Sobre la desviación respecto del objetivo, con una zona muerta de `0,45` donde no
hay penalización:

```
desvío     = ratio − objetivoDePreferencia
magnitud   = max(0, |desvío| − 0,45)
penalidad  = magnitud × 38 × pesoDeLaZona × (desvío > 0 ? 1,4 : 1)
puntaje    = 100 − Σ penalidades / Σ pesos
```

El factor `1,4` hace que apretar penalice más que sobrar: una prenda holgada se
usa igual, una que no cierra no. Si alguna zona crítica supera `1,85` el talle
directamente no entra y el puntaje se topea en 14.

Los pesos por zona salen del orden en que la prenda las declara: `1 · 0,68 · 0,42
· 0,25`. Un jean declara `cadera, cintura, muslo`; una camisa oversize declara
solo `busto`, porque es lo único que decide si entra.

## El titular no puede contradecir al mapa

`fitLabel()` mira el puntaje y las zonas juntos. Un vestido al cuerpo puede
puntuar 89 y marcar las tres zonas como ajustadas: decir "te queda impecable"
arriba de esos chips se lee como un error del sistema. "Impecable" exige que
**ninguna** zona esté marcada; con alguna ajustada el titular pasa a "te queda al
cuerpo", y con alguna suelta, a "te queda suelto".

## Confianza

| | |
|---|---|
| alta | calibración ≥ 0,65 |
| media | calibración ≥ 0,35, o medidas declaradas sin calibrar |
| baja | medidas estimadas y sin calibración |

La confianza se muestra siempre. Una recomendación sin margen de error declarado
es una recomendación que la usuaria no puede evaluar.

## Calibración

`src/lib/calibration.ts`

El problema: la gente se mide mal. Sobre la ropa, apretando la cinta, o de
memoria. El error típico en cintura son varios centímetros, y varios centímetros
son un talle entero.

La solución no es pedirle que se vuelva a medir, sino cruzar lo que declaró contra
los talles que **ya usa** en marcas que conoce. Si dice que tiene 72 de cintura
pero usa un talle pensado para 76, la verdad está en el medio y más cerca del
talle: el talle es evidencia de comportamiento, la medida es evidencia de memoria.

```
implícito = centro del talle + posiciónSegúnCómoLeQueda × semiRango
delta     = (promedio de implícitos − declarado) × 0,45
calibrado = declarado + clamp(delta, ±6 cm)
```

El amortiguamiento de `0,45` evita saltar hasta el centro del talle, que sería
creerle más al talle que al cuerpo. El tope de 6 cm evita que una entrada mal
cargada destruya el perfil.

`fuerza = 1 − e^(−entradas / 1,6)`: crece rápido con las primeras marcas y se
aplana. La tercera aporta mucho menos que la primera, y la UI se lo dice a la
usuaria para no pedirle trabajo que no sirve.

## Zonas que están en la tabla pero no se miden

Las tablas publican rangos de hombro y el esquema los soporta, pero el onboarding
no pide esa medida, así que el motor saltea la zona. Ninguna prenda declara
`shoulder` como zona crítica hoy: lo que se declara es lo que se evalúa. Si en el
futuro se captura, alcanza con volver a agregarla a `criticalZones`.
