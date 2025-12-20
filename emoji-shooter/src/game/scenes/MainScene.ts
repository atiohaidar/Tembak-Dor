import Phaser from "phaser";

export default class MainScene extends Phaser.Scene {
    constructor() {
        super("MainScene");
    }

    create() {
        this.add.text(400, 300, "😎", {
            fontSize: "48px",
        }).setOrigin(0.5);
    }
}
