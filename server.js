import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());

// ============================================
// CONFIGURATION - À REMPLIR AVEC VOS VALEURS
// ============================================
const CLIENT_ID = 'VOTRE_CLIENT_ID';
const CLIENT_SECRET = 'VOTRE_CLIENT_SECRET';
const REFRESH_TOKEN = 'VOTRE_REFRESH_TOKEN';
// ============================================

let cachedToken = null;
let tokenExpiry = 0;

// Endpoint pour obtenir un access_token valide
app.get('/token', async (req, res) => {
    try {
        // Si le token est encore valide, le renvoyer
        if (cachedToken && Date.now() < tokenExpiry - 60000) {
            return res.json({ access_token: cachedToken });
        }

        // Sinon, rafraîchir le token
        const params = new URLSearchParams();
        params.append('grant_type', 'refresh_token');
        params.append('refresh_token', REFRESH_TOKEN);

        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Authorization': 'Basic ' + Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64'),
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params
        });

        const data = await response.json();

        if (data.error) {
            console.error('Erreur Spotify:', data);
            return res.status(400).json({ error: data.error_description });
        }

        // Mettre en cache le token
        cachedToken = data.access_token;
        tokenExpiry = Date.now() + (data.expires_in * 1000);

        console.log('Token rafraîchi avec succès');
        res.json({ access_token: cachedToken });

    } catch (error) {
        console.error('Erreur serveur:', error);
        res.status(500).json({ error: 'Erreur serveur' });
    }
});

// Page d'aide pour obtenir le refresh_token initial
app.get('/auth', (req, res) => {
    const scopes = [
        'user-read-private',
        'user-read-email',
        'user-top-read',
        'streaming',
        'user-read-playback-state',
        'user-modify-playback-state'
    ].join(' ');

    const authUrl = `https://accounts.spotify.com/authorize?client_id=${CLIENT_ID}&response_type=code&redirect_uri=http://localhost:3000/callback&scope=${encodeURIComponent(scopes)}`;
    
    res.send(`
        <h1>Étape 1: Autoriser l'application</h1>
        <p><a href="${authUrl}">Cliquez ici pour vous connecter à Spotify</a></p>
    `);
});

// Callback pour récupérer le refresh_token
app.get('/callback', async (req, res) => {
    const code = req.query.code;

    if (!code) {
        return res.send('Erreur: pas de code reçu');
    }

    try {
        const params = new URLSearchParams();
        params.append('grant_type', 'authorization_code');
        params.append('code', code);
        params.append('redirect_uri', 'http://localhost:3000/callback');

        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Authorization': 'Basic ' + Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64'),
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: params
        });

        const data = await response.json();

        if (data.error) {
            return res.send(`Erreur: ${data.error_description}`);
        }

        res.send(`
            <h1>✅ Authentification réussie!</h1>
            <h2>Copiez ce REFRESH_TOKEN dans server.js :</h2>
            <textarea style="width:100%;height:100px;font-family:monospace">${data.refresh_token}</textarea>
            <h3>Access Token (temporaire) :</h3>
            <textarea style="width:100%;height:60px;font-family:monospace">${data.access_token}</textarea>
            <p>Redémarrez le serveur après avoir ajouté le REFRESH_TOKEN.</p>
        `);

    } catch (error) {
        res.send(`Erreur: ${error.message}`);
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`\n🎵 Serveur Spotify Token démarré sur http://localhost:${PORT}`);
    console.log(`\n📋 Instructions:`);
    console.log(`   1. Configurez CLIENT_ID et CLIENT_SECRET dans server.js`);
    console.log(`   2. Allez sur http://localhost:${PORT}/auth pour obtenir le REFRESH_TOKEN`);
    console.log(`   3. Ajoutez le REFRESH_TOKEN dans server.js et redémarrez`);
    console.log(`   4. Ouvrez le site sur http://localhost:5500\n`);
});
