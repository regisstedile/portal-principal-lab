export function descrambleSample(data: Uint8Array): Uint8Array {
  const dataSize = data
    .subarray(2, 10)
    .reduce((acc, byte, i) => acc + byte * 256 ** i, 0);

  const encodingBlock = String.fromCharCode(...data.subarray(10, 28));
  const audioData = data.slice(28);

  let passIndex = descramblePass(0, audioData, encodingBlock, dataSize) + dataSize;
  descramblePass(passIndex, audioData, encodingBlock, passIndex + dataSize);

  return audioData;
}

function descramblePass(
  startIndex: number,
  data: Uint8Array,
  encodingBlock: string,
  dataSize: number,
): number {
  let encodingIndex = 0;
  while (startIndex < dataSize) {
    data[startIndex] ^= encodingBlock.charCodeAt(encodingIndex);
    startIndex++;
    encodingIndex = (encodingIndex + 1) % encodingBlock.length;
  }
  return startIndex;
}
