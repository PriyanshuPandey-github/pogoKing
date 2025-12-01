import * as THREE from 'three';
import { Platform, PlatformType } from '../entities/Platform';
import { Item, ItemType } from '../entities/Item';
import { Enemy, EnemyType } from '../entities/Enemy';

export class LevelGenerator {
    public platforms: Platform[] = [];
    public items: Item[] = [];
    public enemies: Enemy[] = [];
    private scene: THREE.Scene;
    private lastSpawnY: number = -6;
    private spawnInterval: number = 4;

    constructor(scene: THREE.Scene) {
        this.scene = scene;
        this.reset();
    }

    reset() {
        this.lastSpawnY = -6;

        // Clear existing
        this.platforms.forEach(p => this.scene.remove(p.mesh));
        this.platforms = [];
        this.items.forEach(i => this.scene.remove(i.mesh));
        this.items = [];
        this.enemies.forEach(e => this.scene.remove(e.mesh));
        this.enemies = [];

        // Initial platforms
        this.spawnPlatform(0, -3);
        this.spawnPlatform(2, 0);
        this.spawnPlatform(-2, 3);
    }

    update(playerY: number, time: number) {
        // Spawn new platforms
        const spawnLimit = playerY + 20;

        while (this.lastSpawnY < spawnLimit) {
            this.lastSpawnY += this.spawnInterval + (Math.random() * 2 - 1);

            const type = this.determinePlatformType(this.lastSpawnY);
            const x = (Math.random() * 16) - 8;

            this.spawnPlatform(x, this.lastSpawnY, type);

            // Chance to spawn item
            if (Math.random() < 0.2) {
                this.spawnItem(x, this.lastSpawnY + 1.5);
            }

            // Chance to spawn enemy
            if (this.lastSpawnY > 200 && Math.random() < 0.15) {
                this.spawnEnemy(this.lastSpawnY + 3);
            }
        }

        // Update Entities
        this.platforms.forEach(p => p.update(time));
        this.enemies.forEach(e => e.update(time));

        // Cleanup
        // Keep platforms much lower to allow for falling
        const cleanupLimit = playerY - 100;

        this.platforms = this.platforms.filter(p => {
            if (p.mesh.position.y < cleanupLimit) {
                this.scene.remove(p.mesh);
                return false;
            }
            return true;
        });

        this.items = this.items.filter(i => {
            if (i.isCollected || i.mesh.position.y < cleanupLimit) {
                this.scene.remove(i.mesh);
                return false;
            }
            return true;
        });

        this.enemies = this.enemies.filter(e => {
            if (e.isDead || e.mesh.position.y < cleanupLimit) {
                this.scene.remove(e.mesh);
                return false;
            }
            return true;
        });
    }

    private determinePlatformType(y: number): PlatformType {
        const rand = Math.random();
        if (y < 200) {
            if (rand > 0.9) return PlatformType.Bouncy;
            return PlatformType.Solid;
        } else if (y < 800) {
            if (rand > 0.8) return PlatformType.Unstable;
            if (rand > 0.95) return PlatformType.Bouncy;
            return PlatformType.Solid;
        } else {
            if (rand > 0.7) return PlatformType.Unstable;
            if (rand > 0.9) return PlatformType.Breakable;
            return PlatformType.Solid;
        }
    }

    private spawnPlatform(x: number, y: number, type: PlatformType = PlatformType.Solid) {
        const platform = new Platform(type);
        platform.mesh.position.set(x, y, 0);
        platform.startX = x;

        if (Math.random() < 0.2) {
            platform.moveSpeed = 1 + Math.random() * 2;
            platform.moveRange = 2 + Math.random() * 3;
        }

        this.scene.add(platform.mesh);
        this.platforms.push(platform);
    }

    private spawnItem(x: number, y: number) {
        const rand = Math.random();
        let type = ItemType.Spring;
        if (rand > 0.95) type = ItemType.Rocket;
        else if (rand > 0.8) type = ItemType.Gas;
        else if (rand > 0.6) type = ItemType.Repair;

        const item = new Item(type, x, y);
        this.scene.add(item.mesh);
        this.items.push(item);
    }

    private spawnEnemy(y: number) {
        const x = (Math.random() * 14) - 7;
        let type = EnemyType.Bird;
        if (y > 20000) type = EnemyType.Satellite;
        else if (y > 2000) type = EnemyType.Drone;

        const enemy = new Enemy(type, x, y);
        this.scene.add(enemy.mesh);
        this.enemies.push(enemy);
    }
}
