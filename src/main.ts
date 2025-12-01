import * as THREE from 'three';
import { Player } from './entities/Player';
import { LevelGenerator } from './systems/LevelGenerator';
import { ParticleSystem } from './systems/ParticleSystem';
import { ParallaxBackground } from './graphics/ParallaxBackground';
import './style.css';

// 1. Select the canvas
const canvas = document.querySelector('#game-canvas') as HTMLCanvasElement;
if (!canvas) {
    throw new Error('Could not find #game-canvas');
}

// 2. Initialize Renderer
const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
});
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setClearColor(0x071924);

// 3. Create Scene
const scene = new THREE.Scene();

// Instantiate Particle System
const particleSystem = new ParticleSystem(scene);

// Instantiate Player
const player = new Player();
scene.add(player.sprite.mesh);

// Level Generator
const levelGenerator = new LevelGenerator(scene);

// Parallax Background
const parallaxBg = new ParallaxBackground(scene);

// ... (Camera setup)

// 4. Create Camera (Orthographic for 2D)
const frustumSize = 18;
const aspect = window.innerWidth / window.innerHeight;
const camera = new THREE.OrthographicCamera(
    (frustumSize * aspect) / -2,
    (frustumSize * aspect) / 2,
    frustumSize / 2,
    frustumSize / -2,
    0.1,
    1000
);
camera.position.z = 10;

// 5. Handle Resize
function onWindowResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;

    camera.left = (frustumSize * aspect) / -2;
    camera.right = (frustumSize * aspect) / 2;
    camera.top = frustumSize / 2;
    camera.bottom = frustumSize / -2;

    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
}

window.addEventListener('resize', onWindowResize);
onWindowResize();

// HUD
const hudDiv = document.createElement('div');
hudDiv.id = 'hud';
hudDiv.style.position = 'absolute';
hudDiv.style.top = '10px';
hudDiv.style.left = '10px';
hudDiv.style.color = 'white';
hudDiv.style.fontFamily = 'monospace';
document.body.appendChild(hudDiv);

function updateHUD() {
    hudDiv.innerText = `Height: ${Math.floor(player.position.y)}m | Durability: ${player.durability}%`;
}

// Game States
enum GameState {
    START,
    PLAYING,
    GAME_OVER
}

let gameState = GameState.START;

// UI Elements
const startScreen = createOverlay('Brave Pogo-Explorer', 'Click to Start', true);
const gameOverScreen = createOverlay('Game Over', 'Click to Restart', false);

function createOverlay(titleText: string, subText: string, visible: boolean) {
    const div = document.createElement('div');
    div.style.position = 'absolute';
    div.style.top = '0';
    div.style.left = '0';
    div.style.width = '100%';
    div.style.height = '100%';
    div.classList.add('overlay'); // Use CSS class
    div.style.display = visible ? 'flex' : 'none';
    div.style.flexDirection = 'column';
    div.style.justifyContent = 'center';
    div.style.alignItems = 'center';
    div.style.color = 'white';
    div.style.zIndex = '10';

    const h1 = document.createElement('h1');
    h1.innerText = titleText;
    h1.style.fontFamily = 'sans-serif';
    h1.style.marginBottom = '20px';
    div.appendChild(h1);

    const p = document.createElement('p');
    p.innerText = subText;
    p.style.fontFamily = 'monospace';
    p.style.fontSize = '1.5rem';
    p.style.cursor = 'pointer';
    div.appendChild(p);

    div.addEventListener('click', () => {
        if (gameState === GameState.START) {
            startGame();
        } else if (gameState === GameState.GAME_OVER) {
            resetGame();
        }
    });

    document.body.appendChild(div);
    return div;
}

function startGame() {
    gameState = GameState.PLAYING;
    startScreen.style.display = 'none';
    gameOverScreen.style.display = 'none';
}

