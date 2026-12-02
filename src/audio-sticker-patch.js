import { proto } from '@whiskeysockets/baileys';
import protobuf from 'protobufjs/minimal.js';

let patched = false;

/**
 * Menambahkan dukungan penuh field `audioMessage` (protobuf tag 26 / wire tag 210)
 * ke `proto.Message.StickerMessage` (`encode`, `decode`, `fromObject`, `toObject`)
 * agar bot dapat mengirim DAN menerima/mendekode Stiker Audio (Sound Sticker) asli WA.
 */
export function applyAudioStickerPatch() {
    if (patched) return;
    patched = true;

    const StickerMessage = proto.Message.StickerMessage;
    const AudioMessage = proto.Message.AudioMessage;
    const Reader = protobuf.Reader;

    const origEncode = StickerMessage.encode.bind(StickerMessage);
    const origDecode = StickerMessage.decode.bind(StickerMessage);
    const origFromObject = StickerMessage.fromObject.bind(StickerMessage);
    const origToObject = StickerMessage.toObject.bind(StickerMessage);

    StickerMessage.encode = function encodeWithAudio(m, w) {
        const writer = origEncode(m, w);
        if (m && m.audioMessage != null && Object.prototype.hasOwnProperty.call(m, 'audioMessage')) {
            AudioMessage.encode(m.audioMessage, writer.uint32(210).fork()).ldelim();
        }
        return writer;
    };

    StickerMessage.decode = function decodeWithAudio(r, l, e) {
        const reader = r instanceof Reader ? r : Reader.create(r);
        const startPos = reader.pos;
        const endPos = l === undefined ? reader.len : reader.pos + l;

        const m = origDecode(reader, l, e);

        // Scan ulang untuk mengambil field 26 (audioMessage) jika ada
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

    StickerMessage.fromObject = function fromObjectWithAudio(d) {
        const m = origFromObject(d);
        if (d && d.audioMessage != null) {
            m.audioMessage = AudioMessage.fromObject(d.audioMessage);
        }
        return m;
    };

    StickerMessage.toObject = function toObjectWithAudio(m, o) {
        const d = origToObject(m, o);
        if (m && m.audioMessage != null && Object.prototype.hasOwnProperty.call(m, 'audioMessage')) {
            d.audioMessage = AudioMessage.toObject(m.audioMessage, o);
        }
        return d;
    };
}
