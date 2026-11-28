"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setIO = setIO;
exports.getIO = getIO;
let ioInstance = null;
function setIO(io) {
    ioInstance = io;
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    globalThis.__io = io;
}
function getIO() {
    return ioInstance;
}
