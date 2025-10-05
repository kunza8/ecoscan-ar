declare module 'quagga' {
  interface QuaggaConfig {
    decoder?: {
      readers?: string[];
    };
    locate?: boolean;
    locator?: {
      patchSize?: string;
      halfSample?: boolean;
    };
    src?: string | HTMLImageElement | HTMLCanvasElement;
  }

  interface QuaggaResult {
    codeResult?: {
      code: string;
      format?: string;
    };
    line?: Array<{ x: number; y: number }>;
  }

  interface QuaggaStatic {
    decodeSingle(config: QuaggaConfig, callback: (result: QuaggaResult | null) => void): void;
  }

  const Quagga: QuaggaStatic;
  export default Quagga;
}