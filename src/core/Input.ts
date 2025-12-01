export class Input {
    private static keys: { [key: string]: boolean } = {};

    static init() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    static isLeftPressed(): boolean {
        return this.keys['KeyA'] || this.keys['ArrowLeft'];
    }

    static isRightPressed(): boolean {
        return this.keys['KeyD'] || this.keys['ArrowRight'];
    }

    static isJumpPressed(): boolean {
        return this.keys['Space'] || this.keys['KeyW'] || this.keys['ArrowUp'];
    }
}

// Initialize immediately
Input.init();
