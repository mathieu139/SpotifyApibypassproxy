// Configuration
const TOKEN_SERVER = 'http://localhost:3000'; // Serveur de token
const LOCK_CODE = '653852'; // code à 6 chiffres (modifiez si besoin)

// Éléments DOM
const lockScreen = document.getElementById('lock-screen');
const lockInput = document.getElementById('lock-code');
const lockSubmit = document.getElementById('lock-submit');
const lockError = document.getElementById('lock-error');

const loginSection = document.getElementById('login-section');
const profileSection = document.getElementById('profile-section');
const profileImage = document.getElementById('profile-image');
const profileName = document.getElementById('profile-name');
const profileEmail = document.getElementById('profile-email');
const topTracksList = document.getElementById('top-tracks');
const topArtistsList = document.getElementById('top-artists');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const searchResults = document.getElementById('search-results');
const playerDiv = document.getElementById('player');
const playBtn = document.getElementById('play-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const playerCover = document.getElementById('player-cover');
const playerName = document.getElementById('player-name');
const playerArtist = document.getElementById('player-artist');
const progressBar = document.getElementById('progress-bar');
const currentTimeEl = document.getElementById('current-time');
const totalTimeEl = document.getElementById('total-time');

let player = null;
let deviceId = null;
let isPlaying = false;
let cachedToken = null;

// Obtenir le token depuis le serveur
async function getToken() {
    try {
        const response = await fetch(`${TOKEN_SERVER}/token`);
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error);
        }
        
        cachedToken = data.access_token;
        return cachedToken;
    } catch (error) {
        console.error('Erreur token:', error);
        loginSection.innerHTML = `
            <p style="color: #ff6b6b;">❌ Impossible de se connecter au serveur de token.</p>
            <p>Assurez-vous que le serveur tourne sur ${TOKEN_SERVER}</p>
            <p><code>npm start</code></p>
        `;
        throw error;
    }
}

// Afficher la section profil
function showProfileSection() {
    loginSection.classList.add('hidden');
    profileSection.classList.remove('hidden');
}

// Appel API Spotify
async function fetchSpotify(endpoint) {
    const token = cachedToken || await getToken();
    const response = await fetch(`https://api.spotify.com/v1${endpoint}`, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });

    if (response.status === 401) {
        // Token expiré, en demander un nouveau
        cachedToken = null;
        const newToken = await getToken();
        return fetchSpotify(endpoint);
    }

    return response.json();
}

// Charger le profil utilisateur
async function loadProfile() {
    try {
        const profile = await fetchSpotify('/me');
        profileName.textContent = profile.display_name || 'Utilisateur Spotify';
        profileEmail.textContent = profile.email || '';
        profileImage.src = profile.images?.[0]?.url || 'https://via.placeholder.com/120?text=👤';
    } catch (error) {
        console.error('Erreur profil:', error);
    }
}

// Charger les top titres
async function loadTopTracks() {
    try {
        const data = await fetchSpotify('/me/top/tracks?limit=5&time_range=short_term');
        topTracksList.innerHTML = data.items.map((track, index) => `
            <li>
                <span class="rank">${index + 1}</span>
                <img src="${track.album.images[2]?.url || ''}" alt="${track.name}">
                <div class="track-info">
                    <div class="track-name">${track.name}</div>
                    <div class="track-artist">${track.artists.map(a => a.name).join(', ')}</div>
                </div>
            </li>
        `).join('');
    } catch (error) {
        console.error('Erreur top tracks:', error);
        topTracksList.innerHTML = '<li>Impossible de charger les titres</li>';
    }
}

// Charger les top artistes
async function loadTopArtists() {
    try {
        const data = await fetchSpotify('/me/top/artists?limit=5&time_range=short_term');
        topArtistsList.innerHTML = data.items.map((artist, index) => `
            <li>
                <span class="rank">${index + 1}</span>
                <img src="${artist.images[2]?.url || ''}" alt="${artist.name}">
                <div class="artist-info">
                    <div class="artist-name">${artist.name}</div>
                    <div class="artist-genres">${artist.genres.slice(0, 2).join(', ') || 'Genre inconnu'}</div>
                </div>
            </li>
        `).join('');
    } catch (error) {
        console.error('Erreur top artists:', error);
        topArtistsList.innerHTML = '<li>Impossible de charger les artistes</li>';
    }
}

