# Datos y privacidad

Este documento es el que hay que discutir con un abogado antes de escribir la
primera línea de backend. El prototipo ya está construido con estas reglas, pero
son decisiones de negocio, no de código.

## La advertencia de fondo

El plan original era **vender la información a las marcas**. Es el punto más
frágil del modelo, por dos motivos concretos:

1. **Son datos sensibles de mujeres.** Medidas corporales, peso y forma del cuerpo.
   Un solo incidente de seguridad o una sola nota periodística sobre "la app que
   vende los cuerpos de sus usuarias" termina con la empresa, independientemente
   de que el consentimiento estuviera prolijo.
2. **En Argentina (Ley 25.326 y el proyecto de reforma) y bajo GDPR si se toca
   Europa**, vender perfiles identificados exige consentimiento explícito,
   específico, informado y revocable, con base legal documentada por finalidad.
   Es viable, pero es una superficie de riesgo permanente.

La versión durable del mismo negocio es: **la marca paga por el software y por
insights agregados; el dato individual no sale, es el moat.** Se factura lo mismo
sin la bomba. Sobre eso está construida la arquitectura de acá abajo, con la
capacidad de subir a dato identificado si se decide, pero solo con consentimiento
explícito por nivel.

## Qué se captura

| Dato | Dónde | Por qué |
|---|---|---|
| Altura, peso | Onboarding paso 1 | Dibujar el avatar y estimar contornos |
| Busto, cintura, cadera | Onboarding paso 2 | Motor de calce |
| Talles que usa en otras marcas | Onboarding paso 3 | Calibración: es la señal más valiosa |
| Preferencia de calce por zona | Onboarding paso 4 | Puntaje personalizado |
| Palabras clave y ocasiones | Onboarding paso 4 | Segmentación de estilo |
| Probaría / descarto por item | Probador | Intención de prueba |
| **Motivo del descarte** | Probador | El dato que la marca no puede obtener sola |
| Talle recomendado y puntaje de calce | Calculado | Curva de demanda real |

El dato más valioso no son las medidas — esas las da cualquier escáner. Es el
**motivo del descarte**, porque el ecommerce de la marca solo registra lo que sí
se compró.

## Los tres niveles de consentimiento

Definidos en `src/lib/types.ts` (`ConsentLevel`) y elegidos por la usuaria en el
último paso del onboarding. Cada nivel incluye al anterior.

### 1. Agregado (por defecto)

Las respuestas se suman a un total. La marca ve porcentajes de un grupo, nunca una
fila que sea una persona.

> «El 34% de la audiencia descartó este vestido por el calce de cadera.»

### 2. Seudonimizado

La marca ve un perfil de cuerpo y de gustos identificado por un código, sin nombre
ni mail. Revocable, y la revocación borra el perfil.

> «Perfil #8F2A: 1,63 m, cadera 104, descarta escotes profundos, probaría 6 de 24 items.»

### 3. Vinculado

La marca conecta el perfil con la cuenta de la usuaria en su propia tienda, para
recomendarle su talle en el checkout y avisarle de reposiciones.

> El perfil de calce asociado al mail con el que ya le compra.

## La regla que no se negocia

**El nivel de dato que recibe la marca es el mínimo entre lo que contrató y lo que
la usuaria autorizó.** Nunca el máximo, nunca el que pagó.

```
TIER_REQUIRES = { base: agregado, pro: seudonimizado, full: vinculado }
```

Una marca que contrató `full` no recibe perfiles vinculados de usuarias que solo
dieron consentimiento `agregado`: recibe sus datos sumados al agregado y nada más.
Esto está en el modelo de datos (`src/lib/types.ts`) desde el primer día porque
**la profundidad de consentimiento no se puede pedir retroactivamente**. Si el
onboarding v1 solo pide consentimiento agregado, todas esas usuarias quedan
capturadas ahí para siempre salvo que se les vuelva a preguntar una por una.

## Consecuencias para el backend que todavía no existe

- **Separar el almacén de medidas del almacén de identidad**, unidos por un
  identificador rotable. Una filtración de la tabla de cuerpos sin la tabla de
  identidades es un incidente; las dos juntas es el fin.
- **El consentimiento es un registro versionado con timestamp**, no un booleano en
  el perfil. Ante un reclamo hay que poder mostrar qué texto exacto aceptó la
  usuaria y cuándo.
- **La revocación tiene que propagar**: no alcanza con dejar de enviar. Hay que
  poder decirle a la marca que ese perfil se dio de baja, y eso va en el contrato
  con la marca, no en el código.
- **Kokoro es responsable del tratamiento** de los datos de la usuaria, y
  encargado respecto de la marca solo para lo que la marca le encomienda. Ese
  reparto define quién contesta un pedido de acceso o de borrado, y tiene que
  quedar escrito antes de la primera campaña.
- **Retención con fecha.** Un perfil de calce sin actividad por N meses se elimina
  o se anonimiza. Sin política de retención, la exposición crece sola.
- **Menores.** El ICP son mujeres adultas, pero una app de ropa atrae adolescentes.
  Hace falta una barrera de edad y una decisión explícita sobre qué pasa con
  quien la cruza.

## Lo que hace el prototipo hoy

Nada sale del navegador. El perfil y el historial viven en `localStorage`
(`kokoro.profile.v1`, `kokoro.swipes.v1`). No hay servidor, ni analytics, ni
llamadas a terceros. La audiencia del panel de marca es **sintética y
determinista** (`src/lib/cohort.ts`): 1.200 perfiles generados a partir de una
semilla fija, sobre los que se corre el motor de calce real.

El botón "Borrar mi perfil y mi historial" en `/perfil` borra todo de verdad.
