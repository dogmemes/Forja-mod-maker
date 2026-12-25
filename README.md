<p align="center"><img src="app/logo.png" width="110" alt="Forja Mod Maker"></p>

<h1 align="center">Forja Mod Maker</h1>
<p align="center"><b>Haz mods de Minecraft Forge sin programar. Solo necesitas el jar de Forge.</b></p>

<p align="center"><img src="docs/inicio.png" width="90%" alt="Pantalla de inicio"></p>

## Qué hace

Forja Mod Maker es la «Forja» para Minecraft: armas tu mod con botones, igual que en Forja 2D, y al final tocas **Crear .jar**. El jar queda listo para la carpeta `.minecraft/mods` (o la de un servidor Forge).

- **Bloques**: dureza, resistencia, sonido, herramienta y nivel que necesitan, luz, transparencia, hielo resbaloso, velocidad y salto, y qué sueltan (con fortuna y toque de seda).
- **Minerales** que aparecen solos en mundos nuevos (mundo normal, Nether o End), con su versión de pizarra profunda.
- **Ítems**: normales, comida, espadas, picos, hachas, palas, azadas, cascos, pecheras, pantalones y botas.
- **Mobs** basados en uno de Minecraft (zombi, esqueleto, creeper, araña, vaca, cerdo, pollo u oveja): heredan cómo caminan, atacan y su forma. Les cambias:
  - vida, daño, velocidad, armadura y tamaño;
  - textura propia y huevo de spawn;
  - si aparecen solos en el mundo, qué sueltan y que sus crías sean de su mismo tipo.
- **Programar los mobs con bloques**:
  - **Eventos**: siempre, cada cierto tiempo, al recibir daño, al atacar, al hacerle clic y al morir.
  - **Condiciones**: dónde está (X, Y, Z), vida, distancia al jugador, día o noche, agua, suelo, fuego, si tiene objetivo y probabilidad, combinadas con «y», «o» y «no».
  - **Acciones**: decir mensajes con valores (`{x}`, `{vida}`, `{dist}`…), curar, saltar, empujar, teletransportar, efectos, fuego, explosiones, rayos, invocar mobs, soltar ítems, sonidos, variables propias, «si/si no» y «repetir».
- **Recetas**: mesa con forma y sin forma, horno, alto horno, ahumador, fogata y cortapiedras.
- **Pestaña propia** en el modo creativo.
- **Editor de texturas 16×16** con plantillas (gema, lingote, espada, pico, mena, bloque…) que se pintan del color que elijas. También puedes subir tus PNG.
- Los nombres van en español (y en inglés, por si el juego está en otro idioma).

<p align="center">
  <img src="docs/bloque.png" width="49%" alt="Editor de bloques">
  <img src="docs/texturas.png" width="49%" alt="Editor de texturas">
</p>
<p align="center"><img src="docs/recetas.png" width="90%" alt="Recetas"></p>
<p align="center">
  <img src="docs/mob.png" width="49%" alt="Editor de mobs">
  <img src="docs/programacion.png" width="49%" alt="Programación con bloques">
</p>

## Cómo se usa

1. Abre Forja Mod Maker y elige el **jar de Forge**: sirve el instalador (`forge-1.20.1-47.x.x-installer.jar`) o el jar de la versión. Forja solo lo lee para saber la versión de Minecraft y de Forge.
2. Crea un mod nuevo o abre el **Ejemplo: Rubíes**.
3. Agrega bloques, ítems y recetas.
4. Toca **Crear .jar** (o **Instalar en mods** en la app de escritorio).
5. Abre Minecraft con el perfil de Forge y entra a un mundo nuevo.

## Cómo funciona por dentro

Normalmente un mod de Forge se programa en Java y se compila con Gradle, el MDK y el JDK. Forja Mod Maker no necesita nada de eso:

- **`app/core/classfile.js`** escribe el bytecode de Java (archivos `.class`) directamente.
- **`app/core/modgen.js`** arma el mod con varias piezas:
  - la clase con `@Mod`;
  - los `DeferredRegister` de bloques, ítems y la pestaña;
  - los modelos, estados de bloque, texturas y traducciones;
  - el botín, las etiquetas de herramienta, las recetas y la generación de minerales con `forge:add_features`.
- **`app/core/mobgen.js`** hace los mobs:
  - una clase que hereda del mob de Minecraft, su fábrica y su `EntityType`;
  - los atributos (con `EntityAttributeCreationEvent`) y las reglas de aparición;
  - el dibujo en el cliente y el huevo.
  
  También **compila los bloques de programación a bytecode**, con `if`, ciclos y su `StackMapTable`.
- **`app/core/mappings.js`** guarda los nombres que usa Minecraft 1.20.1 con Forge al jugar (nombres «SRG» como `m_60913_`). Están revisados contra el `joined.tsrg` oficial de MCPConfig.
- **`app/core/zip.js`** lee y escribe jars, y **`app/core/forgejar.js`** saca la versión del jar de Forge.

Todo el código es propio, sin librerías.

### Probar sin abrir Minecraft

```
node tools/verificar.js
```

Este comando arma un mod de ejemplo con todas las opciones, incluidos los mobs programados. Después crea clases de prueba de Minecraft/Forge con los mismos nombres, las compila con `javac` y carga el mod en la JVM con el verificador de bytecode activado. Ahí ejecuta cada bloque, ítem y la pestaña. También hace aparecer cada mob y dispara sus eventos para revisar lo que hace. Lo mismo corre en GitHub Actions con cada cambio.

## Versiones

| Minecraft | Forge | Estado |
|---|---|---|
| 1.20.1 | 47.x | ✔ |

## Compilar la app

```
npm install
npm start          # abrir en modo desarrollo
npm run dist       # instalador y versión portable para Windows (carpeta dist/)
```

También se puede abrir `app/index.html` directamente en el navegador: ahí el mod se descarga en vez de instalarse.

GitHub Actions compila la versión de Windows en cada cambio. Está en la pestaña *Actions*, en el artefacto **ForjaModMaker-Windows**.
