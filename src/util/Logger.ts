import { readFile, writeFile } from "node:fs/promises";
import { getHHMMSSMS } from "./time";
import type { Writable } from "node:stream";

export enum LogLevel {
    ERROR = 0,
    WARN = 1,
    INFO = 2,
    DEBUG = 3
}

export interface LogMessage {
    level: LogLevel;
    message: string;
    timestamp: number;
}

export interface SingletonLogMessage extends LogMessage {
    id: string;
}

export class Logger {
    protected static stream: Writable = process.stdout;
    public static logs: Array<SingletonLogMessage> = [];

    public static log(level: LogLevel, id: string, message: string) {
        const timestamp = Date.now();
        const logMessage = {
            id,
            level,
            timestamp,
            message
        };

        Logger.logs.push(logMessage);

        Logger.print(logMessage);
    }

    public static print(logMessage: SingletonLogMessage) {
        const hhmmss = getHHMMSSMS(logMessage.timestamp);

        switch (logMessage.level) {
            case LogLevel.INFO:
                Logger.stream.write(
                    `\x1b[37m${hhmmss} \x1b[44m INFO \x1b[0m \x1b[36m${logMessage.id} \x1b[0m${logMessage.message}\n`
                );
                break;
            case LogLevel.WARN:
                Logger.stream.write(
                    `\x1b[37m${hhmmss} \x1b[43m WARNING \x1b[0m \x1b[36m${logMessage.id} \x1b[0m${logMessage.message}\n`
                );
                break;
            case LogLevel.ERROR:
                Logger.stream.write(
                    `\x1b[37m${hhmmss} \x1b[41m ERROR \x1b[0m \x1b[36m${logMessage.id} \x1b[0m${logMessage.message}\n`
                );
                break;
            case LogLevel.DEBUG:
                Logger.stream.write(
                    `\x1b[37m${hhmmss} \x1b[42m DEBUG \x1b[0m \x1b[36m${logMessage.id} \x1b[0m${logMessage.message}\n`
                );
                break;
        }
    }

    public static async save(path: string) {
        await writeFile(path, JSON.stringify(Logger.logs));
    }

    public static reprint(index = 0, max?: number) {
        const m = max || Logger.logs.length;

        for (let i = index; i < m; i++) {
            const l = Logger.logs[i];
            if (l) Logger.print(l);
        }
    }

    public static redirect(stream: Writable) {
        Logger.stream = stream;
    }

    public static async load(path: string) {
        try {
            const data = (await readFile(path)).toString();
            if (!data) throw new Error("No data in log file");
            const logs = JSON.parse(data);
            if (!logs) throw new Error("Invalid log data");
        } catch (err) {
            throw new Error("Unable to load config: " + err);
        }
    }

    constructor(public id: string) {}

    public logs: Array<LogMessage> = [];

    public log(level: LogLevel, message: string) {
        this.logs.push({
            level,
            timestamp: Date.now(),
            message
        });

        Logger.log(level, this.id, message);
    }

    public info(...messages: unknown[]) {
        this.log(LogLevel.INFO, messages.join(" "));
    }

    public warn(...messages: unknown[]) {
        this.log(LogLevel.WARN, messages.join(" "));
    }

    public error(...messages: unknown[]) {
        this.log(LogLevel.ERROR, messages.join(" "));
    }

    public debug(...messages: unknown[]) {
        this.log(LogLevel.DEBUG, messages.join(" "));
    }

    public async save(path: string) {
        await writeFile(path, JSON.stringify(this.logs));
    }
}
