import { createInterface, Interface } from "node:readline";
import { Connector, defaultUri } from "../Connector";

export class ReadLineConnector extends Connector {
    public rl: Interface;

    constructor(public override uri = defaultUri) {
        super(uri);

        this.rl = createInterface({
            input: process.stdin,
            output: process.stdout
        });
    }

    public override start(): void {
        super.start();

        this.rl.on("close", () => {
            this.pub("rl.close");
        });

        this.rl.on("history", () => {
            this.pub("rl.history");
        });

        this.rl.on("pause", () => {
            this.pub("rl.pause");
        });

        this.rl.on("resume", () => {
            this.pub("rl.resume");
        });

        this.rl.on("line", line => {
            this.pub("rl.line", line);
        });

        this.rl.prompt();
    }
}
