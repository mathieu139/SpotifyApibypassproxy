# Spotify App

Une application web simple qui utilise l'API Spotify.

## Configuration

### 1. Créer une application Spotify

1. Allez sur [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Connectez-vous avec votre compte Spotify
3. Cliquez sur "Create App"
4. Remplissez les informations :
   - App name: `Mon App Spotify`
   - App description: `Application web simple`
   - Redirect URI: `http://localhost:5500/index.html`
5. Cochez "Web API"
6. Acceptez les conditions et créez l'app

### 2. Configurer l'application

1. Copiez le **Client ID** depuis le dashboard Spotify
2. Ouvrez `app.js` et remplacez `VOTRE_CLIENT_ID` par votre Client ID :

```javascript
const CLIENT_ID = 'votre_client_id_ici';
```

### 3. Lancer l'application

Vous avez besoin d'un serveur HTTP local. Options :

**Avec VS Code (Live Server) :**
1. Installez l'extension "Live Server"
2. Clic droit sur `index.html` → "Open with Live Server"

**Avec Python :**
```bash
python -m http.server 5500
```

**Avec Node.js :**
```bash
npx serve -l 5500
```

Puis ouvrez `http://localhost:5500/index.html`

## Fonctionnalités

- 🔐 Connexion OAuth avec Spotify
- 👤 Affichage du profil utilisateur
- 🎧 Top 5 des titres écoutés
- 🎤 Top 5 des artistes écoutés

## Technologies

- HTML5
- CSS3
- JavaScript (Vanilla)
- API Spotify Web

## Note

Le token d'accès expire après 1 heure. Reconnectez-vous si nécessaire.
