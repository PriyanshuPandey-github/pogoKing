import * as THREE from 'three';

export class ParticleSystem {
    private particles: Particle[] = [];
    private scene: THREE.Scene;

    constructor(scene: THREE.Scene) {
        this.scene = scene;
    }

    spawn(x: number, y: number, color: number, count: number = 5) {
        for (let i = 0; i < count; i++) {
            const p = new Particle(x, y, color);
            this.scene.add(p.mesh);
            this.particles.push(p);
        }
    }

    update(deltaTime: number) {
        this.particles = this.particles.filter(p => {
            p.update(deltaTime);
            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                return false;
            }
            return true;
        });
    }

    reset() {
        this.particles.forEach(p => this.scene.remove(p.mesh));
        this.particles = [];
    }
}

class Particle {
    public mesh: THREE.Mesh;
    public velocity: THREE.Vector2;
    public life: number;

    constructor(x: number, y: number, color: number) {
        const size = 0.1 + Math.random() * 0.2;
        const geometry = new THREE.BoxGeometry(size, size, 0.1);
        const material = new THREE.MeshBasicMaterial({ color: color, transparent: true });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.set(x, y, 0);

        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 3;
        this.velocity = new THREE.Vector2(Math.cos(angle) * speed, Math.sin(angle) * speed);

        this.life = 0.5 + Math.random() * 0.5; // Seconds
    }

    update(dt: number) {
        this.life -= dt;
        this.velocity.y -= 15 * dt; // Gravity
        this.mesh.position.x += this.velocity.x * dt;
        this.mesh.position.y += this.velocity.y * dt;

        // Fade out/Shrink
        this.mesh.scale.setScalar(Math.max(0, this.life));
        (this.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, this.life);
    }
}
