import * as THREE from 'three';

export enum ItemType {
    Spring = 'Spring', // Small jump boost
    Gas = 'Gas',       // Big jump boost
    Rocket = 'Rocket', // Huge boost
    Repair = 'Repair'  // Restore durability
}

export class Item {
    public mesh: THREE.Mesh;
    public type: ItemType;
    public value: number;
    public isCollected: boolean = false;

    constructor(type: ItemType, x: number, y: number) {
        this.type = type;

        let color = 0xFFFFFF;
        let size = 0.5;

        switch (type) {
            case ItemType.Spring:
                color = 0xFFFF00; // Yellow
                this.value = 1.1; // +10%
                break;
            case ItemType.Gas:
                color = 0xFFA500; // Orange
                this.value = 1.4; // +40%
                break;
            case ItemType.Rocket:
                color = 0xFF0000; // Red
                this.value = 2.0; // +100%
                break;
            case ItemType.Repair:
                color = 0x00FF00; // Green
                this.value = 50; // +50 durability
                break;
        }

        const geometry = new THREE.SphereGeometry(size);
        const material = new THREE.MeshBasicMaterial({ color });
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.set(x, y, 0);
    }
}
