import { proto } from '@whiskeysockets/baileys';
import protobuf from 'protobufjs/minimal.js';

let patched = false;

/**
 * Menambahkan dukungan penuh Sound Sticker (Stiker Audio) pada WAProto:
 * 1. `StickerMessage` field 26 (`audioMessage`, wire tag 210)
 * 2. `Message` field 134 (`audioStickerMessage` / FutureProofMessage, wire tag 1074)
 */
export function applyAudioStickerPatch(): void {
    if (patched) return;
    patched = true;

    const Message = proto.Message as any;
    const StickerMessage = (proto.Message as any).StickerMessage as any;
    const AudioMessage = (proto.Message as any).AudioMessage as any;
    const FutureProofMessage = (proto.Message as any).FutureProofMessage as any;
    const Reader = protobuf.Reader;

    // --- 1. Patch StickerMessage (field 26: audioMessage) ---
    const origStickerEncode = StickerMessage.encode.bind(StickerMessage);
    const origStickerDecode = StickerMessage.decode.bind(StickerMessage);
    const origStickerFromObject = StickerMessage.fromObject.bind(StickerMessage);
    const origStickerToObject = StickerMessage.toObject.bind(StickerMessage);

    StickerMessage.encode = function encodeWithAudio(m: any, w: any) {
        const writer = origStickerEncode(m, w);
        if (m && m.audioMessage != null && Object.prototype.hasOwnProperty.call(m, 'audioMessage')) {
            AudioMessage.encode(m.audioMessage, writer.uint32(210).fork()).ldelim();
        }
        return writer;
    };

    StickerMessage.decode = function decodeWithAudio(r: any, l?: number, e?: number) {
        const reader = r instanceof Reader ? r : Reader.create(r);
        const startPos = reader.pos;
        const endPos = l === undefined ? reader.len : reader.pos + l;

        const m = origStickerDecode(reader, l, e);
        const scanEnd = reader.pos;
        reader.pos = startPos;
        while (reader.pos < scanEnd && reader.pos < endPos) {
            const t = reader.uint32();
            if (t === e) break;
            if ((t >>> 3) === 26) {
                m.audioMessage = AudioMessage.decode(reader, reader.uint32());
            } else {
                reader.skipType(t & 7);
            }
        }
        reader.pos = scanEnd;
        return m;
    };

    StickerMessage.fromObject = function fromObjectWithAudio(d: any) {
        const m = origStickerFromObject(d);
        if (d && d.audioMessage != null) {
            m.audioMessage = AudioMessage.fromObject(d.audioMessage);
        }
        return m;
    };

    StickerMessage.toObject = function toObjectWithAudio(m: any, o: any) {
        const d = origStickerToObject(m, o);
        if (m && m.audioMessage != null && Object.prototype.hasOwnProperty.call(m, 'audioMessage')) {
            d.audioMessage = AudioMessage.toObject(m.audioMessage, o);
        }
        return d;
    };

    // --- 2. Patch Message (field 134: audioStickerMessage) ---
    const origMsgEncode = Message.encode.bind(Message);
    const origMsgDecode = Message.decode.bind(Message);
    const origMsgFromObject = Message.fromObject.bind(Message);
    const origMsgToObject = Message.toObject.bind(Message);

    Message.encode = function encodeWithAudioSticker(m: any, w: any) {
        const writer = origMsgEncode(m, w);
        if (m && m.audioStickerMessage != null && Object.prototype.hasOwnProperty.call(m, 'audioStickerMessage')) {
            FutureProofMessage.encode(m.audioStickerMessage, writer.uint32(1074).fork()).ldelim();
        }
        return writer;
    };

    Message.decode = function decodeWithAudioSticker(r: any, l?: number, e?: number) {
        const reader = r instanceof Reader ? r : Reader.create(r);
        const startPos = reader.pos;
        const endPos = l === undefined ? reader.len : reader.pos + l;

        const m = origMsgDecode(reader, l, e);
        const scanEnd = reader.pos;
        reader.pos = startPos;
        while (reader.pos < scanEnd && reader.pos < endPos) {
            const t = reader.uint32();
            if (t === e) break;
            if ((t >>> 3) === 134) {
                m.audioStickerMessage = FutureProofMessage.decode(reader, reader.uint32());
            } else {
                reader.skipType(t & 7);
            }
        }
        reader.pos = scanEnd;
        return m;
    };

    Message.fromObject = function fromObjectWithAudioSticker(d: any) {
        const m = origMsgFromObject(d);
        if (d && d.audioStickerMessage != null) {
            m.audioStickerMessage = FutureProofMessage.fromObject(d.audioStickerMessage);
        }
        return m;
    };

    Message.toObject = function toObjectWithAudioSticker(m: any, o: any) {
        const d = origMsgToObject(m, o);
        if (m && m.audioStickerMessage != null && Object.prototype.hasOwnProperty.call(m, 'audioStickerMessage')) {
            d.audioStickerMessage = FutureProofMessage.toObject(m.audioStickerMessage, o);
        }
        return d;
    };
}
