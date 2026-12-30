// Catálogo de obras de referencia para Estenopo.
// Inspirado en el proyecto "Ciudades Enlatadas" de Lola Barcia & Marinela Forcadell (Fotolateras).
// Las imágenes son material local de referencia para la simulación.

const FOTOLATERAS_CATALOG = {
  paris_torre_eiffel: {
    id: 'paris_torre_eiffel',
    title: 'Torre Eiffel (París, Francia)',
    series: 'Europa Enlatada',
    image: 'assets/photos/paris_torre_eiffel.jpg',
    canDefault: 'cilindrica',
    lightCondition: '☀️ Sol brillante de primavera sobre el Campo de Marte',
    idealTime: 12.0,
    timeTolerance: 3.5,
    hint: 'La torre y el cielo abierto reflejan mucha luz. Cocción rápida: entre 10 y 14 segundos.',
    lore: 'Una lata apoyada en el suelo del Campo de Marte. Los turistas que paseaban se desvanecen por la larga exposición.'
  },
  madrid_telefonica: {
    id: 'madrid_telefonica',
    title: 'Edificio Telefónica, Gran Vía (Madrid, España)',
    series: 'Ciudades Enlatadas',
    image: 'assets/photos/madrid_telefonica.jpg',
    canDefault: 'cuadrada',
    lightCondition: '🌤️ Contraluz urbano entre rascacielos',
    idealTime: 16.0,
    timeTolerance: 4.0,
    hint: 'El cañón de la Gran Vía genera sombras densas. Cocción media: entre 13 y 19 segundos.',
    lore: 'Una lata de galletas en el bordillo de la Gran Vía; los taxis pasan sin dejar rastro.'
  },
  valencia_mercado_central: {
    id: 'valencia_mercado_central',
    title: 'Mercado Central (Valencia, España)',
    series: 'Tierra Natal',
    image: 'assets/photos/valencia_mercado_central.jpg',
    canDefault: 'cilindrica',
    lightCondition: '☀️ Luz mediterránea cegadora sobre la cúpula',
    idealTime: 9.0,
    timeTolerance: 2.5,
    hint: 'El sol de Valencia es pura pólvora luminosa. Fuego rápido: entre 7 y 11 segundos.',
    lore: 'La cúpula modernista y la veleta de la cotorra capturadas con una lata de tomate frito.'
  },
  valencia_cac: {
    id: 'valencia_cac',
    title: 'Ciudad de las Artes y las Ciencias (Valencia, España)',
    series: 'Tierra Natal',
    image: 'assets/photos/valencia_cac.jpg',
    canDefault: 'panoramica',
    lightCondition: '☀️ Reflejo intenso en el agua y trencadís blanco',
    idealTime: 8.5,
    timeTolerance: 2.0,
    hint: 'El agua y el trencadís blanco actúan como reflectores. Fuego muy vivo: 7 a 10 segundos.',
    lore: 'La curvatura de la lata abraza la arquitectura de Calatrava y la convierte en ondas.'
  },
  kioto_templo_oro: {
    id: 'kioto_templo_oro',
    title: 'Templo de Oro Kinkaku-ji (Kioto, Japón)',
    series: 'Japón Enlatado',
    image: 'assets/photos/kioto_templo_oro.jpg',
    canDefault: 'cilindrica',
    lightCondition: '⛅ Luz difusa y dorada reflejada en el estanque',
    idealTime: 18.0,
    timeTolerance: 4.5,
    hint: 'La atmósfera es más suave y neblinosa. Fuego pausado: entre 15 y 22 segundos.',
    lore: 'El pan de oro del templo deja una huella hipnótica en el papel baritado.'
  },
  pekin_ciudad_prohibida: {
    id: 'pekin_ciudad_prohibida',
    title: 'Ciudad Prohibida (Pekín, China)',
    series: 'Asia Enlatada',
    image: 'assets/photos/pekin_ciudad_prohibida.jpg',
    canDefault: 'panoramica',
    lightCondition: '🌫️ Calima atmosférica sobre los tejados imperiales',
    idealTime: 22.0,
    timeTolerance: 5.0,
    hint: 'La bruma reduce la radiación directa. Cocción a fuego lento: entre 18 y 26 segundos.',
    lore: 'Una lata de té en el suelo, contando segundos en voz baja frente a la plaza.'
  },
  nueva_york_manhattan: {
    id: 'nueva_york_manhattan',
    title: 'Rascacielos de Manhattan (Nueva York, EE. UU.)',
    series: 'Ciudades Enlatadas',
    image: 'assets/photos/nueva_york_manhattan.jpg',
    canDefault: 'cilindrica',
    lightCondition: '🏙️ Gargantas de hormigón con cielo abierto en altura',
    idealTime: 14.0,
    timeTolerance: 3.5,
    hint: 'Contraste extremo entre asfalto y cielo. Cocción equilibrada: entre 12 y 17 segundos.',
    lore: 'El tráfico frenético se convierte en calma espectral y silenciosa.'
  },
  nueva_york_puente_brooklyn: {
    id: 'nueva_york_puente_brooklyn',
    title: 'Puente de Brooklyn (Nueva York, EE. UU.)',
    series: 'Ciudades Enlatadas',
    image: 'assets/photos/nueva_york_puente_brooklyn.jpg',
    canDefault: 'panoramica',
    lightCondition: '🌤️ Brisa marina del East River y cables de acero',
    idealTime: 15.0,
    timeTolerance: 3.5,
    hint: 'Los cables trazan una fuga infinita. Tiempo de cocción: entre 13 y 18 segundos.',
    lore: 'La lata sujetada a la barandilla; corredores y ciclistas pasan sin salir en la foto.'
  },
  londres_piccadilly: {
    id: 'londres_piccadilly',
    title: 'Piccadilly Circus (Londres, Reino Unido)',
    series: 'Europa Enlatada',
    image: 'assets/photos/londres_piccadilly.jpg',
    canDefault: 'cuadrada',
    lightCondition: '☁️ Cielo encapotado londinense y pantallas luminosas',
    idealTime: 24.0,
    timeTolerance: 5.5,
    hint: 'La densa capa de nubes exige paciencia. Fuego muy lento: entre 20 y 28 segundos.',
    lore: 'El bullicio de los autobuses rojos se condensa en manchas de luz.'
  },
  lisboa_puente_25_abril: {
    id: 'lisboa_puente_25_abril',
    title: 'Puente 25 de Abril y el Tajo (Lisboa, Portugal)',
    series: 'Europa Enlatada',
    image: 'assets/photos/lisboa_puente_25_abril.jpg',
    canDefault: 'panoramica',
    lightCondition: '☀️ Luz atlántica brillante sobre el estuario',
    idealTime: 11.0,
    timeTolerance: 2.8,
    hint: 'El reflejo del río multiplica la exposición. Cocción ágil: entre 9 y 13 segundos.',
    lore: 'La lata panorámica curva el inmenso puente rojo hasta unir las dos orillas.'
  },
  amsterdam_canales: {
    id: 'amsterdam_canales',
    title: 'Canales y Puentes (Ámsterdam, Países Bajos)',
    series: 'Europa Enlatada',
    image: 'assets/photos/amsterdam_canales.jpg',
    canDefault: 'cilindrica',
    lightCondition: '⛅ Luz norteña filtrada entre árboles y agua',
    idealTime: 17.0,
    timeTolerance: 4.0,
    hint: 'El vaivén del agua suaviza los reflejos. Fuego reposado: entre 14 y 20 segundos.',
    lore: 'Las bicicletas y barcos se vuelven estelas suaves mientras las casas permanecen.'
  },
  brujas_canales: {
    id: 'brujas_canales',
    title: 'Muelles medievales (Brujas, Bélgica)',
    series: 'Europa Enlatada',
    image: 'assets/photos/brujas_canales.jpg',
    canDefault: 'cuadrada',
    lightCondition: '🌥️ Cielo gris flamenco sobre fachadas escalonadas',
    idealTime: 21.0,
    timeTolerance: 5.0,
    hint: 'La atmósfera flamenca requiere tiempo. Cocción reposada: entre 18 y 25 segundos.',
    lore: 'Una lata de té capturó la quietud de los cisnes y los ladrillos centenarios.'
  }
};

window.FOTOLATERAS_CATALOG = FOTOLATERAS_CATALOG;
