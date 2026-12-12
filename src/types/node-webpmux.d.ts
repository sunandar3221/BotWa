declare module 'node-webpmux' {
    /** Satu frame animasi WebP. */
    export interface WebpFrame {
        delay?: number;
        width?: number;
        height?: number;
        [key: string]: unknown;
    }

    /** Opsi untuk `Image#demux`. */
    export interface DemuxOptions {
        path?: string;
        buffers?: boolean;
        frame?: number;
        prefix?: string;
        start?: number;
        end?: number;
    }

    export class Image {
        frames: WebpFrame[];
        hasAnim: boolean;
        loaded: boolean;
        exif: Buffer | undefined;
        width: number;
        height: number;

        constructor();
        load(data: Buffer | string): Promise<void>;
        save(path?: string | null, options?: Record<string, unknown>): Promise<Buffer>;
        demux(options?: DemuxOptions): Promise<Buffer[] | string[]>;
        getFrameData(frameIndex: number): Promise<Buffer>;
        getImageData(): Promise<Buffer>;
    }

    const webpmux: { Image: typeof Image };
    export default webpmux;
}
