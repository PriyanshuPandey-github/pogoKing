import * as THREE from 'three';
import { SpriteSheet } from '../graphics/SpriteSheet';
import { Input } from '../core/Input';
import { Platform, PlatformType } from './Platform';
import { Item, ItemType } from './Item';
import { Enemy } from './Enemy';
import { ParticleSystem } from '../systems/ParticleSystem';

export class Player {
    public sprite: SpriteSheet;
    public position: THREE.Vector2;
    public velocity: THREE.Vector2;

    // Pogo stats
    public baseJumpHeight: number = 10;
    public currentJumpMultiplier: number = 1.0;
    public durability: number = 100;

    // Fall tracking
    public lastPeakY: number = -6;
    public lastFallDistance: number = 0;

    private readonly gravity: number = -25;
    private readonly moveSpeed: number = 8;
    private readonly groundY: number = -6;

    public collider: THREE.Box2;

    constructor() {
        this.position = new THREE.Vector2(0, -6);
        this.velocity = new THREE.Vector2(0, 0);

        // 4x4 spritesheet for Minecraft Steve
        this.sprite = new SpriteSheet('/sprites/minecraft_steve.png', 4, 4, 2, 2);
        this.sprite.mesh.position.set(this.position.x, this.position.y, 0);

        // Collider (approximate size)
        this.collider = new THREE.Box2(
            new THREE.Vector2(0, 0),
            new THREE.Vector2(0, 0)
        );
    }

    updatePhysics(deltaTime: number, platforms: Platform[], items: Item[], _enemies: Enemy[], particleSystem: ParticleSystem) {
        // Horizontal Movement
        this.velocity.x = 0;
        if (Input.isLeftPressed()) {
            this.velocity.x = -this.moveSpeed;
            this.sprite.mesh.scale.x = -1;
        } else if (Input.isRightPressed()) {
            this.velocity.x = this.moveSpeed;
            this.sprite.mesh.scale.x = 1;
        }

        // Gravity
        this.velocity.y += this.gravity * deltaTime;

        // Terminal Velocity (max fall speed)
        if (this.velocity.y < -40) {
            this.velocity.y = -40;
        }

        // Update Position
        this.position.x += this.velocity.x * deltaTime;
        this.position.y += this.velocity.y * deltaTime;

        // Track Peak
        if (this.velocity.y <= 0) {
            this.lastPeakY = Math.max(this.lastPeakY, this.position.y);
        }

        // Update Collider
        this.collider.setFromCenterAndSize(this.position, new THREE.Vector2(1, 1.8));

        // Collision Detection (only when falling)
        if (this.velocity.y < 0) {
            this.checkCollisions(platforms, particleSystem);

            // Ground floor fallback
            if (this.position.y <= this.groundY) {
                this.position.y = this.groundY;
                this.handleLanding(null, particleSystem);
            }
        }

        // Item Collision
        this.checkItemCollisions(items, particleSystem);

        // Enemy Collision
        // this.checkEnemyCollisions(enemies, particleSystem);

        // Update Mesh
        this.sprite.mesh.position.set(this.position.x, this.position.y, 0);
    }

    private checkItemCollisions(items: Item[], particleSystem: ParticleSystem) {
        for (const item of items) {
            if (item.isCollected) continue;

            // Convert item Vector3 to Vector2 for distance check (ignore Z)
            const itemPos = new THREE.Vector2(item.mesh.position.x, item.mesh.position.y);
            if (this.position.distanceTo(itemPos) < 1.5) {
                this.collectItem(item, particleSystem);
            }
        }
    }

    /*
    private checkEnemyCollisions(enemies: Enemy[], particleSystem: ParticleSystem) {
        for (const enemy of enemies) {
            if (enemy.isDead) continue;

            const dx = Math.abs(this.position.x - enemy.mesh.position.x);
            const dy = Math.abs(this.position.y - enemy.mesh.position.y);

            // Simple collision box approx
            if (dx < 1.0 && dy < 1.0) {
                // Check if landing on top
                if (this.velocity.y < 0 && this.position.y > enemy.mesh.position.y + 0.5) {
                    // Kill Enemy
                    enemy.isDead = true;
                    enemy.mesh.visible = false;
                    particleSystem.spawn(enemy.mesh.position.x, enemy.mesh.position.y, 0xFF0000, 10); // Red explosion

                    // Bounce
                    this.velocity.y = Math.sqrt(2 * Math.abs(this.gravity) * 8); // Bounce height 8
                    this.lastPeakY = this.position.y + 8;
                } else {
                    // Hit Enemy (Damage)
                    this.durability -= 20;
                    if (this.durability < 0) this.durability = 0;
                    particleSystem.spawn(this.position.x, this.position.y, 0x555555, 5); // Grey smoke

                    // Knockback
                    if (this.position.x < enemy.mesh.position.x) {
                        this.velocity.x = -15;
                    } else {
                        this.velocity.x = 15;
                    }
                    this.velocity.y = 5; // Small bump up
                }
            }
        }
    }
    */

