import * as THREE from 'three';

export class ParallaxBackground {
    private scene: THREE.Scene;
    private layers: { mesh: THREE.Mesh, speed: number, offset: number }[] = [];

    constructor(scene: THREE.Scene) {
        this.scene = scene;
        this.initLayers();
    }

    private initLayers() {
        // Layer 1: Distant Clouds (Slow, Far)
        this.createCloudLayer(0x88CCFF, 0.8, 15, -50);

        // Layer 2: Closer Clouds (Faster, Nearer)
        this.createCloudLayer(0xFFFFFF, 0.5, 10, -30);

        // Stars (High altitude)
        this.createStars();
    }

    private createCloudLayer(color: number, speed: number, count: number, z: number) {
        const geometry = new THREE.CircleGeometry(2, 8);
        const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4 });

        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(geometry, material);
            const x = (Math.random() - 0.5) * 30;
            const offset = (Math.random() - 0.5) * 40; // Vertical spread

            mesh.position.set(x, offset, z);

            const s = 1 + Math.random() * 2;
            mesh.scale.set(s, s * 0.6, 1); // Flattened clouds

            this.scene.add(mesh);
            this.layers.push({ mesh, speed, offset });
        }
    }

    private createStars() {
        const geometry = new THREE.BufferGeometry();
        const vertices = [];
        for (let i = 0; i < 1000; i++) {
            vertices.push((Math.random() - 0.5) * 100); // x
            vertices.push(200 + Math.random() * 20000); // y (start high)
            vertices.push(-60); // z
        }
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        const material = new THREE.PointsMaterial({ color: 0xFFFFFF, size: 0.4 });
        const stars = new THREE.Points(geometry, material);
        this.scene.add(stars);
    }

    update(cameraY: number) {
        this.layers.forEach(layer => {
            // Calculate world position based on camera position and parallax speed
            // speed 1.0 = moves with camera (static background)
            // speed 0.0 = stationary in world
            // We want clouds to move WITH camera but slower, so they appear distant.
            // Actually, usually distant objects move slower on screen.
            // If camera moves UP, distant objects should move DOWN on screen.
            // World Pos = Offset + CameraY * Speed.
            // If Speed = 0.9, it moves up almost as fast as camera -> moves down slowly on screen.

            let y = layer.offset + cameraY * layer.speed;

            // Wrap around logic relative to camera
            const dist = y - cameraY;
            const range = 25; // View height approx 18, so 25 is safe buffer

            if (dist < -range) {
                layer.offset += range * 2;
                y = layer.offset + cameraY * layer.speed;
            } else if (dist > range) {
                layer.offset -= range * 2;
                y = layer.offset + cameraY * layer.speed;
            }

            layer.mesh.position.y = y;
        });
    }
}
