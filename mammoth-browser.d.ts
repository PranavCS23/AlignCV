declare module "mammoth/mammoth.browser" {
    type ExtractionResult = {
      value: string;
      messages: unknown[];
    };
  
    const mammoth: {
      extractRawText(input: {
        arrayBuffer: ArrayBuffer;
      }): Promise<ExtractionResult>;
    };
  
    export default mammoth;
  }