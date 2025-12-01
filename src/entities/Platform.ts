import * as THREE from 'three';

export enum PlatformType {
    Solid = 'Solid',
    Unstable = 'Unstable',
    Bouncy = 'Bouncy',
    Magnetic = 'Magnetic',
    Breakable = 'Breakable'
}

export class Platform {
    public mesh: THREE.Mesh;
    public type: PlatformType;
    public isBroken: boolean = false;
    public width: number;
    public height: number;

    public startX: number;
    public moveSpeed: number = 0;
    public moveRange: number = 0;
    private timeOffset: number;

    constructor(type: PlatformType, width: number = 4, height: number = 0.5) {
        this.type = type;
        this.width = width;
        this.height = height;

        this.startX = 0; // Will be set after instantiation usually, or we can add to constructor
        this.timeOffset = Math.random() * 100;

        const geometry = new THREE.BoxGeometry(width, height, 1);
        const material = new THREE.MeshBasicMaterial({ color: this.getColorByType(type) });
        this.mesh = new THREE.Mesh(geometry, material);
    }

    public update(time: number) {
        if (this.moveSpeed !== 0) {
            this.mesh.position.x = this.startX + Math.sin(time * this.moveSpeed + this.timeOffset) * this.moveRange;
        }
    }

    private getColorByType(type: PlatformType): number {
        switch (type) {
            case PlatformType.Solid: return 0x888888; // Grey
            case PlatformType.Unstable: return 0xA52A2A; // Brown
            case PlatformType.Bouncy: return 0x00FF00; // Green
            case PlatformType.Magnetic: return 0x0000FF; // Blue
            case PlatformType.Breakable: return 0xADD8E6; // Light Blue
            default: return 0xFFFFFF;
        }
    }

    // Returns bounce multiplier. 0 means no bounce (broken or fall through).
    onLand(fallHeight: number): number {
        if (this.isBroken) return 0;

        // Logic based on requirements
        // Solid: Breaks if fall > 100m
        if (this.type === PlatformType.Solid) {
            if (fallHeight > 100) {
                this.break();
                return 0;
            }
            return 1.0;
        }

        // Unstable: Breaks if fall > 60m, or after one use
        if (this.type === PlatformType.Unstable) {
            if (fallHeight > 60) {
                this.break();
                return 0;
            }
            // One-time boost then break
            this.break();
            return 1.2; // 20% boost
        }

        // Bouncy: Multiplies jump
        if (this.type === PlatformType.Bouncy) {
            return 1.4;
        }

        // Breakable: Breaks on heavy impact (let's say > 20m for now, or any impact?)
        // "Breaks on any heavy impact; safe if approached slowly."
        if (this.type === PlatformType.Breakable) {
            if (fallHeight > 20) {
                this.break();
                return 0;
            }
            return 1.0;
        }

        // Magnetic: Standard bounce but maybe logic handled in Player for "sticking"
        if (this.type === PlatformType.Magnetic) {
            return 1.0;
        }

        return 1.0;
    }

    break() {
        this.isBroken = true;
        this.mesh.visible = false; // Simple visual break
        // TODO: Add particle effect or animation
    }
}