// Initialisation
async function init() {
    try {
        // Obtenir le token depuis le serveur
        await getToken();
        
        // Afficher la section profil et charger les données
        showProfileSection();
        await Promise.all([
            loadProfile(),
            loadTopTracks(),
            loadTopArtists()
        ]);
        
        // Initialiser le lecteur si le SDK est prêt
        if (window.Spotify) {
            initPlayer();
        }
    } catch (error) {
        console.error('Erreur initialisation:', error);
    }
}

// Initialiser le Web Playback SDK
function initPlayer() {
    if (!cachedToken) return;

    player = new Spotify.Player({
        name: 'Spotify Web App',
        getOAuthToken: async cb => { 
            const token = cachedToken || await getToken();
            cb(token); 
        },
        volume: 0.5
    });

    player.addListener('ready', ({ device_id }) => {
        console.log('Lecteur prêt avec Device ID', device_id);
        deviceId = device_id;
        playerDiv.classList.remove('hidden');
    });

    player.addListener('not_ready', ({ device_id }) => {
        console.log('Device ID hors ligne', device_id);
    });

    player.addListener('player_state_changed', state => {
        if (!state) return;
        
        const track = state.track_window.current_track;
        isPlaying = !state.paused;
        
        playerName.textContent = track.name;
        playerArtist.textContent = track.artists.map(a => a.name).join(', ');
        playerCover.src = track.album.images[0]?.url || '';
        playBtn.textContent = isPlaying ? '⏸' : '▶';
        
        const duration = state.duration;
        const position = state.position;
        progressBar.max = duration;
        progressBar.value = position;
        currentTimeEl.textContent = formatTime(position);
        totalTimeEl.textContent = formatTime(duration);
    });

    player.connect();
}

window.onSpotifyWebPlaybackSDKReady = () => {
    // Le SDK est prêt, initialiser si on a déjà un token
    if (cachedToken) {
        initPlayer();
    }
};

// Formater le temps en mm:ss
function formatTime(ms) {
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Jouer un titre
async function playTrack(uri) {
    if (!deviceId) {
        alert('Lecteur non prêt. Veuillez patienter...');
        return;
    }

    const token = cachedToken || await getToken();
    await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ uris: [uri] })
    });
}

// Rechercher des titres
async function searchTracks(query) {
    if (!query.trim()) return;
    
    try {
        const data = await fetchSpotify(`/search?q=${encodeURIComponent(query)}&type=track&limit=10`);
        searchResults.innerHTML = data.tracks.items.map(track => `
            <li class="search-item" data-uri="${track.uri}">
                <img src="${track.album.images[2]?.url || ''}" alt="${track.name}">
                <div class="track-info">
                    <div class="track-name">${track.name}</div>
                    <div class="track-artist">${track.artists.map(a => a.name).join(', ')}</div>
                </div>
                <button class="play-track-btn" data-uri="${track.uri}">▶</button>
            </li>
        `).join('');

        // Ajouter les event listeners pour jouer les titres
        document.querySelectorAll('.play-track-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                playTrack(btn.dataset.uri);
            });
        });
    } catch (error) {
        console.error('Erreur recherche:', error);
    }
}

// Mettre à jour la progress bar
setInterval(() => {
    if (player && isPlaying) {
        player.getCurrentState().then(state => {
            if (state) {
                progressBar.value = state.position;
                currentTimeEl.textContent = formatTime(state.position);
            }
        });
    }
}, 1000);

// Event listeners de fonctionnement
searchBtn.addEventListener('click', () => searchTracks(searchInput.value));
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchTracks(searchInput.value);
});

playBtn.addEventListener('click', () => player?.togglePlay());
prevBtn.addEventListener('click', () => player?.previousTrack());
nextBtn.addEventListener('click', () => player?.nextTrack());

progressBar.addEventListener('input', () => {
    player?.seek(parseInt(progressBar.value));
});

// Event listeners de verrouillage
lockSubmit.addEventListener('click', checkLock);
lockInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') checkLock();
});

// Vérifier état de verrouillage au chargement
if (sessionStorage.getItem('unlocked') === 'true') {
    lockScreen.style.display = 'none';
    init();
} else {
    lockScreen.style.display = 'flex';
}

function checkLock() {
    const code = lockInput.value.trim();
    if (code === LOCK_CODE) {
        lockScreen.style.display = 'none';
        sessionStorage.setItem('unlocked', 'true');
        init();
    } else {
        lockError.textContent = 'Code incorrect';
        lockInput.value = '';
    }
}
