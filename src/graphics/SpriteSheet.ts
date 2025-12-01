import * as THREE from 'three';

export class SpriteSheet {
    public mesh: THREE.Mesh;
    private texture: THREE.Texture;
    private cols: number;
    private rows: number;

    private currentFrame: number = 0;
    private timer: number = 0;
    private frameDuration: number = 0.1;

    private startFrame: number = 0;
    private endFrame: number = 0;
    private isPlaying: boolean = false;

    constructor(
        texturePath: string,
        cols: number,
        rows: number,
        width: number = 1,
        height: number = 1
    ) {
        this.cols = cols;
        this.rows = rows;

        const loader = new THREE.TextureLoader();
        this.texture = loader.load(texturePath);
        this.texture.magFilter = THREE.NearestFilter; // Pixel art look
        this.texture.minFilter = THREE.NearestFilter;

        // Configure texture repeat to show only one frame
        this.texture.repeat.set(1 / cols, 1 / rows);

        const geometry = new THREE.PlaneGeometry(width, height);
        const material = new THREE.MeshBasicMaterial({
            map: this.texture,
            transparent: true,
            side: THREE.DoubleSide
        });

        this.mesh = new THREE.Mesh(geometry, material);

        this.updateFrameUVs();
    }

    setAnimation(startFrame: number, endFrame: number, frameRate: number) {
        if (this.startFrame === startFrame && this.endFrame === endFrame && this.isPlaying) return;

        this.startFrame = startFrame;
        this.endFrame = endFrame;
        this.frameDuration = 1 / frameRate;
        this.currentFrame = startFrame;
        this.timer = 0;
        this.isPlaying = true;
        this.updateFrameUVs();
    }

    update(deltaTime: number) {
        if (!this.isPlaying) return;

        this.timer += deltaTime;
        if (this.timer >= this.frameDuration) {
            this.timer -= this.frameDuration;
            this.currentFrame++;
            if (this.currentFrame > this.endFrame) {
                this.currentFrame = this.startFrame;
            }
            this.updateFrameUVs();
        }
    }

    private updateFrameUVs() {
        const col = this.currentFrame % this.cols;
        const row = Math.floor(this.currentFrame / this.cols);

        // Texture offset is from bottom-left (0,0) in Three.js
        // But usually spritesheets are top-left indexed.
        // We need to invert the Y offset.
        // Row 0 is at the top, so Y offset should be (rows - 1 - row) / rows

        this.texture.offset.x = col / this.cols;
        this.texture.offset.y = (this.rows - 1 - row) / this.rows;
    }
}
