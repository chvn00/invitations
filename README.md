# Sitio de invitación

- `/` muestra la invitación (`invitacion/ibm_quantum.pdf`) y el artículo enviado para la selección (`invitacion/q2-wh-quantum.pdf`).
- `/admin` permite cambiarla por otra, con contraseña (opcional).

## Subir a GitHub

Descomprime el proyecto y, desde la carpeta que contiene `sitio-invitacion`:

```
git clone https://github.com/chvn00/invitations.git
cp -R sitio-invitacion/. invitations/
cd invitations
git add .
git commit -m "Sitio de invitación"
git push -u origin HEAD
```

`package.json` debe quedar en la raíz del repositorio.

## Publicar en Railway

1. Crea un proyecto nuevo desde GitHub y elige `chvn00/invitations`.
2. En el servicio, **Settings > Networking > Generate Domain**.

Solo si quieres usar `/admin`: crea la variable `ADMIN_PASSWORD` y conecta un volumen en `/data`. Sin volumen, lo que subas ahí se borra en cada despliegue.

## Probar en tu computador

```
npm install
npm start
```

Abre http://localhost:3000.
