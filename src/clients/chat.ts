import { Connector } from "../Connector";

const con = new Connector();

con.start();

con.on("ws.open", () => {
    con.sub("mppnet.a");
    con.sub("rl.line");
});

con.on("evt.mppnet.a", msg => {});

con.on("evt.rl.line", line => {});
