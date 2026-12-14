# Onda

Abre el acceso directo Onda o dist/Onda/Onda.exe. Para unirte pulsa Unirme y pega la invitación. Para alojar una sala usa Crear. Usa auriculares. En Chrome o Edge escribe tu alias, crea la sala y permite el micrófono. Espera unos segundos y comparte únicamente el enlace de Copiar enlace. El de la consola es privado. El invitado abre el enlace en su navegador, sin instalar nada.

Al cerrar la sala se desconectan todos. Cierra la ventana de Onda para detener el servidor. Si desmarcas internet, abre la invitación en otra pestaña del mismo equipo.

El servidor Node escucha en 127.0.0.1:38471 o en otro puerto libre si ya está ocupado. Un Quick Tunnel de Cloudflare publica la web y la señalización. La voz viaja entre navegadores en malla con STUN de Google, sin TURN. Si falla la conexión directa o tarda más de 8 segundos, el modo Vía servidor usa el WebSocket de la sala y PCM mono a 48 kHz. Consume alrededor de 1 Mbps por dirección y participante remoto, con mayor latencia y sin cifrado de extremo a extremo a través de Cloudflare. El enlace da acceso a cualquiera que lo tenga. Solo para pruebas con personas de confianza.

Para reinstalar en Windows x64 usa Node 22 o superior, npm ci y coloca el binario oficial cloudflared-windows-amd64.exe de Cloudflare en esta carpeta como cloudflared.exe. npm test requiere Chrome y usa micrófonos simulados.

Para desarrollar usa npm start. Con la app cerrada ejecuta npm run build para generar dist/Onda en Windows x64. Mantén juntos todos los archivos de esa carpeta. El ejecutable es portable y no está firmado.
El chat de sala admite 1000 caracteres por mensaje. Los últimos 100 mensajes se mantienen en memoria y se muestran a nuevos participantes hasta cerrar la sala. No hay cifrado de extremo a extremo en el chat.

## Onda 1.1.0 · Voz y controles de escritorio

En **Ajustes**, pulsa **Detectar dispositivos** para autorizar el micrófono y elegir entrada y salida. Puedes cambiar el dispositivo y los filtros durante una llamada sin salir. El navegador puede limitar las salidas disponibles. Los ajustes se guardan en el perfil local de cada origen. Una invitación web con otro dominio tendrá preferencias independientes.

- El aro verde indica actividad de audio, incluida cualquier señal ambiental que supere el umbral.
- Puedes desactivar los sonidos de entrada y salida en Ajustes.
- En Windows pulsa el botón del atajo en Ajustes y presiona una letra, número, tecla de función, espacio o flecha, sola o con Ctrl, Alt y Shift. Se guarda automáticamente. Esc cancela la captura. Para hablar, mantén la combinación pulsada. La tecla también llega al juego. El silencio manual prevalece sobre la tecla.
- Para silenciar o reactivar el micrófono, mira la combinación activa junto al medidor. En modo automático Onda intenta Ctrl+Shift+M, Ctrl+Alt+M y Ctrl+Shift+F11, en ese orden. El atajo de silencio solo se registra en la sala y puede impedir que otras aplicaciones reciban esa tecla. Conviene elegir una combinación en lugar de una letra sola. Restablecer atajos devuelve el silencio al modo automático y desactiva pulsar para hablar.
- Al minimizar, Onda sigue conectada y el micrófono conserva su estado. Pulsa el icono de la bandeja para volver. El menú contextual permite silenciar o salir. Puedes desactivar este comportamiento en Ajustes.
- Los invitados web conservan el chat, los filtros, los indicadores y los controles manuales. La bandeja y los atajos globales requieren la aplicación de Windows.

### Pruebas

Ejecuta `npm test` para comprobar dos clientes con audio simulado. En PowerShell, establece `$env:BLOCK_DIRECT=1` para forzar el respaldo. Después de `npm run build`, ejecuta `dist\Onda\Onda.exe --smoke-test --test-controls` para comprobar la integración de escritorio con dispositivos y eventos de tecla simulados. La prueba requiere un atajo disponible.

## Onda 1.2.0 · Chat avanzado

Usa **＋** para adjuntar un archivo o arrástralo al chat. También puedes pegar una captura con **Ctrl + V**. Confirma con **Enviar archivo**. Se admite un archivo a la vez, hasta 5 MB por archivo y 25 MB en total. Las imágenes PNG, JPEG, GIF y WebP tienen vista previa. Los demás archivos se descargan manualmente.

Los adjuntos se guardan en memoria en el PC anfitrión. También pueden descargarlos quienes se incorporen después. Se eliminan cuando el mensaje sale del historial de 100 mensajes o al cerrar la sala. Las copias descargadas permanecen en el equipo de quien las guardó. Solo acepta archivos de personas de confianza. El chat y los adjuntos carecen de cifrado de extremo a extremo.

- Usa **@** para elegir un participante y **☺** para insertar emojis.
- Junto a cada mensaje puedes responder o reaccionar. Pulsa tu reacción para retirarla. El anfitrión puede fijar un mensaje con la bandera y volver a pulsarla para soltarlo.
- La tarjeta de cada enlace muestra su dominio y ruta sin consultar la página. Se abre en el navegador al hacer clic.
- El indicador de escritura desaparece al enviar o dejar de escribir. Activa las notificaciones de chat en Ajustes para recibir avisos en Windows cuando Onda esté en segundo plano.
- Para usar todas las funciones inicia la sala con Onda 1.2.0 y actualiza las aplicaciones de escritorio invitadas. Los invitados web reciben la interfaz del anfitrión.
