import type Client from "mpp-client-net";
import { Connector, defaultUri } from "../Connector";

export class MPPNetConnector extends Connector {
    constructor(
        public client: Client,
        public override uri = defaultUri
    ) {
        super(uri);
        this.bindMPPEventListeners();
    }

    public override start(): void {
        super.start();
        if (!this.client.isConnected()) this.client.start();
    }

    protected bindMPPEventListeners() {
        this.client.on("connect", () => {
            this.client.ws.addEventListener("message", (evt: MessageEvent) => {
                try {
                    const transmission = JSON.parse(evt.data);
                    if (!Array.isArray(transmission)) return;

                    for (const msg of transmission) {
                        if (!("m" in msg)) continue;
                        const m = structuredClone(msg);
                        m.type = m.m;
                        delete m.m;
                        this.pub(`mppnet.${m.type}`, m);
                    }
                } catch (err) {
                    this.pub("mppnet.wserror", err);
                }
            });

            this.client.ws.addEventListener("close", () => {
                this.pub("mppnet.disconnect");
            });
        });
    }
}
