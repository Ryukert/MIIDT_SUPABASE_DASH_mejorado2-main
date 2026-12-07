# MIIDT · Dashboard de monitoreo de salud estructural

Tablero web para ver en vivo y consultar el histórico de acelerómetros usados en
monitoreo de salud estructural (SHM). Lee los datos de **Supabase** o de
**Firebase Realtime Database**.

## Qué hace

- Gráficas en tiempo real e históricas de los ejes X/Y de tres sensores:
  dos MPU9250 y el LSM6DSOX del Arduino Nano RP2040 Connect
- Valor RMS actual, línea base y la razón entre ambos
- Filtros por dispositivo (PC o Raspberry Pi), sensor, fecha y hora
- Exportación a CSV y Excel
- Simulador integrado para probarlo sin hardware

## Cómo usarlo

Es un sitio estático (HTML, CSS y JavaScript con Chart.js y Tailwind), sin paso de compilación.

1. Sirve la carpeta con cualquier servidor local, por ejemplo `python -m http.server`, y abre `http://localhost:8000`.
2. Elige la fuente (Supabase o Firebase), escribe tus propias credenciales y pulsa **Conectar**.
   Las credenciales se guardan solo en tu navegador.
3. Sin base de datos, activa el **Simulador**.

El despliegue en Vercel está descrito en [README_DEPLOY.md](README_DEPLOY.md).
