import { EventEmitter } from "node:events";
import type { IMessage } from "./util/rpc";

export const defaultUri = "ws://localhost:7566";

export class Connector extends EventEmitter {
    public ws: WebSocket | undefined;

    constructor(public uri: string = defaultUri) {
        super();

        this.bindEventListeners();
    }

    public start() {
        this.ws = new WebSocket(this.uri);

        this.ws.addEventListener("open", (...args) => {
            this.emit("log", "Connected");
            this.emit("ws.open", ...args);
        });

        this.ws.addEventListener("close", (...args) => {
            this.emit("log", "Disconnected");
            this.emit("ws.close", ...args);
        });

        this.ws.addEventListener("message", (...args) => {
            this.emit("ws.message", ...args);
        });
    }

    public send(data: IMessage) {
        try {
            if (!this.ws) return;
            if (!data.type) return;
            if (typeof data.type !== "string") return;

            this.ws.send(JSON.stringify(data));
        } catch (err) {
            this.emit("tr.invalid", data, err);
        }
    }

    public sub(event: string) {
        this.send({
            type: "subscribe",
            event
        });
    }

    public unsub(event: string) {
        this.send({
            type: "unsubscribe",
            event
        });
    }

    public pub(event: string, ...data: unknown[]) {
        this.send({
            type: "publish",
            event,
            data
        });
    }

    protected bindEventListeners() {
        this.on("ws.message", evt => {
            const data = evt.data;
            try {
                const msg = JSON.parse(data);
                if (typeof msg !== "object") return;
                if (msg == null) return;

                if (!("type" in msg)) return;
                if (typeof msg.type !== "string") return;

                this.emit(`msg.${msg.type}`, msg);
            } catch (err) {
                this.emit("ws.invalidMessage", data, err);
            }
        });

        this.on("msg.connector.publish", msg => {
            try {
                const event = msg.event;
                this.emit(`evt.${event.type}`, ...event.data);
            } catch (err) {
                this.emit("msg.connector.publish.invalid", msg, err);
            }
        });

        return true;
    }
}
