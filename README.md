# 🥫 ESTENOPO

Simulador web de **fotografía estenopeica** (cámara de lata): expone a la luz, revela en el cuarto oscuro y positiva tu copia en papel baritado.

> Homenaje al proyecto artístico **Fotolateras** de Lola Barcia Albacar y Marinela Forcadell Breva (*Ciudades Enlatadas*).

## Qué hace

La app reproduce el flujo analógico completo:

1. **La lata al sol (exposición)**
   - Elige una escena real o usa tu **cámara en vivo** (frontal/trasera en móvil).
   - Crea y guarda **tus propias cámaras estenopeicas** (nombre, distancia focal y diámetro del estenopo). La app calcula el **número f (f = focal/diámetro)** y muestra el diámetro óptimo (Lord Rayleigh).
   - Elige o guarda **papeles fotosensibles** (ISO, factor de reciprocidad de Schwarzschild, formato). Por defecto: *Ilford Harman Direct Positive FB 4x5"*.
   - Mide la luz en vivo con la cámara del dispositivo (fotómetro de luminancia lineal ponderada al centro) y calcula la exposición recomendada a partir de la EV medida, el f/ de tu cámara y el papel: `t = (N² / 2^EV) * (100/ISO)`, con corrección de reciprocidad `t_corr = t^(1/p)` (p ≤ 1, para t ≥ 1 s). Incluye una **compensación EV** para calibrar el fotómetro según el dispositivo o la escena.
   - Abre el estenopo destapando la cinta y controla el tiempo de exposición. Si la exposición real supera 120 s, el simulador acorta el objetivo jugable y lo indica.
   - En modo cámara en vivo la imagen se **acumula frame a frame en luz lineal**: lo que se mueve se desvanece (efecto fantasma de larga exposición) y la densidad del negativo responde al tiempo respecto a la exposición recomendada.

2. **Laboratorio rojo (revelado)**
   - Revelador: la imagen aparece poco a poco.
   - Baño de paro: detiene el proceso (si tardas, aparece velo químico).
   - Fijador: hace la imagen permanente.
   - Controles de agitado y virado (B/N, té/café, selenio).

3. **El tendedero (resultado)**
   - Positivado por contacto.
   - Diagnóstico de exposición y revelado.
   - Descarga en PNG con metadatos de cámara y papel.

## Ejecutar en local

Es una app estática (sin dependencias ni build).

```bash
# Opción 1: Python
python3 -m http.server 8080

# Opción 2: Node
npx serve .
```

Abre: <http://localhost:8080>

## Estructura

```text
.
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── audio.js          # Efectos de sonido (Web Audio API)
│   ├── photo-catalog.js  # Escenas y metadatos de luz (EV)
│   ├── exposure.js       # Fórmulas de exposición + CRUD de cámaras/papeles (localStorage)
│   ├── light-meter.js    # Fotómetro: sRGB→luz lineal, EV100 y lux aproximados
│   ├── pinhole-engine.js # Simulación óptica/exposición/negativo
│   ├── darkroom.js       # Química de revelado y positivado
│   └── app.js            # Controlador UI
└── assets/
    └── photos/           # Imágenes de referencia locales
```

## Notas técnicas

- Canvas 2D para la simulación de negativo/positivo y viñeteo.
- Fotómetro: des-gamma sRGB a luminancia lineal, medición ponderada al centro con recorte 5–95 %, `EV100 = log2(Y/0.18) + 14.5 + compensación` (calibrada para luz diurna; la compensación se guarda en `localStorage`).
- Cálculo de exposición: `N=f/d`, `t=(N²/2^EV)*(100/ISO)`, reciprocidad de Schwarzschild `t_corr=t^(1/p)`.
- El negativo acumula luz lineal y aplica `H = (L/L_ref) * (t/t_objetivo)` con curva exponencial (toe/hombro), de modo que el resultado depende del tiempo real respecto al recomendado.
- Cámaras y papeles guardados en `localStorage` (sin backend).
- Web Audio API para sonidos ambientales (con degradación silenciosa si no está disponible).
- `getUserMedia` para el modo cámara en vivo (requiere permiso del navegador; funciona en `localhost` o HTTPS). Soporta selección frontal/trasera.
- Sin dependencias externas salvo las fuentes de Google Fonts.

## Créditos y aviso

- Concepto/homenaje: **Lola Barcia Albacar** y **Marinela Forcadell Breva** (Fotolateras).
- Las fotografías incluidas en `assets/photos/` se usan como material local de referencia para la simulación de este proyecto. Verifica su licencia/autoría antes de redistribuirlas públicamente.

## Mejoras aplicadas respecto al prototipo original

- Proyecto limpio (una sola versión canónica).
- Reinicio de sesión completo (estado del motor, laboratorio y UI).
- Bloqueo de cambios de escena/lata durante la exposición.
- Acumulación real de frames en modo webcam (fantasmas/estelas por movimiento).
- Manejo básico de errores de carga de imagen y soporte de audio/webcam.
- Mejoras de accesibilidad (etiquetas, `aria-live`, foco visible, teclado).
- README y metadatos actualizados.
