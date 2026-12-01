import { proto } from '@whiskeysockets/baileys';

let patched = false;

/**
 * Menambahkan dukungan field `audioMessage` (protobuf tag 26 / wire tag 210)
 * ke `proto.Message.StickerMessage` agar bot dapat mengirim Stiker Audio
 * (Sound Sticker) asli WhatsApp menggunakan `relayMessage`.
 */
export function applyAudioStickerPatch() {
    if (patched) return;
    patched = true;

    const StickerMessage = proto.Message.StickerMessage;
    const AudioMessage = proto.Message.AudioMessage;

    const origEncode = StickerMessage.encode.bind(StickerMessage);
    const origFromObject = StickerMessage.fromObject.bind(StickerMessage);
    const origToObject = StickerMessage.toObject.bind(StickerMessage);

    StickerMessage.encode = function encodeWithAudio(m, w) {
        const writer = origEncode(m, w);
        if (m && m.audioMessage != null && Object.prototype.hasOwnProperty.call(m, 'audioMessage')) {
            AudioMessage.encode(m.audioMessage, writer.uint32(210).fork()).ldelim();
        }
        return writer;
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
