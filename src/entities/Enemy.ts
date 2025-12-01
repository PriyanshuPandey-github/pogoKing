import * as THREE from 'three';

export enum EnemyType {
    Bird = 'Bird',
    Drone = 'Drone',
    Satellite = 'Satellite'
}

export class Enemy {
    public mesh: THREE.Mesh;
    public type: EnemyType;
    public startX: number;
    public speed: number = 2;
    public range: number = 3;
    private timeOffset: number;
    public isDead: boolean = false;

    constructor(type: EnemyType, x: number, y: number) {
        this.type = type;
        this.startX = x;
        this.timeOffset = Math.random() * 100;

        let color = 0xFF0000;
        let size = 0.8;
        let map: THREE.Texture | null = null;

        switch (type) {
            case EnemyType.Bird:
                // Dinosaur replacement
                color = 0xFFFFFF; // White if textured
                const loader = new THREE.TextureLoader();
                map = loader.load('/sprites/dinosaur_enemy.png');
                map.magFilter = THREE.NearestFilter;
                break;
            case EnemyType.Drone:
                color = 0xFFA500; // Orange
                this.speed = 3;
                break;
            case EnemyType.Satellite:
                color = 0x00FFFF; // Cyan
                this.speed = 1;
                this.range = 6;
                break;
        }

        const geometry = new THREE.PlaneGeometry(size, size); // Use Plane for sprites
        const material = new THREE.MeshBasicMaterial({
            color: map ? 0xFFFFFF : color,
            map: map,
            transparent: true,
            side: THREE.DoubleSide
        });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.set(x, y, 0);

        // Flip if moving left? (Simple logic later)
    }

    update(time: number) {
        if (this.isDead) return;
        // Simple sine wave horizontal movement
        this.mesh.position.x = this.startX + Math.sin(time * this.speed + this.timeOffset) * this.range;
    }
}