function resetGame() {
    // Reset Player
    player.position.set(0, -6);
    player.velocity.set(0, 0);
    player.durability = 100;
    player.currentJumpMultiplier = 1.0;
    player.lastPeakY = -6;
    player.lastFallDistance = 0;

    // Reset Level
    // Remove all platforms and items
    levelGenerator.platforms.forEach(p => scene.remove(p.mesh));
    levelGenerator.platforms = [];
    levelGenerator.items.forEach(i => scene.remove(i.mesh));
    levelGenerator.items = [];

    // Re-initialize LevelGenerator (hacky way: just reset its state if we exposed it, or create new)
    // Better to add a reset method to LevelGenerator
    levelGenerator.reset();
    particleSystem.reset();

    startGame();
}

// 6. Game Loop
const clock = new THREE.Clock();

function gameLoop() {
    requestAnimationFrame(gameLoop);

    const deltaTime = clock.getDelta();

    if (gameState === GameState.PLAYING) {
        // Update Level
        levelGenerator.update(player.position.y, clock.getElapsedTime());

        // Update Particles
        particleSystem.update(deltaTime);

        // Update Player
        player.updatePhysics(deltaTime, levelGenerator.platforms, levelGenerator.items, levelGenerator.enemies, particleSystem);
        player.updateAnimation(deltaTime);

        // Camera Follow
        camera.position.y = Math.max(0, player.position.y + 2);

        // Update Parallax
        parallaxBg.update(camera.position.y);

        // Dynamic Background & Facts
        updateBackground(player.position.y);
        checkAltitudeFacts(player.position.y);

        updateHUD();

        // Check Game Over (e.g., fall way below camera or durability 0 and stopped)
        if (
            (player.durability <= 0 && Math.abs(player.velocity.y) < 0.1 && Math.abs(player.velocity.x) < 0.1) ||
            player.position.y < -20
        ) {
            gameState = GameState.GAME_OVER;
            const finalHeight = Math.floor(player.position.y);
            const gameOverText = gameOverScreen.querySelector('p');
            if (gameOverText) gameOverText.innerText = `Final Height: ${finalHeight}m\nClick to Restart`;
            gameOverScreen.style.display = 'flex';
        }
    }

    renderer.render(scene, camera);
}

function updateBackground(height: number) {
    const color = new THREE.Color();

    if (height < 200) {
        // Meadow: Sky Blue to Deep Sky Blue
        color.setHSL(0.56, 0.7, 0.8 - (height / 400));
    } else if (height < 2000) {
        // Clouds/High: Deep Blue
        color.setHSL(0.6, 0.5, 0.5 - ((height - 200) / 3600));
    } else {
        // Space: Fade to Black
        color.setHex(0x000000);
    }

    renderer.setClearColor(color);
}

// Altitude Facts
const facts = [
    { height: 0, text: "Meadow: The journey begins." },
    { height: 200, text: "Hills: Watch your step on unstable ground." },
    { height: 800, text: "Cloud Shelf: You are now above the birds." },
    { height: 2000, text: "High Mountain: The air is getting thin." },
    { height: 8848, text: "Everest Summit: Human respiration is difficult here." },
    { height: 20000, text: "Low Orbit: Welcome to space." }
];

let currentFactIndex = -1;

function checkAltitudeFacts(height: number) {
    for (let i = facts.length - 1; i >= 0; i--) {
        if (height >= facts[i].height) {
            if (currentFactIndex !== i) {
                currentFactIndex = i;
                showFact(facts[i].text);
            }
            break;
        }
    }
}

function showFact(text: string) {
    const factDiv = document.getElementById('fact-display') || createFactDisplay();
    factDiv.innerText = text;
    factDiv.style.opacity = '1';
    setTimeout(() => {
        factDiv.style.opacity = '0';
    }, 5000);
}

function createFactDisplay() {
    const div = document.createElement('div');
    div.id = 'fact-display';
    div.style.position = 'absolute';
    div.style.bottom = '20%';
    div.style.width = '100%';
    div.style.textAlign = 'center';
    div.style.color = '#FFD700';
    div.style.fontFamily = 'sans-serif';
    div.style.fontSize = '1.2rem';
    div.style.textShadow = '1px 1px 2px black';
    div.style.transition = 'opacity 1s';
    document.body.appendChild(div);
    return div;
}

gameLoop();