    private collectItem(item: Item, particleSystem: ParticleSystem) {
        item.isCollected = true;
        item.mesh.visible = false;
        particleSystem.spawn(item.mesh.position.x, item.mesh.position.y, 0xFFFF00, 8); // Gold sparkles

        switch (item.type) {
            case ItemType.Spring:
            case ItemType.Gas:
            case ItemType.Rocket:
                this.currentJumpMultiplier *= item.value;
                break;
            case ItemType.Repair:
                this.durability += item.value;
                if (this.durability > 100) this.durability = 100;
                break;
        }
    }

    private checkCollisions(platforms: Platform[], particleSystem: ParticleSystem) {
        for (const platform of platforms) {
            if (platform.isBroken) continue;

            const pPos = platform.mesh.position;
            const pHalfW = platform.width / 2;
            const pHalfH = platform.height / 2;

            // Simple AABB check
            if (
                this.position.x >= pPos.x - pHalfW &&
                this.position.x <= pPos.x + pHalfW &&
                this.position.y - 1 <= pPos.y + pHalfH && // Feet touch top
                this.position.y - 1 >= pPos.y - pHalfH // Feet inside
            ) {
                // Landed
                this.position.y = pPos.y + pHalfH + 1; // Snap to top
                this.handleLanding(platform, particleSystem);
                return;
            }
        }
    }

    private handleLanding(platform: Platform | null, particleSystem: ParticleSystem) {
        // Calculate fall distance
        this.lastFallDistance = this.lastPeakY - this.position.y;

        // Reset peak for next jump
        this.lastPeakY = this.position.y;

        let bounceMultiplier = 1.0;

        if (platform) {
            const wasBroken = platform.isBroken;
            bounceMultiplier = platform.onLand(this.lastFallDistance);

            if (!wasBroken && platform.isBroken) {
                particleSystem.spawn(platform.mesh.position.x, platform.mesh.position.y, 0x8B4513, 10); // Brown debris
            }
        }

        if (bounceMultiplier > 0) {
            // Check durability
            if (this.durability <= 0) {
                // Pogo broken, no bounce
                this.velocity.y = 5; // Small hop
                particleSystem.spawn(this.position.x, this.position.y - 1, 0x888888, 3); // Weak dust
                return;
            }

            // Reduce durability on hard landings
            if (this.lastFallDistance > 60) {
                this.durability -= 10;
                if (this.durability < 0) this.durability = 0;
                particleSystem.spawn(this.position.x, this.position.y - 1, 0xAAAAAA, 8); // Heavy dust
            } else {
                particleSystem.spawn(this.position.x, this.position.y - 1, 0xFFFFFF, 4); // Normal dust
            }

            // Auto-pogo
            let jumpHeight = this.baseJumpHeight * this.currentJumpMultiplier;

            if (this.lastFallDistance <= 100) {
                jumpHeight *= 1.2; // Auto-pogo boost
            }

            if (platform && platform.type === PlatformType.Bouncy) {
                jumpHeight *= 1.4;
            }

            // Convert height to velocity: v = sqrt(2 * |g| * h)
            this.velocity.y = Math.sqrt(2 * Math.abs(this.gravity) * jumpHeight);

            // Reset multiplier after use (consumable boost)
            this.currentJumpMultiplier = 1.0;

        } else {
            // Platform broke or fall too high -> Continue falling
            this.lastPeakY = this.position.y;
            particleSystem.spawn(this.position.x, this.position.y - 1, 0x552200, 10); // Debris
        }
    }

    updateAnimation(deltaTime: number) {
        if (this.velocity.y > 0) {
            // Jump up (Rising phase)
            this.sprite.setAnimation(8, 9, 5);
        } else if (Math.abs(this.velocity.x) > 0.1 && this.velocity.y === 0) {
            // Run (only on ground?)
            this.sprite.setAnimation(4, 7, 10);
        } else {
            // Fall or Idle
            if (this.velocity.y < 0) {
                // Fall (Falling phase)
                this.sprite.setAnimation(10, 11, 5);
            } else {
                this.sprite.setAnimation(0, 3, 5);
            }
        }
        this.sprite.update(deltaTime);
    }
}
