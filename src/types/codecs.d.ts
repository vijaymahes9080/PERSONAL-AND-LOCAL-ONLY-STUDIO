declare module 'piexifjs' {
  export interface ExifDict {
    '0th'?: Record<number, unknown>;
    Exif?: Record<number, unknown>;
    GPS?: Record<number, unknown>;
    Interop?: Record<number, unknown>;
    '1st'?: Record<number, unknown>;
    thumbnail?: string | null;
  }

  export const TagValues: {
    ImageIFD: Record<string, number>;
    ExifIFD: Record<string, number>;
    GPSIFD: Record<string, number>;
  };

  export function load(dataUrl: string): ExifDict;
  export function dump(exifObj: ExifDict): string;
  export function insert(exifBytes: string, dataUrl: string): string;
  export function remove(dataUrl: string): string;
}

declare module 'utif2' {
  export interface UtifIFD {
    width: number;
    height: number;
    t256?: number[];
    t257?: number[];
    t274?: number[];
    [key: string]: unknown;
  }

  export function decode(buffer: ArrayBuffer): UtifIFD[];
  export function decodeImage(buffer: ArrayBuffer, ifd: UtifIFD): void;
  export function toRGBA8(ifd: UtifIFD): Uint8Array;
  export function encodeImage(
    rgba: ArrayBuffer | Uint8Array | Uint8ClampedArray,
    w: number,
    h: number,
    metadata?: Record<string, unknown>,
  ): ArrayBuffer;
}

declare module 'libheif-js' {
  export interface HeifImage {
    get_width(): number;
    get_height(): number;
    display(
      imageData: { data: Uint8ClampedArray; width: number; height: number },
      callback: (result: { data: Uint8ClampedArray; width: number; height: number } | null) => void,
    ): void;
    free(): void;
  }

  export class HeifDecoder {
    decode(buffer: Uint8Array | ArrayBuffer): HeifImage[];
  }
}

declare module '@wasmedia/wlibraw' {
  export interface WLibRawMetadata {
    make?: string;
    model?: string;
    width?: number;
    height?: number;
    iso?: number;
    shutter?: number;
    aperture?: number;
    focalLen?: number;
    timestamp?: number;
    [key: string]: unknown;
  }

  export interface WLibRawImageData {
    data: Uint8Array | Uint8ClampedArray;
    width: number;
    height: number;
    colors?: number;
    bits?: number;
  }

  export class WLibRawWorker {
    metadata(buffer: ArrayBuffer): Promise<WLibRawMetadata>;
    imageData(buffer: ArrayBuffer): Promise<WLibRawImageData>;
    thumbnail(buffer: ArrayBuffer): Promise<Uint8Array | ArrayBuffer | null>;
    terminate(): void;
  }
}
