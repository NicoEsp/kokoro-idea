# Preguntas abiertas

Lo que falta decidir antes de construir esto en serio. Ordenado por cuánto cambia
lo que hay que hacer.

## Bloqueantes de negocio

1. **¿Hay una marca design partner?** Todo el modelo depende de que la marca preste
   su base. Sin una marca comprometida no hay usuarias, y sin usuarias no hay dato
   que vender. ¿Cuántas marcas hacen falta para el piloto: una o tres?
2. **¿Qué paga exactamente la marca, y cuánto?** El fee por campaña necesita un
   número. El ancla más defendible es la reducción de devoluciones: en moda online
   las devoluciones andan entre 25% y 40% y el motivo número uno es el talle. Si
   una campaña baja las devoluciones tres puntos, ¿cuánto vale eso para la marca?
3. **¿Quién trae el catálogo?** Sincronizar desde Tiendanube, VTEX o Shopify, cargar
   por CSV, o que la marca lo cargue a mano. Cambia por completo el esfuerzo de
   onboarding de cada marca.
4. **¿Las tablas de talles de la marca son confiables?** En la práctica muchas
   marcas publican tablas que no corresponden a lo que fabrican. Si hay que medir
   prendas reales para calibrar cada marca, eso es una operación física y hay que
   presupuestarla.
5. **¿Mercado inicial?** Argentina y LatAm tiene ciclo de venta corto y la Ley de
   Talles como base antropométrica. Estados Unidos tiene presupuesto pero también
   competencia instalada (True Fit, Bold Metrics, 3DLook). No se puede empezar por
   los dos.

## Producto

6. **¿Cómo se resuelve el mobile?** Es el punto más débil de la extensión y el más
   urgente de resolver, porque ahí está el ICP. Opciones: web app para las campañas
   de marca, un SDK que la marca embebe en su propio ecommerce, o aceptar que la
   extensión es un canal de escritorio y la campaña es mobile.
7. **¿Cuántas prendas por sesión?** Ocho items se recorren en menos de dos minutos.
   ¿La campaña es una sesión única o vuelve con drops semanales?
8. **¿Qué pasa cuando no hay talle?** Hoy se dice con honestidad y se apunta a la
   curva de la marca. ¿Se ofrece avisar cuando amplíen el rango? ¿Se recomienda
   otra marca del catálogo? Lo segundo es más valioso para la usuaria y más difícil
   de vender a la marca.
9. **¿El perfil es portable entre marcas desde el día uno?** Es la promesa que
   sostiene la retención ("tu talle en cada marca") y a la vez lo que una marca
   design partner puede querer bloquear.
10. **¿Se captura la medida de hombro?** Hoy las tablas la publican y el esquema la
    soporta, pero el onboarding no la pide, así que camperas y camisas se evalúan
    solo por busto. Sumarla mejora esas categorías a costa de un paso más.
11. **¿Qué pasa con el calzado?** Es la categoría con más devoluciones por talle
    después de los jeans, y el modelo de calce es completamente distinto.

## Datos y legal

12. **¿Se vende dato individual identificado, sí o no?** La arquitectura lo
    soporta con consentimiento explícito, pero es la decisión que define el perfil
    de riesgo de la empresa entera. Ver [`datos-y-privacidad.md`](datos-y-privacidad.md).
13. **¿Quién es responsable del tratamiento frente a la usuaria?** Kokoro, la marca,
    o los dos por finalidades distintas. Define quién contesta un pedido de acceso
    o de borrado y quién responde ante un incidente.
14. **¿Cuánto se retiene un perfil inactivo?**
15. **¿Barrera de edad?** Una app de ropa atrae adolescentes aunque el ICP sea
    adulto.

## Técnicas

16. **¿Backend propio o BaaS?** Supabase resuelve auth, base y RLS en una tarde,
    pero conviene revisar dónde quedan alojados datos sensibles y qué dice el
    contrato de la marca al respecto.
17. **¿Cómo se valida el motor de calce contra la realidad?** Hoy está validado
    contra sí mismo. La validación real es una muestra de usuarias que compran,
    reciben y reportan si el talle recomendado era el correcto. Ese bucle hay que
    montarlo desde el piloto: sin él el motor no mejora nunca.
18. **¿El motor aprende?** Con volumen de feedback ("me quedó chico") se puede
    ajustar el sesgo por marca y por prenda automáticamente. Es la mejora más
    valiosa después del piloto y hay que dejar el esquema de eventos preparado.
19. **¿Cuánto vale invertir en fidelidad del avatar?** El 2D paramétrico alcanza
    para el calce. El 3D con drapeado es mucho más vendible en un pitch y exige
    modelar cada prenda de cada temporada. Es una decisión de marketing disfrazada
    de decisión técnica.
20. **¿Se mide el impacto en devoluciones?** Es el número con el que se renueva el
    contrato. Requiere que la marca comparta datos de devolución, y eso se negocia
    en el primer contrato o no se negocia nunca.
