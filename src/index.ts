/**
 * Main Connector Server
 */

import type { ServerWebSocket } from "bun";
import { Logger } from "./util/Logger";
import { Database } from "bun:sqlite";
import { EventEmitter } from "node:events";
import type { IMessage } from "./util/rpc";
import { z } from "zod/mini";
import {
    PublishMessage,
    SubscribeMessage,
    UnsubscribeMessage
} from "./util/schema";

const logger = new Logger("Server");
const db = new Database("serverdb.sqlite", { create: true });

const bus = new EventEmitter();

bus.on("server.ws.handleMessage", (ws: ServerWebSocket, data: string) => {
    try {
        const msg = JSON.parse(data);
        bus.emit(`connector.${msg.type}`, ws, msg);
    } catch (err) {
        bus.emit("server.ws.invalidMessage", data, ws, err);
    }
});

bus.on(
    "connector.subscribe",
    (ws: ServerWebSocket, data: z.infer<typeof SubscribeMessage>) => {
        //const d = SubscribeMessage.parse(data);
        ws.subscribe(data.event);
    }
);

bus.on(
    "connector.unsubscribe",
    (ws: ServerWebSocket, data: z.infer<typeof UnsubscribeMessage>) => {
        //const d = UnsubscribeMessage.parse(data);
        ws.unsubscribe(data.event);
    }
);

bus.on(
    "connector.publish",
    (ws: ServerWebSocket, data: z.infer<typeof PublishMessage>) => {
        //const d = PublishMessage.parse(data);
        ws.publish(
            data.event,
            JSON.stringify({
                type: "connector.publish",
                event: {
                    type: data.event,
                    data: data.data
                }
            })
        );
    }
);

const server = Bun.serve({
    fetch(req, server) {
        const hasUpgraded = server.upgrade(req);
        if (hasUpgraded) return;

        return new Response("Upgrade required");
    },
    websocket: {
        open(ws) {
            logger.debug(`WebSocket connection opened: ${ws.remoteAddress}`);
        },
        close(ws, code) {
            logger.debug(`WebSocket connection closed: ${ws.remoteAddress}`);
        },
        message(ws, data) {
            if (typeof data == "string")
                bus.emit("server.ws.handleMessage", ws, data);
            else logger.debug(`Message received: ${data.toString()}`);
        }
    }
});

logger.info(`Server started on port ${server.port}`);

process.on("SIGINT", () => {
    db.close();
    process.exit();
});
