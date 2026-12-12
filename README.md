# Onda

Abre el acceso directo Onda o dist/Onda/Onda.exe. Para unirte pulsa Unirme y pega la invitación. Para alojar una sala usa Crear. Usa auriculares. En Chrome o Edge escribe tu alias, crea la sala y permite el micrófono. Espera unos segundos y comparte únicamente el enlace de Copiar enlace. El de la consola es privado. El invitado abre el enlace en su navegador, sin instalar nada.

Al cerrar la sala se desconectan todos. Cierra la ventana de Onda para detener el servidor. Si desmarcas internet, abre la invitación en otra pestaña del mismo equipo.

El servidor Node escucha en 127.0.0.1:38471 o en otro puerto libre si ya está ocupado. Un Quick Tunnel de Cloudflare publica la web y la señalización. La voz viaja entre navegadores en malla con STUN de Google, sin TURN. Si falla la conexión directa o tarda más de 8 segundos, el modo Vía servidor usa el WebSocket de la sala y PCM mono a 48 kHz. Consume alrededor de 1 Mbps por dirección y participante remoto, con mayor latencia y sin cifrado de extremo a extremo a través de Cloudflare. El enlace da acceso a cualquiera que lo tenga. Solo para pruebas con personas de confianza.

Para reinstalar en Windows x64 usa Node 22 o superior, npm ci y coloca el binario oficial cloudflared-windows-amd64.exe de Cloudflare en esta carpeta como cloudflared.exe. npm test requiere Chrome y usa micrófonos simulados.

Para desarrollar usa npm start. Con la app cerrada ejecuta npm run build para generar dist/Onda en Windows x64. Mantén juntos todos los archivos de esa carpeta. El ejecutable es portable y no está firmado.
El chat de sala admite 1000 caracteres por mensaje. Los últimos 100 mensajes se mantienen en memoria y se muestran a nuevos participantes hasta cerrar la sala. No hay cifrado de extremo a extremo en el chat.
