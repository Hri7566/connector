import { ReadLineConnector } from "../connectors/readline";

const con = new ReadLineConnector();

con.rl.setPrompt("~> ");
con.start();

con.on("ws.open", () => {
    con.sub("mppnet.a");
    con.sub("mppnet.m");
});

con.on("evt.mppnet.a", msg => {
    console.log(`${msg.p._id.substring(0, 6)} ${msg.p.name}: ${msg.a}`);
});

con.rl.on("line", data => con.rl.prompt());
