import Client from "mpp-client-net";
import { MPPNetConnector } from "../connectors/mppnet";

const cl = new Client("wss://mppclone.com:8443", process.env.MPPNET_TOKEN);
const con = new MPPNetConnector(cl);

con.start();
con.client.setChannel("cheez");

con.on("ws.open", () => {
    con.sub("rl.line");
});

con.on("evt.rl.line", line => {
    //console.log(msg);
    const message = line.trim();
    if (message == "") return;

    con.client.sendArray([
        {
            m: "a",
            message
        }
    ]);
});

con.on("connector.publish", msg => {
    console.log(msg);
});

con.client.on("hi", msg => {
    console.log("Connected to MPPNet");
});
